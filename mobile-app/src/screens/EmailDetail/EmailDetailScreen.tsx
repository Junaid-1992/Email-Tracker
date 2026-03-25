import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import RenderHtml from 'react-native-render-html';
import { useWindowDimensions } from 'react-native';
import { format } from 'date-fns';
import { useEmail, useMarkRead, useDeleteEmail, useUpdateTags } from '../../hooks/useEmails';
import { emailApi } from '../../services/api';
import Loading from '../../components/common/Loading';
import { COLORS, TYPE_COLORS } from '../../constants';
import { RootStackParamList } from '../../navigation';

type RoutePropType = RouteProp<RootStackParamList, 'EmailDetail'>;
type NavProp = NativeStackNavigationProp<RootStackParamList>;

export default function EmailDetailScreen() {
  const { params } = useRoute<RoutePropType>();
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const { data: email, isLoading } = useEmail(params.emailId);
  const markRead = useMarkRead();
  const deleteEmail = useDeleteEmail();
  const updateTags = useUpdateTags();


  

  // Mark as read on open
  useEffect(() => {
    if (email && !email.isRead) {
      markRead.mutate({ id: email._id, isRead: true });
    }
  }, [email?._id]);

  const typeColor = email ? TYPE_COLORS[email.type] || TYPE_COLORS.other : null;

  const htmlSource = useMemo(() => {
    if (!email?.html) return null;
    return { html: email.html };
  }, [email?.html]);


  function handleDelete() {
    Alert.alert('Delete Email', 'This email will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteEmail.mutateAsync(email!._id);
          navigation.goBack();
        },
      },
    ]);
  }

  function handleToggleRead() {
    if (!email) return;
    markRead.mutate({ id: email._id, isRead: !email.isRead });
  }

  function handleReply() {
    navigation.navigate('SendEmail', { replyTo: email });
  }

  async function handleShare() {
    if (!email) return;
    await Share.share({
      title: email.subject,
      message: `${email.subject}\n\nFrom: ${email.from}\n\n${email.text || ''}`,
    });
  }

  function handleRemoveTag(tag: string) {
    if (!email) return;
    const newTags = email.tags.filter((t) => t !== tag);
    updateTags.mutate({ id: email._id, tags: newTags });
  }

  if (isLoading) return <Loading message="Loading email…" />;
  if (!email) return null;

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Action bar */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleToggleRead}>
          <Ionicons
            name={email.isRead ? 'mail-unread-outline' : 'checkmark-done-outline'}
            size={20}
            color={COLORS.text}
          />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={handleReply}>
          <Ionicons name="arrow-undo-outline" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
          <Ionicons name="share-outline" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Subject */}
        <Text style={styles.subject}>{email.subject || '(no subject)'}</Text>

        {/* Type badge */}
        {typeColor && email.type !== 'other' && (
          <View style={[styles.typeBadge, { backgroundColor: typeColor.bg }]}>
            <Text style={[styles.typeText, { color: typeColor.text }]}>{email.type}</Text>
          </View>
        )}

        {/* Meta */}
        <View style={styles.meta}>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>From</Text>
            <Text style={styles.metaValue} numberOfLines={1}>{email.from}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>To</Text>
            <Text style={styles.metaValue} numberOfLines={1}>{email.to}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Date</Text>
            <Text style={styles.metaValue}>
              {format(new Date(email.date), 'MMM d, yyyy · h:mm a')}
            </Text>
          </View>
        </View>

        {/* Tags */}
        {email.tags && email.tags.length > 0 && (
          <View style={styles.tagsRow}>
            {email.tags.map((tag) => (
              <TouchableOpacity
                key={tag}
                style={styles.tag}
                onPress={() => handleRemoveTag(tag)}
              >
                <Text style={styles.tagText}>{tag}</Text>
                <Ionicons name="close-outline" size={12} color={COLORS.muted} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.divider} />

        {/* Body */}
        {htmlSource ? (
          <View style={styles.htmlWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={true}
              contentContainerStyle={{ minWidth: width - 32 }}
            >
              <RenderHtml
                contentWidth={width - 32}
                source={htmlSource}   // raw, no extra wrapper
                baseStyle={{ fontSize: 15, lineHeight: 22, color: COLORS.text }}
                tagsStyles={{
                  button: { fontSize: 15, lineHeight: 22, color: COLORS.dark, backgroundColor: COLORS.primary, padding: 0 },
                  body: { fontSize: 15, lineHeight: 22, color: COLORS.text, padding: 0 },
                  table: { width: '100%' },
                  td: { padding: 6 },
                  a: { color: COLORS.primary },
                  h1: { fontSize: 20, fontWeight: '600', color: COLORS.text },
                  h2: { fontSize: 18, fontWeight: '600', color: COLORS.text },
                  h3: { fontSize: 16, fontWeight: '600', color: COLORS.text },
                  h4: { fontSize: 14, fontWeight: '600', color: COLORS.text },
                  h5: { fontSize: 12, fontWeight: '600', color: COLORS.text },
                  h6: { fontSize: 10, fontWeight: '600', color: COLORS.text },
                  p: { fontSize: 15, lineHeight: 22, color: COLORS.text },
                  li: { fontSize: 15, lineHeight: 22, color: COLORS.text },
                  ol: { fontSize: 15, lineHeight: 22, color: COLORS.text },
                  ul: { fontSize: 15, lineHeight: 22, color: COLORS.text },
                  hr: { height: 1, backgroundColor: COLORS.border },
                }}
                defaultTextProps={{ allowFontScaling: false }}
                renderersProps={{
                  a: { onPress: (_, href) => href && Linking.openURL(href) },
                }}
              />
            </ScrollView>
          </View>
        ) : (
          <Text style={styles.textBody}>{email.text || '(no content)'}</Text>
        )}

        {/* Attachments */}
        {email.attachments && email.attachments.length > 0 && (
          <View style={styles.attachSection}>
            <Text style={styles.attachTitle}>
              <Ionicons name="attach-outline" size={14} color={COLORS.muted} />{' '}
              {email.attachments.length} Attachment{email.attachments.length > 1 ? 's' : ''}
            </Text>
            {email.attachments.map((att, i) => (
              <TouchableOpacity
                key={i}
                style={styles.attachItem}
                onPress={() => {
                  const url = emailApi.getAttachmentUrl(email._id, i);
                  Linking.openURL(url);
                }}
              >
                <Ionicons name="document-outline" size={20} color={COLORS.primary} />
                <View style={styles.attachInfo}>
                  <Text style={styles.attachName} numberOfLines={1}>
                    {att.filename || 'attachment'}
                  </Text>
                  {att.size > 0 && (
                    <Text style={styles.attachSize}>
                      {att.size < 1024
                        ? `${att.size}B`
                        : att.size < 1048576
                          ? `${(att.size / 1024).toFixed(0)}KB`
                          : `${(att.size / 1048576).toFixed(1)}MB`}
                    </Text>
                  )}
                </View>
                <Ionicons name="download-outline" size={18} color={COLORS.muted} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.dark },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
    gap: 4,
  },
  actionBtn: { padding: 8 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  subject: { fontSize: 20, fontWeight: '700', color: COLORS.text, lineHeight: 28 },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  meta: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  metaLabel: { fontSize: 12, color: COLORS.muted, width: 36, paddingTop: 1 },
  metaValue: { flex: 1, fontSize: 13, color: COLORS.text },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.card, paddingHorizontal: 8,
    paddingVertical: 4, borderRadius: 6,
    borderWidth: 1, borderColor: COLORS.border,
  },
  tagText: { fontSize: 12, color: COLORS.muted },
  divider: { height: 1, backgroundColor: COLORS.border },
  htmlWrap: { flex: 1 },
  textBody: { fontSize: 15, color: COLORS.text, lineHeight: 24 },
  attachSection: { gap: 8 },
  attachTitle: { fontSize: 12, fontWeight: '600', color: COLORS.muted, textTransform: 'uppercase' },
  attachItem: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.card, borderRadius: 10,
    padding: 12, borderWidth: 1, borderColor: COLORS.border,
  },
  attachInfo: { flex: 1 },
  attachName: { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  attachSize: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
});
