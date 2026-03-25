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
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useCreateImapAccount } from '../../hooks/useAccounts';
import { COLORS } from '../../constants';

const PRESETS = [
  { label: 'Gmail', host: 'imap.gmail.com', port: 993, tls: true },
  { label: 'Outlook', host: 'imap-mail.outlook.com', port: 993, tls: true },
  { label: 'Yahoo', host: 'imap.mail.yahoo.com', port: 993, tls: true },
  { label: 'Custom', host: '', port: 993, tls: true },
];

export default function AddAccountScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const createAccount = useCreateImapAccount();

  const [preset, setPreset] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [host, setHost] = useState(PRESETS[0].host);
  const [port, setPort] = useState(String(PRESETS[0].port));
  const [tls, setTls] = useState(PRESETS[0].tls);

  function selectPreset(index: number) {
    setPreset(index);
    const p = PRESETS[index];
    if (p.host) setHost(p.host);
    setPort(String(p.port));
    setTls(p.tls);
  }

  async function handleAdd() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Email and password are required');
      return;
    }
    const portNum = parseInt(port, 10);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      Alert.alert('Error', 'Invalid port number');
      return;
    }

    try {
      await createAccount.mutateAsync({
        email: email.trim().toLowerCase(),
        password,
        host: host.trim(),
        port: portNum,
        tls,
      });
      Alert.alert('Account Added', 'Your IMAP account is being synced', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to add account');
    }
  }

  const isCustom = preset === 3;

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
          <Text style={styles.toolbarTitle}>Add IMAP Account</Text>
          <TouchableOpacity
            onPress={handleAdd}
            disabled={createAccount.isPending}
            style={styles.addBtn}
          >
            {createAccount.isPending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.addBtnText}>Add</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {/* Preset picker */}
          <Text style={styles.sectionTitle}>Provider</Text>
          <View style={styles.presetRow}>
            {PRESETS.map((p, i) => (
              <TouchableOpacity
                key={p.label}
                onPress={() => selectPreset(i)}
                style={[styles.presetBtn, preset === i && styles.presetBtnActive]}
              >
                <Text style={[styles.presetText, preset === i && styles.presetTextActive]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Email */}
          <Text style={styles.label}>Email Address</Text>
          <View style={styles.inputBox}>
            <Ionicons name="mail-outline" size={16} color={COLORS.muted} />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor={COLORS.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Password */}
          <Text style={styles.label}>
            {preset === 0 ? 'App Password' : 'IMAP Password'}
          </Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={16} color={COLORS.muted} />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder={preset === 0 ? 'Gmail App Password' : 'IMAP password'}
              placeholderTextColor={COLORS.muted}
              secureTextEntry={!showPass}
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)}>
              <Ionicons
                name={showPass ? 'eye-off-outline' : 'eye-outline'}
                size={16}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          </View>

          {preset === 0 && (
            <View style={styles.infoBox}>
              <Ionicons name="information-circle-outline" size={14} color={COLORS.primary} />
              <Text style={styles.infoText}>
                Gmail requires an App Password (not your regular password). Enable 2FA first, then
                generate an App Password in your Google Account security settings.
              </Text>
            </View>
          )}

          {/* Custom fields */}
          {isCustom && (
            <>
              <Text style={styles.label}>IMAP Host</Text>
              <View style={styles.inputBox}>
                <Ionicons name="server-outline" size={16} color={COLORS.muted} />
                <TextInput
                  style={styles.input}
                  value={host}
                  onChangeText={setHost}
                  placeholder="imap.example.com"
                  placeholderTextColor={COLORS.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.portRow}>
                <View style={styles.portField}>
                  <Text style={styles.label}>Port</Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      style={styles.input}
                      value={port}
                      onChangeText={setPort}
                      keyboardType="number-pad"
                      placeholder="993"
                      placeholderTextColor={COLORS.muted}
                    />
                  </View>
                </View>
                <View style={styles.tlsField}>
                  <Text style={styles.label}>TLS / SSL</Text>
                  <View style={styles.switchRow}>
                    <Switch
                      value={tls}
                      onValueChange={setTls}
                      trackColor={{ false: COLORS.border, true: COLORS.primary }}
                      thumbColor="#fff"
                    />
                    <Text style={styles.tlsLabel}>{tls ? 'On' : 'Off'}</Text>
                  </View>
                </View>
              </View>
            </>
          )}

          {/* IMAP settings summary for non-custom */}
          {!isCustom && (
            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>IMAP Settings</Text>
              <Text style={styles.summaryLine}>Host: {PRESETS[preset].host}</Text>
              <Text style={styles.summaryLine}>Port: {PRESETS[preset].port} · TLS: Yes</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.dark },
  container: { flex: 1 },
  toolbar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  toolbarTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cancelText: { fontSize: 15, color: COLORS.muted },
  addBtn: {
    backgroundColor: COLORS.primary, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 6, minWidth: 50, alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  content: { padding: 16, gap: 8 },
  sectionTitle: { fontSize: 12, color: COLORS.muted, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  presetBtn: {
    flex: 1, paddingVertical: 8, borderRadius: 10,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', backgroundColor: COLORS.dark,
  },
  presetBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  presetText: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  presetTextActive: { color: '#fff' },
  label: { fontSize: 12, color: COLORS.muted, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.card, borderRadius: 10,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 12, height: 46,
  },
  input: { flex: 1, color: COLORS.text, fontSize: 14 },
  infoBox: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start',
    backgroundColor: '#0f2a40', borderRadius: 10, padding: 10,
    borderWidth: 1, borderColor: '#1e4a6e', marginTop: 4,
  },
  infoText: { flex: 1, fontSize: 12, color: '#93c5fd', lineHeight: 16 },
  portRow: { flexDirection: 'row', gap: 12 },
  portField: { flex: 1 },
  tlsField: { width: 100 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  tlsLabel: { fontSize: 14, color: COLORS.text },
  summaryBox: {
    backgroundColor: COLORS.card, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: COLORS.border, marginTop: 8,
  },
  summaryTitle: { fontSize: 12, fontWeight: '700', color: COLORS.muted, marginBottom: 4, textTransform: 'uppercase' },
  summaryLine: { fontSize: 13, color: COLORS.text, lineHeight: 20 },
});
