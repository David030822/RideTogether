import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { router } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSession } from '@/src/context/AuthContext';
import { RtColors, useTheme } from '@/src/context/ThemeContext';
import { apiClient } from '@/src/api/client';
import {
  Display,
  Field,
  GhostButton,
  IconButton,
  Label,
  Logo,
  PrimaryButton,
  rt,
} from '@/components/ridetogether-ui';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});
type LoginForm = z.infer<typeof loginSchema>;
type ResetStep = 'hidden' | 'email' | 'code' | 'password' | 'done';

export default function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [resetStep, setResetStep] = useState<ResetStep>('hidden');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetInfo, setResetInfo] = useState<string | null>(null);
  const { signIn } = useSession();
  const { colors, dark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const {
    control,
    getValues,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<{ token: string }>('/auth/login', data);
      signIn(res.data.token);
      router.replace('/(tabs)');
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401) {
        setError('root', { message: 'Incorrect email or password' });
      } else {
        setError('root', { message: 'Something went wrong. Please try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setError('root', {
      message: 'Google Sign-In needs a development build after Google Cloud setup.',
    });
  };

  const startPasswordReset = () => {
    const email = getValues('email').trim().toLowerCase();
    setResetEmail(email);
    setResetCode('');
    setResetPassword('');
    setResetPasswordConfirm('');
    setResetError(null);
    setResetInfo(null);

    if (z.string().email().safeParse(email).success) {
      setResetStep('email');
      requestPasswordReset(email);
    } else {
      setResetStep('email');
    }
  };

  const requestPasswordReset = async (emailArg = resetEmail) => {
    const email = emailArg.trim().toLowerCase();
    if (!z.string().email().safeParse(email).success) {
      setResetError('Enter the email for your account.');
      setResetStep('email');
      return;
    }

    setResetLoading(true);
    setResetError(null);
    try {
      await apiClient.post('/auth/password-reset/request', { email });
      setResetEmail(email);
      setResetStep('code');
      setResetInfo('Check Mailpit for your 6-digit reset code.');
    } catch {
      setResetError('Could not send reset code. Check Mailpit and try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const verifyPasswordResetCode = async () => {
    if (!/^\d{6}$/.test(resetCode.trim())) {
      setResetError('Enter the 6-digit code.');
      return;
    }

    setResetLoading(true);
    setResetError(null);
    try {
      await apiClient.post('/auth/password-reset/verify', { email: resetEmail, code: resetCode.trim() });
      setResetStep('password');
      setResetInfo('Code verified. Choose a new password.');
    } catch {
      setResetError('Invalid or expired code.');
    } finally {
      setResetLoading(false);
    }
  };

  const resetPasswordWithCode = async () => {
    if (resetPassword.length < 8) {
      setResetError('Password must be at least 8 characters.');
      return;
    }
    if (resetPassword !== resetPasswordConfirm) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetLoading(true);
    setResetError(null);
    try {
      await apiClient.post('/auth/password-reset/reset', {
        email: resetEmail,
        code: resetCode.trim(),
        newPassword: resetPassword,
      });
      setResetStep('done');
      setResetInfo('Password updated. Sign in with your new password.');
    } catch {
      setResetError('Could not update password. Request a new code and try again.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <IconButton icon="chevron-left" onPress={() => router.replace('/(auth)/splash')} />
        <Logo size={16} light={dark} />
      </View>

      <View style={styles.header}>
        <Label color={rt.color.orange}>Welcome back</Label>
        <Display>Sign in.</Display>
        <Text style={styles.subcopy}>
          Pick up where you left off. Your saved rides are waiting.
        </Text>
      </View>

      <View style={styles.form}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              icon="mail-outline"
              placeholder="you@example.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              editable={!isLoading}
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              icon="lock-outline"
              placeholder="Password"
              secureTextEntry
              editable={!isLoading}
              error={errors.password?.message}
            />
          )}
        />
      </View>

      <View style={styles.formMeta}>
        <View style={styles.rememberRow}>
          <View style={styles.checkBox}>
            <MaterialIcons name="check" size={13} color={rt.color.white} />
          </View>
          <Text style={styles.metaText}>Remember me</Text>
        </View>
        <Pressable onPress={startPasswordReset}>
          <Text style={styles.orangeLink}>Forgot?</Text>
        </Pressable>
      </View>

      {resetStep !== 'hidden' && (
        <View style={styles.resetPanel}>
          <View style={styles.resetHeader}>
            <Text style={styles.resetTitle}>Reset password</Text>
            <Pressable onPress={() => setResetStep('hidden')} hitSlop={8}>
              <MaterialIcons name="close" size={18} color={colors.text3} />
            </Pressable>
          </View>

          {resetStep === 'email' && (
            <>
              <Field
                value={resetEmail}
                onChangeText={setResetEmail}
                icon="mail-outline"
                placeholder="Email"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                editable={!resetLoading}
              />
              <PrimaryButton onPress={() => requestPasswordReset()} loading={resetLoading}>
                Send code
              </PrimaryButton>
            </>
          )}

          {resetStep === 'code' && (
            <>
              <Text style={styles.resetCopy}>Code sent to {resetEmail}</Text>
              <Field
                value={resetCode}
                onChangeText={setResetCode}
                icon="pin"
                placeholder="6-digit code"
                keyboardType="number-pad"
                maxLength={6}
                editable={!resetLoading}
              />
              <PrimaryButton onPress={verifyPasswordResetCode} loading={resetLoading}>
                Verify code
              </PrimaryButton>
              <Pressable onPress={() => requestPasswordReset(resetEmail)} disabled={resetLoading}>
                <Text style={styles.resetLink}>Resend code</Text>
              </Pressable>
            </>
          )}

          {resetStep === 'password' && (
            <>
              <Field
                value={resetPassword}
                onChangeText={setResetPassword}
                icon="lock-outline"
                placeholder="New password"
                secureTextEntry
                editable={!resetLoading}
              />
              <Field
                value={resetPasswordConfirm}
                onChangeText={setResetPasswordConfirm}
                icon="lock-outline"
                placeholder="Repeat new password"
                secureTextEntry
                editable={!resetLoading}
              />
              <PrimaryButton onPress={resetPasswordWithCode} loading={resetLoading}>
                Update password
              </PrimaryButton>
            </>
          )}

          {resetStep === 'done' && (
            <PrimaryButton onPress={() => setResetStep('hidden')}>
              Back to sign in
            </PrimaryButton>
          )}

          {resetInfo ? <Text style={styles.resetInfo}>{resetInfo}</Text> : null}
          {resetError ? <Text style={styles.resetError}>{resetError}</Text> : null}
        </View>
      )}

      {errors.root ? <Text style={styles.rootError}>{errors.root.message}</Text> : null}

      <PrimaryButton onPress={handleSubmit(onSubmit)} loading={isLoading} style={styles.submit}>
        Sign in
      </PrimaryButton>

      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>OR</Text>
        <View style={styles.divider} />
      </View>

      <View style={styles.socialRow}>
        <GhostButton style={styles.socialButton}>
          Apple
        </GhostButton>
        <GhostButton style={styles.socialButton} onPress={handleGoogleSignIn}>
          Google
        </GhostButton>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>New to RideTogether? </Text>
        <Pressable onPress={() => router.push('/(auth)/register')}>
          <Text style={styles.footerLink}>Create account</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: {
      backgroundColor: colors.bg,
      flex: 1,
    },
    screenContent: {
      flexGrow: 1,
      paddingBottom: 24,
      paddingHorizontal: 24,
      paddingTop: 58,
    },
    topBar: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 30,
    },
    header: {
      gap: 9,
      marginBottom: 30,
    },
    subcopy: {
      color: colors.text2,
      fontSize: 14,
      lineHeight: 21,
    },
    form: {
      gap: 12,
    },
    formMeta: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 14,
    },
    rememberRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 8,
    },
    checkBox: {
      alignItems: 'center',
      backgroundColor: rt.color.orange,
      borderRadius: 5,
      height: 18,
      justifyContent: 'center',
      width: 18,
    },
    metaText: {
      color: colors.text2,
      fontSize: 13,
    },
    orangeLink: {
      color: rt.color.orange,
      fontSize: 13,
      fontWeight: '800',
    },
    rootError: {
      color: rt.color.danger,
      fontSize: 13,
      marginTop: 14,
    },
    resetPanel: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      gap: 10,
      marginTop: 16,
      padding: 14,
    },
    resetHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    resetTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '900',
    },
    resetCopy: {
      color: colors.text2,
      fontSize: 12,
      fontWeight: '700',
    },
    resetLink: {
      color: rt.color.orange,
      fontSize: 12,
      fontWeight: '900',
      textAlign: 'center',
    },
    resetInfo: {
      color: colors.text2,
      fontSize: 12,
      lineHeight: 17,
    },
    resetError: {
      color: rt.color.danger,
      fontSize: 12,
      lineHeight: 17,
    },
    submit: {
      marginTop: 22,
    },
    dividerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 12,
      marginVertical: 24,
    },
    divider: {
      backgroundColor: colors.line,
      flex: 1,
      height: 1,
    },
    dividerText: {
      color: colors.text3,
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 1,
    },
    socialRow: {
      flexDirection: 'row',
      gap: 10,
    },
    socialButton: {
      flex: 1,
    },
    footer: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
    },
    footerText: {
      color: colors.text2,
      fontSize: 13,
    },
    footerLink: {
      color: rt.color.orange,
      fontSize: 13,
      fontWeight: '900',
    },
    dividerContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 24,
      marginBottom: 16,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: '#E0E0E0',
    },
    dividerLabel: {
      fontSize: 14,
      color: '#687076',
      marginHorizontal: 16,
    },
  });
}
