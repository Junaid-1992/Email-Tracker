import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import {
  useImapAccounts,
  useDeleteImapAccount,
  useSyncImapAccount,
  ImapAccount,
} from '../../hooks/useAccounts';
import EmptyState from '../../components/common/EmptyState';
import { COLORS } from '../../constants';
import { RootStackParamList } from '../../navigation';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

function AccountItem({
  account,
  onDelete,
  onSync,
  syncing,
}: {
  account: ImapAccount;
  onDelete: () => void;
  onSync: () => void;
  syncing: boolean;
}) {
  const lastSync = account.lastSyncAt
    ? formatDistanceToNow(new Date(account.lastSyncAt), { addSuffix: true })
    : 'Never synced';

  return (
    <View style={styles.accountCard}>
      <View style={styles.accountLeft}>
        <View style={[styles.accountIcon, account.syncError ? styles.iconError : styles.iconOk]}>
          <Ionicons
            name={account.syncError ? 'warning-outline' : 'checkmark-outline'}
            size={16}
            color="#fff"
          />
        </View>
        <View style={styles.accountInfo}>
          <Text style={styles.accountEmail} numberOfLines={1}>{account.email}</Text>
          <Text style={styles.accountMeta}>
            {account.host} · Port {account.port}
          </Text>
          <Text style={[styles.syncStatus, account.syncError && styles.syncError]}>
            {account.syncError ? `Error: ${account.syncError.slice(0, 40)}` : lastSync}
          </Text>
        </View>
      </View>

      <View style={styles.accountActions}>
        <TouchableOpacity
          onPress={onSync}
          disabled={syncing}
          style={styles.actionIconBtn}
        >
          {syncing ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons name="refresh-outline" size={20} color={COLORS.primary} />
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.actionIconBtn}>
          <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function AccountsScreen() {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { data: accounts = [], isLoading, refetch, isRefetching } = useImapAccounts();
  const deleteAccount = useDeleteImapAccount();
  const syncAccount = useSyncImapAccount();

  function confirmDelete(account: ImapAccount) {
    Alert.alert(
      'Remove Account',
      `Remove ${account.email}? Synced emails won't be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => deleteAccount.mutate(account._id),
        },
      ]
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Accounts</Text>
          <Text style={styles.headerSub}>
            {accounts.length} IMAP account{accounts.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddAccount')}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={accounts}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <AccountItem
            account={item}
            onDelete={() => confirmDelete(item)}
            onSync={() => {
              syncAccount.mutate(item._id, {
                onSuccess: () => Alert.alert('Sync started', 'Your inbox is being synced'),
                onError: () => Alert.alert('Sync failed', 'Please try again'),
              });
            }}
            syncing={syncAccount.isPending && syncAccount.variables === item._id}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          isLoading ? null : (
            <EmptyState
              icon="server-outline"
              title="No accounts yet"
              message="Add an IMAP account to start syncing your Upwork emails"
              actionLabel="Add Account"
              onAction={() => navigation.navigate('AddAccount')}
            />
          )
        }
        contentContainerStyle={accounts.length === 0 ? styles.emptyList : styles.listContent}
      />

      {/* Help section */}
      {accounts.length > 0 && (
        <View style={[styles.helpBox, { marginBottom: insets.bottom + 16 }]}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.muted} />
          <Text style={styles.helpText}>
            Emails sync automatically every 5 minutes. Only Upwork emails are stored.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.dark },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: COLORS.card, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  headerSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  listContent: { padding: 16, gap: 12 },
  emptyList: { flexGrow: 1 },
  accountCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: COLORS.border,
  },
  accountLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  accountIcon: {
    width: 32, height: 32, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
  },
  iconOk: { backgroundColor: COLORS.primary },
  iconError: { backgroundColor: COLORS.danger },
  accountInfo: { flex: 1, gap: 2 },
  accountEmail: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  accountMeta: { fontSize: 12, color: COLORS.muted },
  syncStatus: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  syncError: { color: COLORS.danger },
  accountActions: { flexDirection: 'row', gap: 4 },
  actionIconBtn: { padding: 8 },
  helpBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    marginHorizontal: 16, padding: 12,
    backgroundColor: COLORS.card, borderRadius: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  helpText: { flex: 1, fontSize: 12, color: COLORS.muted, lineHeight: 16 },
});
