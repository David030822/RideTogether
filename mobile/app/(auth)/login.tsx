import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

export default function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useSession();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const {
    control,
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

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <IconButton icon="chevron-left" onPress={() => router.replace('/(auth)/splash')} />
        <Logo size={16} />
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
        <Text style={styles.orangeLink}>Forgot?</Text>
      </View>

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
    </View>
  );
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: {
      backgroundColor: colors.bg,
      flex: 1,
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
