import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Label, PrimaryButton } from '@/components/ridetogether-ui';
import { changePassword } from '@/src/api/users';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export default function ChangePasswordScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!current) { Alert.alert('Missing field', 'Enter your current password.'); return; }
    if (next.length < 8) { Alert.alert('Weak password', 'New password must be at least 8 characters.'); return; }
    if (next !== confirm) { Alert.alert('Mismatch', 'New password and confirmation do not match.'); return; }

    setSubmitting(true);
    try {
      await changePassword(current, next);
      Alert.alert('Password updated', 'Your password has been changed.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Could not change password.';
      Alert.alert('Error', Array.isArray(msg) ? msg.join('\n') : msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} style={styles.circleButton}>
            <MaterialIcons name="chevron-left" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.topTitle}>Change password</Text>
          <View style={styles.circleButton} />
        </View>

        <Text style={styles.hint}>Enter your current password, then set a new one (min 8 characters).</Text>

        <Label style={styles.fieldLabel}>Current password</Label>
        <TextInput
          style={styles.input}
          value={current}
          onChangeText={setCurrent}
          placeholder="Current password"
          placeholderTextColor={colors.text3}
          secureTextEntry
          autoCapitalize="none"
        />

        <Label style={styles.fieldLabel}>New password</Label>
        <TextInput
          style={styles.input}
          value={next}
          onChangeText={setNext}
          placeholder="At least 8 characters"
          placeholderTextColor={colors.text3}
          secureTextEntry
          autoCapitalize="none"
        />

        <Label style={styles.fieldLabel}>Confirm new password</Label>
        <TextInput
          style={styles.input}
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Re-enter new password"
          placeholderTextColor={colors.text3}
          secureTextEntry
          autoCapitalize="none"
        />

        <PrimaryButton onPress={handleSubmit} loading={submitting} style={{ marginTop: 24 }}>
          UPDATE PASSWORD
        </PrimaryButton>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
    content: { paddingBottom: 40, paddingHorizontal: 18, paddingTop: 56 },
    topRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
    topTitle: { color: colors.text, fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
    circleButton: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 999, height: 40, justifyContent: 'center', width: 40 },
    hint: { color: colors.text2, fontSize: 13, lineHeight: 18, marginBottom: 4 },
    fieldLabel: { marginBottom: 6, marginTop: 14 },
    input: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1.5,
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
  });
}
