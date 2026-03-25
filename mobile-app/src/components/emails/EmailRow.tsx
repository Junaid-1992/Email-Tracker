import React, { useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { COLORS, TYPE_COLORS } from '../../constants';
import { Email } from '../../hooks/useEmails';

interface EmailRowProps {
  email: Email;
  isSelected?: boolean;
  onPress: () => void;
  onMarkRead?: () => void;
  onDelete?: () => void;
}

export default function EmailRow({
  email,
  isSelected,
  onPress,
  onMarkRead,
  onDelete,
}: EmailRowProps) {
  const swipeRef = useRef<Swipeable>(null);

  const dateStr = email.date
    ? formatDistanceToNow(new Date(email.date), { addSuffix: true })
    : '';

  const typeColor = TYPE_COLORS[email.type] || TYPE_COLORS.other;

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>
  ) => {
    const scale = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [1, 0],
      extrapolate: 'clamp',
    });

    return (
      <View style={styles.rightActions}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: COLORS.primary }]}
            onPress={() => {
              swipeRef.current?.close();
              onMarkRead?.();
            }}
          >
            <Ionicons
              name={email.isRead ? 'mail-unread-outline' : 'checkmark-done-outline'}
              size={20}
              color="#fff"
            />
            <Text style={styles.actionText}>
              {email.isRead ? 'Unread' : 'Read'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View style={{ transform: [{ scale }] }}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: COLORS.danger }]}
            onPress={() => {
              swipeRef.current?.close();
              Alert.alert('Delete Email', 'Are you sure?', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: onDelete,
                },
              ]);
            }}
          >
            <Ionicons name="trash-outline" size={20} color="#fff" />
            <Text style={styles.actionText}>Delete</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  };

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRightActions}
      overshootRight={false}
      friction={2}
      rightThreshold={40}
    >
      <TouchableOpacity
        onPress={onPress}
        style={[
          styles.container,
          isSelected && styles.selected,
          !email.isRead && styles.unread,
        ]}
        activeOpacity={0.7}
      >
        {/* Unread indicator */}
        <View style={styles.dotWrap}>
          {!email.isRead ? (
            <View style={styles.dot} />
          ) : (
            <View style={styles.dotEmpty} />
          )}
        </View>

        <View style={styles.content}>
          {/* From + date */}
          <View style={styles.row}>
            <Text
              style={[styles.from, !email.isRead && styles.bold]}
              numberOfLines={1}
            >
              {email.from.split('@')[0]}
            </Text>
            <Text style={styles.date}>{dateStr}</Text>
          </View>

          {/* Subject */}
          <Text
            style={[styles.subject, !email.isRead && styles.bold]}
            numberOfLines={1}
          >
            {email.subject || '(no subject)'}
          </Text>

          {/* Tags row */}
          <View style={styles.tagsRow}>
            {email.type && email.type !== 'other' && (
              <View style={[styles.badge, { backgroundColor: typeColor.bg }]}>
                <Text style={[styles.badgeText, { color: typeColor.text }]}>
                  {email.type}
                </Text>
              </View>
            )}
            {email.tags?.slice(0, 2).map((tag) => (
              <View key={tag} style={styles.tagBadge}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
            {email.attachments && email.attachments.length > 0 && (
              <Ionicons
                name="attach-outline"
                size={12}
                color={COLORS.muted}
                style={styles.attachIcon}
              />
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.dark,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  selected: {
    backgroundColor: COLORS.card,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  unread: {
    backgroundColor: '#0f172a',
  },
  dotWrap: {
    width: 20,
    alignItems: 'center',
    marginTop: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  dotEmpty: {
    width: 8,
    height: 8,
  },
  content: {
    flex: 1,
    gap: 3,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  from: {
    fontSize: 14,
    color: COLORS.textDim,
    flex: 1,
  },
  date: {
    fontSize: 11,
    color: COLORS.muted,
    marginLeft: 8,
  },
  subject: {
    fontSize: 14,
    color: COLORS.textDim,
  },
  bold: {
    fontWeight: '700',
    color: COLORS.text,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tagBadge: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagText: {
    fontSize: 10,
    color: COLORS.muted,
  },
  attachIcon: {
    marginLeft: 'auto',
  },
  rightActions: {
    flexDirection: 'row',
  },
  actionBtn: {
    width: 70,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
});

// Extend missing type
declare module '../../constants' {
  interface Colors {
    textDim: string;
  }
}
