import { Stack, router } from 'expo-router';
import { useContext, useEffect } from 'react';
import { AuthContext } from '@/src/context/AuthContext';

export default function AuthLayout() {
  const ctx = useContext(AuthContext);
  const isRestoring = ctx?.isRestoring ?? true;
  const token = ctx?.token ?? null;

  useEffect(() => {
    if (!isRestoring && token) {
      router.replace('/(tabs)');
    }
  }, [isRestoring, token]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
