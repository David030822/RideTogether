import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from '@/src/context/AuthContext';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId: '74622726194-qrvlf261qne8npfo7jvah4bgkbjfhmjk.apps.googleusercontent.com',
  iosClientId: '74622726194-cicah1u0rhrgjh9fmoo9cbs14gciap4i.apps.googleusercontent.com',
});

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    </SessionProvider>
  );
}
