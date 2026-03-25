import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSendEmail } from '../../hooks/useEmails';
import { useImapAccounts } from '../../hooks/useAccounts';
import { COLORS } from '../../constants';
import { RootStackParamList } from '../../navigation';

type RouteProps = RouteProp<RootStackParamList, 'SendEmail'>;

export default function SendEmailScreen() {
  const { params } = useRoute<RouteProps>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { data: accounts = [] } = useImapAccounts();
  const sendEmail = useSendEmail();

  const replyTo = params?.replyTo;

  const [selectedAccountId, setSelectedAccountId] = useState(
    accounts[0]?._id || ''
  );
  const [to, setTo] = useState(replyTo?.from || '');
  const [subject, setSubject] = useState(replyTo ? `Re: ${replyTo.subject}` : '');
  const [body, setBody] = useState(
    replyTo
      ? `\n\n--- Original message ---\nFrom: ${replyTo.from}\n\n${replyTo.text || ''}`
      : ''
  );

  async function handleSend() {
    if (!to.trim() || !subject.trim()) {
      Alert.alert('Error', 'Please fill in the recipient and subject');
      return;
    }
    if (!selectedAccountId) {
      Alert.alert('Error', 'Please select an account to send from');
      return;
    }

    try {
      await sendEmail.mutateAsync({
        imapAccountId: selectedAccountId,
        to: to.trim(),
        subject: subject.trim(),
        text: body,
      });
      Alert.alert('Sent', 'Your email was sent successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Send Failed', err.response?.data?.error || 'Failed to send email');
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        {/* Toolbar */}
        <View style={styles.toolbar}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.toolbarTitle}>{replyTo ? 'Reply' : 'New Email'}</Text>
          <TouchableOpacity
            onPress={handleSend}
            disabled={sendEmail.isPending}
            style={styles.sendBtn}
          >
            {sendEmail.isPending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.sendText}>Send</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled">
          {/* From account */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>From</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.accountChips}>
                {accounts.map((acc) => (
                  <TouchableOpacity
                    key={acc._id}
                    onPress={() => setSelectedAccountId(acc._id)}
                    style={[
                      styles.accountChip,
                      selectedAccountId === acc._id && styles.accountChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.accountChipText,
                        selectedAccountId === acc._id && styles.accountChipTextActive,
                      ]}
                    >
                      {acc.email}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* To */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>To</Text>
            <TextInput
              style={styles.fieldInput}
              value={to}
              onChangeText={setTo}
              placeholder="recipient@example.com"
              placeholderTextColor={COLORS.muted}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Subject */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Subject</Text>
            <TextInput
              style={styles.fieldInput}
              value={subject}
              onChangeText={setSubject}
              placeholder="Email subject"
              placeholderTextColor={COLORS.muted}
            />
          </View>

          <View style={styles.divider} />

          {/* Body */}
          <TextInput
            style={styles.bodyInput}
            value={body}
            onChangeText={setBody}
            placeholder="Write your message…"
            placeholderTextColor={COLORS.muted}
            multiline
            textAlignVertical="top"
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.dark },
  container: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  toolbarTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cancelText: { fontSize: 15, color: COLORS.muted },
  sendBtn: {
    backgroundColor: COLORS.primary, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 6, minWidth: 60, alignItems: 'center',
  },
  sendText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  field: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border,
  },
  fieldLabel: { fontSize: 11, color: COLORS.muted, fontWeight: '600', marginBottom: 4 },
  fieldInput: { fontSize: 15, color: COLORS.text, paddingVertical: 0 },
  accountChips: { flexDirection: 'row', gap: 6 },
  accountChip: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 16, borderWidth: 1, borderColor: COLORS.border,
  },
  accountChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  accountChipText: { fontSize: 12, color: COLORS.muted },
  accountChipTextActive: { color: '#fff', fontWeight: '600' },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 4 },
  bodyInput: {
    paddingHorizontal: 16, paddingVertical: 12,
    fontSize: 15, color: COLORS.text, minHeight: 300,
  },
});
