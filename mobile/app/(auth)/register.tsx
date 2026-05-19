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
  PrimaryButton,
  rt,
} from '@/components/ridetogether-ui';

const registerSchema = z.object({
  name: z.string().min(2, 'Enter your name'),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username must be 24 characters or less')
    .regex(/^[a-zA-Z0-9_.]+$/, 'Use letters, numbers, underscore, or dot only')
    .transform((value) => value.toLowerCase()),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});
type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useSession();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', username: '', email: '', password: '' },
  });

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<{ token: string }>('/auth/register', data);
      signIn(res.data.token);
      router.replace('/(tabs)');
    } catch (err: any) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message;
      const responseMessage = Array.isArray(message) ? message.join(' ') : String(message ?? '');
      if (status === 409) {
        if (responseMessage.toLowerCase().includes('username')) {
          setError('username', { message: 'Username already in use' });
        } else {
          setError('email', { message: 'Email already registered' });
        }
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

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <IconButton icon="chevron-left" onPress={() => router.back()} />
        <View style={styles.progressRow}>
          <View style={[styles.progressBar, styles.progressActive]} />
          <View style={styles.progressBar} />
          <View style={styles.progressBar} />
        </View>
        <View style={{ width: 42 }} />
      </View>

      <Label style={styles.stepLabel}>Step 01 / 03</Label>
      <Display>Create your rider profile.</Display>
      <Text style={styles.subcopy}>
        Start with the basics. Bike, pace, and photo can come later.
      </Text>

      <View style={styles.form}>
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              icon="person-outline"
              placeholder="Full name"
              autoCapitalize="words"
              editable={!isLoading}
              error={errors.name?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="username"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              icon="alternate-email"
              placeholder="Username"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isLoading}
              error={errors.username?.message}
            />
          )}
        />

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
              placeholder="Password (8+ characters)"
              secureTextEntry
              editable={!isLoading}
              error={errors.password?.message}
            />
          )}
        />
      </View>

      <View style={styles.strengthRow}>
        <View style={styles.strengthOn} />
        <View style={styles.strengthOn} />
        <View style={styles.strengthOn} />
        <View style={styles.strengthOff} />
      </View>
      <Text style={styles.strengthText}>STRONG / ready to ride</Text>

      <View style={styles.termsRow}>
        <View style={styles.checkBox}>
          <MaterialIcons name="check" size={13} color={rt.color.white} />
        </View>
        <Text style={styles.termsText}>
          I agree to the <Text style={styles.termsStrong}>Terms</Text> and{' '}
          <Text style={styles.termsStrong}>Privacy Policy</Text>.
        </Text>
      </View>

      {errors.root ? <Text style={styles.rootError}>{errors.root.message}</Text> : null}

      <PrimaryButton onPress={handleSubmit(onSubmit)} loading={isLoading} style={styles.submit}>
        Continue
      </PrimaryButton>

      <View style={styles.dividerContainer}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerLabel}>or</Text>
        <View style={styles.dividerLine} />
      </View>

      <GhostButton onPress={handleGoogleSignIn}>
        Google
      </GhostButton>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Pressable onPress={() => router.replace('/(auth)/login')}>
          <Text style={styles.footerLink}>Sign in</Text>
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
      marginBottom: 26,
    },
    progressRow: {
      flexDirection: 'row',
      gap: 4,
    },
    progressBar: {
      backgroundColor: colors.lineStrong,
      borderRadius: 3,
      height: 4,
      width: 24,
    },
    progressActive: {
      backgroundColor: rt.color.orange,
    },
    stepLabel: {
      marginBottom: 8,
    },
    subcopy: {
      color: colors.text2,
      fontSize: 14,
      lineHeight: 21,
      marginBottom: 26,
      marginTop: 10,
    },
    form: {
      gap: 12,
    },
    strengthRow: {
      flexDirection: 'row',
      gap: 4,
      marginTop: 12,
    },
    strengthOn: {
      backgroundColor: rt.color.neonDeep,
      borderRadius: 2,
      flex: 1,
      height: 3,
    },
    strengthOff: {
      backgroundColor: colors.line,
      borderRadius: 2,
      flex: 1,
      height: 3,
    },
    strengthText: {
      color: colors.text3,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.4,
      marginTop: 8,
      textTransform: 'uppercase',
    },
    termsRow: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      gap: 10,
      marginTop: 22,
    },
    checkBox: {
      alignItems: 'center',
      backgroundColor: rt.color.orange,
      borderRadius: 5,
      height: 18,
      justifyContent: 'center',
      marginTop: 2,
      width: 18,
    },
    termsText: {
      color: colors.text2,
      flex: 1,
      fontSize: 12,
      lineHeight: 18,
    },
    termsStrong: {
      color: colors.text,
      fontWeight: '900',
    },
    rootError: {
      color: rt.color.danger,
      fontSize: 13,
      marginTop: 14,
    },
    submit: {
      marginTop: 22,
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
