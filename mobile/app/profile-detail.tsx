import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { Avatar, Chip, Label, PrimaryButton, rt } from '@/components/ridetogether-ui';
import { getMe, updateMe, Gender, UserProfile } from '@/src/api/users';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

export default function ProfileDetailScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [ftpWatts, setFtpWatts] = useState('');
  const [vo2Max, setVo2Max] = useState('');

  useEffect(() => {
    getMe()
      .then((p) => {
        setProfile(p);
        setName(p.name ?? '');
        setUsername(p.username ?? '');
        setEmail(p.email ?? '');
        setAge(p.age != null ? String(p.age) : '');
        setGender(p.gender);
        setHeightCm(p.heightCm != null ? String(p.heightCm) : '');
        setWeightKg(p.weightKg != null ? String(p.weightKg) : '');
        setFtpWatts(p.ftpWatts != null ? String(p.ftpWatts) : '');
        setVo2Max(p.vo2Max != null ? String(p.vo2Max) : '');
      })
      .catch(() => Alert.alert('Error', 'Could not load profile.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    if (!name.trim()) { Alert.alert('Missing name', 'Enter your name.'); return; }
    if (!email.trim()) { Alert.alert('Missing email', 'Enter your email.'); return; }
    if (username && !/^[a-zA-Z0-9_.]{3,24}$/.test(username)) {
      Alert.alert('Invalid username', '3-24 chars, letters/numbers/_/.');
      return;
    }
    const ageNum = age ? parseInt(age, 10) : null;
    const heightNum = heightCm ? parseInt(heightCm, 10) : null;
    const weightNum = weightKg ? parseInt(weightKg, 10) : null;
    const ftpNum = ftpWatts ? parseInt(ftpWatts, 10) : null;
    const vo2Num = vo2Max ? parseInt(vo2Max, 10) : null;
    if (age && (!Number.isFinite(ageNum!) || ageNum! < 10 || ageNum! > 120)) {
      Alert.alert('Invalid age', 'Enter an age between 10 and 120.');
      return;
    }
    if (heightCm && (!Number.isFinite(heightNum!) || heightNum! < 80 || heightNum! > 260)) {
      Alert.alert('Invalid height', 'Enter height in cm (80-260).');
      return;
    }
    if (weightKg && (!Number.isFinite(weightNum!) || weightNum! < 25 || weightNum! > 300)) {
      Alert.alert('Invalid weight', 'Enter weight in kg (25-300).');
      return;
    }
    if (ftpWatts && (!Number.isFinite(ftpNum!) || ftpNum! < 50 || ftpNum! > 700)) {
      Alert.alert('Invalid FTP', 'Enter FTP in watts (50-700).');
      return;
    }
    if (vo2Max && (!Number.isFinite(vo2Num!) || vo2Num! < 10 || vo2Num! > 100)) {
      Alert.alert('Invalid VO2 max', 'Enter VO2 max between 10 and 100.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateMe({
        name: name.trim(),
        email: email.trim(),
        username: username.trim() ? username.trim().toLowerCase() : null,
        age: ageNum,
        gender,
        heightCm: heightNum,
        weightKg: weightNum,
        ftpWatts: ftpNum,
        vo2Max: vo2Num,
      });
      setProfile(updated);
      router.back();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Could not save profile.';
      Alert.alert('Error', Array.isArray(msg) ? msg.join('\n') : msg);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator color={rt.color.orange} />
      </View>
    );
  }

  const initials = (name || profile?.name || '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'RT';

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} style={styles.circleButton}>
            <MaterialIcons name="chevron-left" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.topTitle}>Edit profile</Text>
          <View style={styles.circleButton} />
        </View>

        <View style={styles.avatarBlock}>
          <Avatar size={96} initials={initials} seed={0} online />
          <View style={styles.chips}>
            <Chip tone="neon">Online</Chip>
          </View>
        </View>

        <Label style={styles.fieldLabel}>Name</Label>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          placeholderTextColor={colors.text3}
        />

        <Label style={styles.fieldLabel}>Username</Label>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="3-24 chars, letters/numbers/_/."
          placeholderTextColor={colors.text3}
          autoCapitalize="none"
        />

        <Label style={styles.fieldLabel}>Email</Label>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={colors.text3}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Pressable style={styles.passwordRow} onPress={() => router.push('/change-password')}>
          <View style={styles.passwordIcon}>
            <MaterialIcons name="lock-outline" size={18} color={colors.text2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.passwordTitle}>Change password</Text>
            <Text style={styles.passwordSub}>Update your account password</Text>
          </View>
          <MaterialIcons name="chevron-right" size={20} color={colors.text3} />
        </Pressable>

        <Label style={styles.sectionLabel}>Optional details</Label>

        <View style={styles.row}>
          <View style={styles.col}>
            <Label style={styles.fieldLabel}>Age</Label>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={setAge}
              placeholder="—"
              placeholderTextColor={colors.text3}
              keyboardType="number-pad"
              maxLength={3}
            />
          </View>
          <View style={styles.col}>
            <Label style={styles.fieldLabel}>Height (cm)</Label>
            <TextInput
              style={styles.input}
              value={heightCm}
              onChangeText={setHeightCm}
              placeholder="—"
              placeholderTextColor={colors.text3}
              keyboardType="number-pad"
              maxLength={3}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.col}>
            <Label style={styles.fieldLabel}>Weight (kg)</Label>
            <TextInput
              style={styles.input}
              value={weightKg}
              onChangeText={setWeightKg}
              placeholder="—"
              placeholderTextColor={colors.text3}
              keyboardType="number-pad"
              maxLength={3}
            />
          </View>
          <View style={styles.col}>
            <Label style={styles.fieldLabel}>FTP (W)</Label>
            <TextInput
              style={styles.input}
              value={ftpWatts}
              onChangeText={setFtpWatts}
              placeholder="—"
              placeholderTextColor={colors.text3}
              keyboardType="number-pad"
              maxLength={3}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.col}>
            <Label style={styles.fieldLabel}>VO2 max</Label>
            <TextInput
              style={styles.input}
              value={vo2Max}
              onChangeText={setVo2Max}
              placeholder="—"
              placeholderTextColor={colors.text3}
              keyboardType="number-pad"
              maxLength={3}
            />
          </View>
          <View style={styles.col}>
            <Label style={styles.fieldLabel}>Gender</Label>
            <View style={styles.genderRow}>
              {GENDERS.map((g) => {
                const active = gender === g.value;
                return (
                  <Pressable
                    key={g.value}
                    onPress={() => setGender(active ? null : g.value)}
                    style={[styles.genderChip, active && styles.genderChipActive]}
                  >
                    <Text style={[styles.genderChipText, active && styles.genderChipTextActive]}>
                      {g.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <PrimaryButton onPress={handleSave} loading={saving} style={{ marginTop: 24 }}>
          SAVE
        </PrimaryButton>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
    loadingScreen: { alignItems: 'center', backgroundColor: colors.bg, flex: 1, justifyContent: 'center' },
    content: { paddingBottom: 40, paddingHorizontal: 18, paddingTop: 56 },
    topRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
    topTitle: { color: colors.text, fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
    circleButton: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 999, height: 40, justifyContent: 'center', width: 40 },
    avatarBlock: { alignItems: 'center', gap: 8, marginBottom: 20 },
    chips: { flexDirection: 'row', gap: 6 },
    fieldLabel: { marginBottom: 6, marginTop: 14 },
    sectionLabel: { marginBottom: 6, marginTop: 24 },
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
    passwordRow: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1.5,
      flexDirection: 'row',
      gap: 12,
      marginTop: 18,
      padding: 12,
    },
    passwordIcon: { alignItems: 'center', backgroundColor: colors.surface2, borderRadius: 10, height: 36, justifyContent: 'center', width: 36 },
    passwordTitle: { color: colors.text, fontSize: 14, fontWeight: '900' },
    passwordSub: { color: colors.text2, fontSize: 12, marginTop: 2 },
    row: { flexDirection: 'row', gap: 12 },
    col: { flex: 1 },
    genderRow: { flexDirection: 'row', gap: 4, marginTop: 0 },
    genderChip: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 10, borderWidth: 1.5, flex: 1, paddingVertical: 10 },
    genderChipActive: { backgroundColor: colors.featureBg, borderColor: colors.featureBg },
    genderChipText: { color: colors.text2, fontSize: 11, fontWeight: '900', letterSpacing: 0.3 },
    genderChipTextActive: { color: rt.color.white },
  });
}
