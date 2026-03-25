import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEmails, Email, useMarkRead, useDeleteEmail } from '../../hooks/useEmails';
import { useImapAccounts } from '../../hooks/useAccounts';
import { useNotifications } from '../../hooks/useNotifications';
import { useAuth } from '../../hooks/useAuth';
import EmailRow from '../../components/emails/EmailRow';
import EmptyState from '../../components/common/EmptyState';
import AccountSidebar from '../../components/sidebar/AccountSidebar';
import { COLORS, EMAIL_TYPES } from '../../constants';
import { RootStackParamList } from '../../navigation';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export default function EmailListScreen() {
  const { user, logout } = useAuth();
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { data: accounts = [] } = useImapAccounts();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [type, setType] = useState('');
  const [isRead, setIsRead] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>();
  const markRead = useMarkRead();
  const deleteEmail = useDeleteEmail();

  // Set up real-time notifications
  useNotifications(user?._id);

  function handleSearchChange(text: string) {
    setSearch(text);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setDebouncedSearch(text), 400);
  }

  // Build filters including selected account
  const filters: Record<string, string> = {};
  if (type) filters.type = type;
  if (isRead) filters.isRead = isRead;
  if (debouncedSearch) filters.search = debouncedSearch;
  if (selectedAccountId) filters.accountId = selectedAccountId;

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useEmails(filters);

  const emails = data?.pages.flatMap((p) => p.emails) ?? [];
  const total = data?.pages[0]?.pagination?.total ?? 0;

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: Email }) => (
      <EmailRow
        email={item}
        onPress={() => navigation.navigate('EmailDetail', { emailId: item._id })}
        onMarkRead={() => markRead.mutate({ id: item._id, isRead: !item.isRead })}
        onDelete={() => deleteEmail.mutate(item._id)}
      />
    ),
    [navigation, markRead, deleteEmail]
  );

  const renderFooter = () => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator color={COLORS.primary} size="small" />
      </View>
    );
  };

  const unreadCount = emails.filter((e) => !e.isRead).length;

  // Determine the header subtitle
  const selectedAccount = selectedAccountId
    ? accounts.find((a) => a._id === selectedAccountId)
    : null;

  function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  }

  return (
    <GestureHandlerRootView style={styles.flex}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            {/* Hamburger menu to open sidebar */}
            <TouchableOpacity
              style={styles.menuBtn}
              onPress={() => setSidebarVisible(true)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <View style={styles.menuIcon}>
                <View style={styles.menuLine} />
                <View style={[styles.menuLine, styles.menuLineShort]} />
                <View style={styles.menuLine} />
              </View>
            </TouchableOpacity>

            <View style={styles.headerTitleBlock}>
              <Text style={styles.headerTitle}>
                {selectedAccount ? 'Inbox' : 'All Inboxes'}
              </Text>
              {selectedAccount ? (
                <Text style={styles.headerAccountName} numberOfLines={1}>
                  {selectedAccount.email}
                </Text>
              ) : (
                <Text style={styles.headerSub}>
                  {isLoading
                    ? 'Loading…'
                    : `${total.toLocaleString()} email${total !== 1 ? 's' : ''}${
                        unreadCount > 0 ? ` · ${unreadCount} unread` : ''
                      }`}
                </Text>
              )}
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => navigation.navigate('ManualEmail')}
              >
                <Ionicons name="add-circle-outline" size={24} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Account chip when filtered */}
          {selectedAccountId && (
            <View style={styles.activeFilterBar}>
              <View style={styles.activeAccountChip}>
                <Ionicons name="mail-outline" size={12} color={COLORS.primary} />
                <Text style={styles.activeAccountChipText} numberOfLines={1}>
                  {selectedAccount?.email}
                </Text>
                <TouchableOpacity onPress={() => setSelectedAccountId(null)} hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}>
                  <Ionicons name="close-circle" size={14} color={COLORS.muted} />
                </TouchableOpacity>
              </View>
              {selectedAccount && (
                <Text style={styles.activeFilterCount}>
                  {isLoading ? '…' : `${total} emails`}
                </Text>
              )}
            </View>
          )}

          {/* Search bar */}
          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={16} color={COLORS.muted} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={handleSearchChange}
                placeholder="Search emails…"
                placeholderTextColor={COLORS.muted}
                returnKeyType="search"
              />
              {search.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setSearch('');
                    setDebouncedSearch('');
                  }}
                >
                  <Ionicons name="close-circle" size={16} color={COLORS.muted} />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              onPress={() => setShowFilters(!showFilters)}
              style={[styles.filterBtn, (showFilters || type || isRead) && styles.filterBtnActive]}
            >
              <Ionicons
                name="options-outline"
                size={18}
                color={showFilters || type || isRead ? '#fff' : COLORS.muted}
              />
            </TouchableOpacity>
          </View>

          {/* Filter chips */}
          {showFilters && (
            <View style={styles.filterRow}>
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={EMAIL_TYPES}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => setType(item.value === type ? '' : item.value)}
                    style={[styles.chip, type === item.value && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, type === item.value && styles.chipTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                )}
                contentContainerStyle={{ gap: 6 }}
              />
            </View>
          )}

          {showFilters && (
            <View style={styles.readFilterRow}>
              {(['', 'false', 'true'] as const).map((val) => (
                <TouchableOpacity
                  key={val}
                  onPress={() => setIsRead(val === isRead ? '' : val)}
                  style={[styles.chip, isRead === val && val !== '' && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isRead === val && val !== '' && styles.chipTextActive,
                    ]}
                  >
                    {val === '' ? 'All' : val === 'false' ? 'Unread' : 'Read'}
                  </Text>
                </TouchableOpacity>
              ))}
              {(type || isRead) && (
                <TouchableOpacity
                  onPress={() => { setType(''); setIsRead(''); }}
                  style={styles.clearBtn}
                >
                  <Text style={styles.clearText}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Email list */}
        <FlatList
          data={emails}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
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
                icon="mail-outline"
                title="No emails found"
                message={
                  search || type || isRead || selectedAccountId
                    ? 'Try adjusting your filters'
                    : 'Add an IMAP account to start syncing emails'
                }
                actionLabel={search || type || isRead || selectedAccountId ? 'Clear filters' : undefined}
                onAction={
                  search || type || isRead || selectedAccountId
                    ? () => {
                        setSearch('');
                        setDebouncedSearch('');
                        setType('');
                        setIsRead('');
                        setSelectedAccountId(null);
                      }
                    : undefined
                }
              />
            )
          }
          contentContainerStyle={emails.length === 0 ? styles.emptyList : undefined}
        />
      </View>

      {/* Sidebar overlay — rendered above everything */}
      <AccountSidebar
        visible={sidebarVisible}
        selectedAccountId={selectedAccountId}
        onSelectAccount={(id) => {
          setSelectedAccountId(id);
        }}
        onClose={() => setSidebarVisible(false)}
        onAddAccount={() => navigation.navigate('AddAccount')}
        onSignOut={handleSignOut}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: COLORS.dark },
  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    gap: 10,
  },
  menuBtn: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIcon: {
    gap: 4,
    width: 22,
  },
  menuLine: {
    height: 2,
    backgroundColor: COLORS.text,
    borderRadius: 1,
    width: '100%',
  },
  menuLineShort: {
    width: '70%',
  },
  headerTitleBlock: {
    flex: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  headerAccountName: {
    fontSize: 11,
    color: COLORS.primary,
    marginTop: 1,
    fontWeight: '500',
  },
  headerSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 6 },
  activeFilterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -4,
  },
  activeAccountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(20, 168, 0, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(20, 168, 0, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    maxWidth: '70%',
  },
  activeAccountChipText: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
    flex: 1,
  },
  activeFilterCount: {
    fontSize: 11,
    color: COLORS.muted,
  },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dark,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.dark,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterRow: { marginTop: 4 },
  readFilterRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.dark,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.muted, fontWeight: '500' },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  clearBtn: { paddingHorizontal: 10, paddingVertical: 5 },
  clearText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  footerLoader: { padding: 16, alignItems: 'center' },
  emptyList: { flexGrow: 1 },
});