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
import { useNavigation } from '@react-navigation/native';
import { useCreateManualEmail } from '../../hooks/useEmails';
import { useImapAccounts } from '../../hooks/useAccounts';
import { COLORS, EMAIL_TYPES } from '../../constants';

export default function ManualEmailScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { data: accounts = [] } = useImapAccounts();
  const createManual = useCreateManualEmail();

  const [form, setForm] = useState({
    imapAccountId: accounts[0]?._id || '',
    from: 'noreply@email.upwork.com',
    to: accounts[0]?.email || '',
    subject: '',
    text: '',
    type: 'message',
    tags: '',
  });

  function update(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleCreate() {
    if (!form.subject.trim()) {
      Alert.alert('Error', 'Subject is required');
      return;
    }
    if (!form.imapAccountId) {
      Alert.alert('Error', 'Please select an account');
      return;
    }
    try {
      await createManual.mutateAsync({
        ...form,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      Alert.alert('Created', 'Email entry added', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to create email');
    }
  }

  const types = EMAIL_TYPES.filter((t) => t.value !== '');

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
          <Text style={styles.toolbarTitle}>Add Email</Text>
          <TouchableOpacity
            onPress={handleCreate}
            disabled={createManual.isPending}
            style={styles.saveBtn}
          >
            {createManual.isPending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveText}>Add</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled">
          {/* Account */}
          <View style={styles.field}>
            <Text style={styles.label}>Account</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chips}>
                {accounts.map((acc) => (
                  <TouchableOpacity
                    key={acc._id}
                    onPress={() => update('imapAccountId', acc._id)}
                    style={[styles.chip, form.imapAccountId === acc._id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, form.imapAccountId === acc._id && styles.chipTextActive]}>
                      {acc.email}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* From */}
          <View style={styles.field}>
            <Text style={styles.label}>From</Text>
            <TextInput
              style={styles.input}
              value={form.from}
              onChangeText={(v) => update('from', v)}
              placeholder="from@email.upwork.com"
              placeholderTextColor={COLORS.muted}
              autoCapitalize="none"
            />
          </View>

          {/* Subject */}
          <View style={styles.field}>
            <Text style={styles.label}>Subject *</Text>
            <TextInput
              style={styles.input}
              value={form.subject}
              onChangeText={(v) => update('subject', v)}
              placeholder="Email subject"
              placeholderTextColor={COLORS.muted}
            />
          </View>

          {/* Type */}
          <View style={styles.field}>
            <Text style={styles.label}>Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chips}>
                {types.map((t) => (
                  <TouchableOpacity
                    key={t.value}
                    onPress={() => update('type', t.value)}
                    style={[styles.chip, form.type === t.value && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, form.type === t.value && styles.chipTextActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Tags */}
          <View style={styles.field}>
            <Text style={styles.label}>Tags (comma-separated)</Text>
            <TextInput
              style={styles.input}
              value={form.tags}
              onChangeText={(v) => update('tags', v)}
              placeholder="urgent, follow-up"
              placeholderTextColor={COLORS.muted}
            />
          </View>

          {/* Body */}
          <View style={styles.field}>
            <Text style={styles.label}>Content</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={form.text}
              onChangeText={(v) => update('text', v)}
              placeholder="Email content…"
              placeholderTextColor={COLORS.muted}
              multiline
              textAlignVertical="top"
            />
          </View>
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
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 6, minWidth: 50, alignItems: 'center',
  },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  field: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border,
  },
  label: { fontSize: 11, color: COLORS.muted, fontWeight: '600', marginBottom: 6 },
  input: { fontSize: 15, color: COLORS.text },
  textArea: { minHeight: 120, paddingTop: 4 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 16, borderWidth: 1, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.muted },
  chipTextActive: { color: '#fff', fontWeight: '600' },
});
