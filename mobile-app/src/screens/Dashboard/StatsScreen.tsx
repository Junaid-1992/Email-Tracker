import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useEmails } from '../../hooks/useEmails';
import Loading from '../../components/common/Loading';
import { COLORS, TYPE_COLORS } from '../../constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface StatCardProps {
  icon: string;
  label: string;
  value: string | number;
  color: string;
  bg: string;
}

function StatCard({ icon, label, value, color, bg }: StatCardProps) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

interface BarProps {
  label: string;
  count: number;
  total: number;
  color: string;
  bg: string;
}

function Bar({ label, count, total, color, bg }: BarProps) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  const maxWidth = SCREEN_WIDTH - 80;

  return (
    <View style={styles.barRow}>
      <View style={styles.barLabelWrap}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={styles.barCount}>{count}</Text>
      </View>
      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            { width: (maxWidth * pct) / 100, backgroundColor: color, minWidth: count > 0 ? 4 : 0 },
          ]}
        />
      </View>
    </View>
  );
}

export default function StatsScreen() {
  const insets = useSafeAreaInsets();

  // Fetch all emails (no filters, large page)
  const { data, isLoading, refetch, isRefetching } = useEmails({});

  const emails = useMemo(
    () => data?.pages.flatMap((p) => p.emails) ?? [],
    [data]
  );

  const stats = useMemo(() => {
    const total = emails.length;
    const unread = emails.filter((e) => !e.isRead).length;
    const read = total - unread;

    const byType: Record<string, number> = {
      job: 0,
      interview: 0,
      payment: 0,
      message: 0,
      other: 0,
    };
    emails.forEach((e) => {
      byType[e.type] = (byType[e.type] || 0) + 1;
    });

    const withAttachments = emails.filter(
      (e) => e.attachments && e.attachments.length > 0
    ).length;

    // Recent 7 days
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = emails.filter(
      (e) => new Date(e.date).getTime() > sevenDaysAgo
    ).length;

    return { total, unread, read, byType, withAttachments, recent };
  }, [emails]);

  if (isLoading) return <Loading message="Loading stats…" />;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Statistics</Text>
        <Text style={styles.headerSub}>Your Upwork email overview</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Overview cards */}
        <Text style={styles.sectionTitle}>Overview</Text>
        <View style={styles.statsGrid}>
          <StatCard
            icon="mail"
            label="Total Emails"
            value={stats.total}
            color={COLORS.primary}
            bg="#0a3a1a"
          />
          <StatCard
            icon="mail-unread"
            label="Unread"
            value={stats.unread}
            color="#f59e0b"
            bg="#3a2900"
          />
          <StatCard
            icon="checkmark-circle"
            label="Read"
            value={stats.read}
            color="#22c55e"
            bg="#0a2e18"
          />
          <StatCard
            icon="time"
            label="Last 7 Days"
            value={stats.recent}
            color="#a78bfa"
            bg="#1e0a3a"
          />
          <StatCard
            icon="attach"
            label="With Attachments"
            value={stats.withAttachments}
            color="#38bdf8"
            bg="#0a1e3a"
          />
          <StatCard
            icon="trending-up"
            label="Read Rate"
            value={
              stats.total > 0
                ? `${Math.round((stats.read / stats.total) * 100)}%`
                : '0%'
            }
            color={COLORS.primary}
            bg="#0a3a1a"
          />
        </View>

        {/* Type breakdown */}
        <Text style={styles.sectionTitle}>By Category</Text>
        <View style={styles.barsCard}>
          {Object.entries(stats.byType).map(([type, count]) => {
            const color = TYPE_COLORS[type]?.text || COLORS.muted;
            const bg = TYPE_COLORS[type]?.bg || COLORS.card;
            return (
              <Bar
                key={type}
                label={type.charAt(0).toUpperCase() + type.slice(1)}
                count={count}
                total={stats.total}
                color={color}
                bg={bg}
              />
            );
          })}
        </View>

        {/* Read vs Unread visual */}
        <Text style={styles.sectionTitle}>Read Status</Text>
        <View style={styles.donutCard}>
          {stats.total > 0 ? (
            <>
              <View style={styles.donutRow}>
                <View style={styles.donutSegment}>
                  <Text style={styles.donutPct}>
                    {Math.round((stats.read / stats.total) * 100)}%
                  </Text>
                  <Text style={styles.donutLabel}>Read</Text>
                  <View style={[styles.donutBar, { backgroundColor: COLORS.primary }]}>
                    <View
                      style={[
                        styles.donutFill,
                        {
                          width: `${(stats.read / stats.total) * 100}%`,
                          backgroundColor: COLORS.primary,
                        },
                      ]}
                    />
                  </View>
                </View>
                <View style={styles.donutSegment}>
                  <Text style={styles.donutPct}>
                    {Math.round((stats.unread / stats.total) * 100)}%
                  </Text>
                  <Text style={styles.donutLabel}>Unread</Text>
                  <View style={[styles.donutBar, { backgroundColor: COLORS.card }]}>
                    <View
                      style={[
                        styles.donutFill,
                        {
                          width: `${(stats.unread / stats.total) * 100}%`,
                          backgroundColor: '#f59e0b',
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>
            </>
          ) : (
            <Text style={styles.emptyStatsText}>No emails yet</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.dark },
  header: {
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: COLORS.card, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  headerSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  content: { padding: 16, gap: 8 },
  sectionTitle: {
    fontSize: 12, fontWeight: '700', color: COLORS.muted,
    textTransform: 'uppercase', letterSpacing: 1, marginTop: 12, marginBottom: 8,
  },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.card, borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: COLORS.border,
    borderLeftWidth: 3,
    width: (SCREEN_WIDTH - 42) / 2,
  },
  statIcon: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  statValue: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
  barsCard: {
    backgroundColor: COLORS.card, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: COLORS.border, gap: 12,
  },
  barRow: { gap: 6 },
  barLabelWrap: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  barCount: { fontSize: 13, color: COLORS.muted },
  barTrack: {
    height: 8, backgroundColor: COLORS.dark,
    borderRadius: 4, overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: 4 },
  donutCard: {
    backgroundColor: COLORS.card, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: COLORS.border,
  },
  donutRow: { flexDirection: 'row', gap: 16 },
  donutSegment: { flex: 1, gap: 4 },
  donutPct: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  donutLabel: { fontSize: 12, color: COLORS.muted },
  donutBar: { height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 4 },
  donutFill: { height: '100%', borderRadius: 5 },
  emptyStatsText: { textAlign: 'center', color: COLORS.muted, fontSize: 14, padding: 24 },
});
