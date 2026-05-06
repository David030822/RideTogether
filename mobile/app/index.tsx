import { useContext, useEffect } from 'react';
import { router } from 'expo-router';
import { AuthContext } from '@/src/context/AuthContext';

export default function Index() {
  // Consume AuthContext directly (not useSession) to access isRestoring (D-04, D-06).
  // useSession() strips isRestoring per D-03; this entry point needs it to gate redirects.
  const ctx = useContext(AuthContext);
  const isRestoring = ctx?.isRestoring ?? true;
  const token = ctx?.token ?? null;

  useEffect(() => {
    // D-06: do NOT redirect while restore is in progress — splash screen remains visible (AUTH-08)
    if (isRestoring) return;
    // D-05: imperative redirect via router.replace
    router.replace(token ? '/(tabs)' : '/(auth)/login');
  }, [isRestoring, token]);

  // Returns null while restoring — splash holds (D-06, AUTH-08)
  // Returns null after redirect dispatched — Expo Router unmounts this on navigation
  return null;
}
