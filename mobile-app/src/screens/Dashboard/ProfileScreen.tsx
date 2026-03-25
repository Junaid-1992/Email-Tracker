import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
  Button,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import {
  storeBiometricEnabled,
  isBiometricEnabled,
  getBiometricType,
} from '../../services/auth';
import { unregisterBackgroundSync, registerBackgroundSync } from '../../services/backgroundSync';
import { notificationsApi } from '../../services/api';
import * as SecureStore from 'expo-secure-store';
import { COLORS } from '../../constants';
import { scheduleLocalNotification } from '@/services/notifications';

interface SettingRowProps {
  icon: string;
  label: string;
  value?: string;
  toggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (v: boolean) => void;
  onPress?: () => void;
  danger?: boolean;
}

function SettingRow({
  icon,
  label,
  value,
  toggle,
  toggleValue,
  onToggle,
  onPress,
  danger,
}: SettingRowProps) {
  return (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      disabled={toggle}
      activeOpacity={toggle ? 1 : 0.7}
    >
      <View style={styles.settingLeft}>
        <Ionicons
          name={icon as any}
          size={20}
          color={danger ? COLORS.danger : COLORS.primary}
        />
        <Text style={[styles.settingLabel, danger && styles.dangerText]}>{label}</Text>
      </View>
      {toggle ? (
        <Switch
          value={toggleValue}
          onValueChange={onToggle}
          trackColor={{ false: COLORS.border, true: COLORS.primary }}
          thumbColor="#fff"
        />
      ) : (
        <View style={styles.settingRight}>
          {value ? <Text style={styles.settingValue}>{value}</Text> : null}
          <Ionicons name="chevron-forward-outline" size={16} color={COLORS.muted} />
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [biometricOn, setBiometricOn] = useState(false);
  const [bgSyncOn, setBgSyncOn] = useState(true);
  const [biometricType, setBiometricType] = useState('Biometrics');

  React.useEffect(() => {
    (async () => {
      const enabled = await isBiometricEnabled();
      setBiometricOn(enabled);
      const type = await getBiometricType();
      setBiometricType(type);
    })();
  }, []);

  async function toggleBiometric(enabled: boolean) {
    await storeBiometricEnabled(enabled);
    setBiometricOn(enabled);
  }

  async function toggleBgSync(enabled: boolean) {
    if (enabled) {
      await registerBackgroundSync();
    } else {
      await unregisterBackgroundSync();
    }
    setBgSyncOn(enabled);
  }

  function confirmLogout() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          // Remove FCM token before logging out
          try {
            const token = await SecureStore.getItemAsync('fcmToken');
            if (token) await notificationsApi.removeToken(token);
          } catch { }
          logout();
        },
      },
    ]);
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {/* User card */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </Text>
          </View>
          <View>
            <Text style={styles.userName}>{user?.email}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{user?.role || 'user'}</Text>
            </View>
          </View>
        </View>

        {/* Security */}
        {/* <Text style={styles.sectionTitle}>Security</Text>
        <View style={styles.section}>
          <SettingRow
            icon="finger-print-outline"
            label={`${biometricType} Login`}
            toggle
            toggleValue={biometricOn}
            onToggle={toggleBiometric}
          />
        </View> */}
        <View style={styles.section}>
          <Button
            title="Test Notification"
            onPress={() => scheduleLocalNotification('Hello', 'New Chat!')}
          />
        </View>
        {/* Notifications */}
        <Text style={styles.sectionTitle}>Background & Sync</Text>
        <View style={styles.section}>
          <SettingRow
            icon="sync-outline"
            label="Background Sync"
            toggle
            toggleValue={bgSyncOn}
            onToggle={toggleBgSync}
          />
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="information-circle-outline" size={20} color={COLORS.muted} />
              <Text style={[styles.settingLabel, { color: COLORS.muted, fontSize: 12 }]}>
                Background sync checks for new emails every 15 minutes
              </Text>
            </View>
          </View>
        </View>

        {/* About */}
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.section}>
          <SettingRow
            icon="information-circle-outline"
            label="Version"
            value="1.0.0"
          />
          <View style={styles.divider} />
          <SettingRow
            icon="shield-checkmark-outline"
            label="Privacy Policy"
            onPress={() => Alert.alert('Privacy Policy', 'Passwords are stored using AES-256 encryption. JWT tokens stored in SecureStore.')}
          />
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <SettingRow
            icon="log-out-outline"
            label="Sign Out"
            onPress={confirmLogout}
            danger
          />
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
  content: { padding: 16, gap: 8 },
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: COLORS.card, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 8,
  },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: '#fff' },
  userName: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  roleBadge: {
    marginTop: 4, alignSelf: 'flex-start',
    backgroundColor: '#0a3a1a', paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 6,
  },
  roleText: { fontSize: 11, color: COLORS.primary, fontWeight: '600', textTransform: 'uppercase' },
  sectionTitle: {
    fontSize: 11, fontWeight: '700', color: COLORS.muted,
    textTransform: 'uppercase', letterSpacing: 1,
    marginTop: 12, marginBottom: 4, paddingHorizontal: 4,
  },
  section: {
    backgroundColor: COLORS.card, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 13,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  settingLabel: { fontSize: 15, color: COLORS.text, flex: 1 },
  settingRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  settingValue: { fontSize: 14, color: COLORS.muted },
  dangerText: { color: COLORS.danger },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: COLORS.border, marginHorizontal: 14 },
});
