import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  ScrollView,
  TouchableWithoutFeedback,
  StatusBar,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { useImapAccounts, ImapAccount } from '../../hooks/useAccounts';
import { useAuth } from '../../hooks/useAuth';
import { COLORS } from '../../constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SIDEBAR_WIDTH = SCREEN_WIDTH * 0.78;

interface AccountSidebarProps {
  visible: boolean;
  selectedAccountId: string | null; // null = "All Accounts"
  onSelectAccount: (accountId: string | null) => void;
  onClose: () => void;
  onAddAccount: () => void;
  onSignOut: () => void;
}

function AccountItem({
  account,
  isSelected,
  onPress,
}: {
  account: ImapAccount;
  isSelected: boolean;
  onPress: () => void;
}) {
  const initial = account.email[0]?.toUpperCase() || 'A';
  const lastSync = account.lastSyncAt
    ? formatDistanceToNow(new Date(account.lastSyncAt), { addSuffix: true })
    : 'Never synced';

  return (
    <TouchableOpacity
      style={[styles.accountItem, isSelected && styles.accountItemSelected]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.accountAvatar, isSelected && styles.accountAvatarSelected]}>
        <Text style={[styles.accountAvatarText, isSelected && styles.accountAvatarTextSelected]}>
          {initial}
        </Text>
      </View>
      <View style={styles.accountInfo}>
        <Text style={[styles.accountEmail, isSelected && styles.accountEmailSelected]} numberOfLines={1}>
          {account.email}
        </Text>
        <View style={styles.accountMeta}>
          {account.syncError ? (
            <Ionicons name="warning-outline" size={11} color={COLORS.danger} />
          ) : (
            <Ionicons name="checkmark-circle-outline" size={11} color={COLORS.primary} />
          )}
          <Text style={[styles.accountSyncTime, account.syncError && { color: COLORS.danger }]} numberOfLines={1}>
            {account.syncError ? 'Sync error' : lastSync}
          </Text>
        </View>
      </View>
      {isSelected && (
        <View style={styles.selectedIndicator} />
      )}
    </TouchableOpacity>
  );
}

export default function AccountSidebar({
  visible,
  selectedAccountId,
  onSelectAccount,
  onClose,
  onAddAccount,
  onSignOut,
}: AccountSidebarProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { data: accounts = [], isLoading } = useImapAccounts();

  const translateX = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: -SIDEBAR_WIDTH,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible && translateX.__getValue() === -SIDEBAR_WIDTH) {
    // Render nothing when fully hidden for performance
    // But we need to keep it mounted for animation — so we use pointerEvents instead
  }

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Overlay backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View
          style={[
            styles.overlay,
            { opacity: overlayOpacity },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Sidebar panel */}
      <Animated.View
        style={[
          styles.sidebar,
          {
            transform: [{ translateX }],
            paddingTop: insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0),
            paddingBottom: insets.bottom,
          },
        ]}
      >
        {/* Header */}
        <View style={styles.sidebarHeader}>
          <View style={styles.appIconContainer}>
            <View style={styles.appIcon}>
              <Text style={styles.appIconText}>U</Text>
            </View>
            <View>
              <Text style={styles.appTitle}>Upwork Tracker</Text>
              <Text style={styles.appSubtitle} numberOfLines={1}>
                {user?.email || ''}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.sidebarContent}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          {/* All Accounts option */}
          <TouchableOpacity
            style={[styles.allAccountsItem, selectedAccountId === null && styles.allAccountsSelected]}
            onPress={() => {
              onSelectAccount(null);
              onClose();
            }}
            activeOpacity={0.7}
          >
            <View style={[styles.allAccountsIcon, selectedAccountId === null && styles.allAccountsIconSelected]}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={selectedAccountId === null ? '#fff' : COLORS.muted}
              />
            </View>
            <Text style={[styles.allAccountsText, selectedAccountId === null && styles.allAccountsTextSelected]}>
              All Accounts
            </Text>
            {selectedAccountId === null && <View style={styles.selectedIndicator} />}
          </TouchableOpacity>

          {/* Section label */}
          <Text style={styles.sectionLabel}>ACCOUNTS</Text>

          {isLoading ? (
            <ActivityIndicator color={COLORS.primary} style={{ marginTop: 16 }} />
          ) : accounts.length === 0 ? (
            <View style={styles.emptyAccounts}>
              <Ionicons name="server-outline" size={32} color={COLORS.border} />
              <Text style={styles.emptyAccountsText}>No accounts added</Text>
            </View>
          ) : (
            accounts.map((account) => (
              <AccountItem
                key={account._id}
                account={account}
                isSelected={selectedAccountId === account._id}
                onPress={() => {
                  onSelectAccount(account._id);
                  onClose();
                }}
              />
            ))
          )}

          {/* Add account button */}
          <TouchableOpacity
            style={styles.addAccountBtn}
            onPress={() => {
              onClose();
              onAddAccount();
            }}
            activeOpacity={0.7}
          >
            <View style={styles.addAccountIcon}>
              <Ionicons name="add" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.addAccountText}>Add Account</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Footer */}
        <View style={styles.sidebarFooter}>
          <View style={styles.footerDivider} />
          <TouchableOpacity style={styles.signOutBtn} onPress={onSignOut} activeOpacity={0.7}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: '#111827',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 20,
    flexDirection: 'column',
  },
  sidebarHeader: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  appIconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  appIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appIconText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
  },
  appTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  appSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 1,
    maxWidth: SIDEBAR_WIDTH - 90,
  },
  sidebarContent: {
    flex: 1,
    paddingTop: 8,
  },
  allAccountsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginHorizontal: 8,
    borderRadius: 10,
    gap: 12,
    marginBottom: 2,
  },
  allAccountsSelected: {
    backgroundColor: 'rgba(20, 168, 0, 0.12)',
  },
  allAccountsIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.07)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  allAccountsIconSelected: {
    backgroundColor: COLORS.primary,
  },
  allAccountsText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.muted,
  },
  allAccountsTextSelected: {
    color: COLORS.text,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4b5563',
    letterSpacing: 1.2,
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 6,
    textTransform: 'uppercase',
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginHorizontal: 8,
    borderRadius: 10,
    gap: 12,
    marginBottom: 2,
    position: 'relative',
  },
  accountItemSelected: {
    backgroundColor: 'rgba(20, 168, 0, 0.12)',
  },
  accountAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountAvatarSelected: {
    backgroundColor: COLORS.primary,
  },
  accountAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.muted,
  },
  accountAvatarTextSelected: {
    color: '#fff',
  },
  accountInfo: {
    flex: 1,
    gap: 3,
  },
  accountEmail: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textDim,
  },
  accountEmailSelected: {
    color: COLORS.text,
  },
  accountMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  accountSyncTime: {
    fontSize: 11,
    color: '#4b5563',
  },
  selectedIndicator: {
    width: 3,
    height: 20,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
    position: 'absolute',
    right: 0,
    top: '50%',
    marginTop: -10,
  },
  emptyAccounts: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyAccountsText: {
    color: COLORS.muted,
    fontSize: 13,
  },
  addAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginHorizontal: 8,
    borderRadius: 10,
    gap: 12,
    marginTop: 4,
  },
  addAccountIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(20, 168, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(20, 168, 0, 0.3)',
    borderStyle: 'dashed',
  },
  addAccountText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  sidebarFooter: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  footerDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginBottom: 8,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
});
