import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { apiClient } from '@/src/api/client';

// D-07: Hold splash screen at module scope — must happen before any component renders.
// RESEARCH.md Pitfall 1: placing this inside useEffect or a component causes login flash.
SplashScreen.preventAutoHideAsync();

// D-12: SecureStore key constant
const SESSION_KEY = 'ridetogether_session_token';

// Internal context value type — includes isRestoring so app/index.tsx can read it directly
// (Open Question 1 resolution: isRestoring is on the context value but stripped from useSession)
type AuthContextType = {
  token: string | null;
  signIn: (token: string) => void;
  signOut: () => void;
  isRestoring: boolean;
};

// D-01: Named export for context
export const AuthContext = createContext<AuthContextType | null>(null);

// D-03: Public hook — strips isRestoring per D-03/D-04
export function useSession(): Omit<AuthContextType, 'isRestoring'> {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useSession must be wrapped in a <SessionProvider />');
  const { isRestoring: _ignored, ...publicApi } = value;
  return publicApi;
}

// D-01, D-04, D-07, D-08, D-09, D-10, D-11, D-12
export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const tokenRef = useRef<string | null>(null);

  // D-10: Mirror token state to ref so the interceptor always reads the latest value
  // without stale closure issues, and without re-registering interceptors on token change.
  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  // D-11, D-12: Restore token from SecureStore on mount, then release splash screen.
  // D-07: hideAsync() called in finally — runs whether or not a token was found.
  useEffect(() => {
    SecureStore.getItemAsync(SESSION_KEY)
      .then((stored) => {
        setToken(stored ?? null);
      })
      .finally(() => {
        setIsRestoring(false);
        SplashScreen.hideAsync();
      });
  }, []);

  const signIn = (newToken: string): void => {
    setToken(newToken);
    // D-11: Store raw JWT string — no JSON envelope
    SecureStore.setItemAsync(SESSION_KEY, newToken);
  };

  const signOut = (): void => {
    setToken(null);
    SecureStore.deleteItemAsync(SESSION_KEY);
    router.replace('/(auth)/login');
  };

  // D-08, D-09, D-10: Register Axios interceptors once on mount; eject on unmount.
  // Empty deps — token read via tokenRef to avoid stale closures.
  useEffect(() => {
    const reqId = apiClient.interceptors.request.use((config) => {
      if (tokenRef.current) {
        config.headers.Authorization = `Bearer ${tokenRef.current}`;
      }
      return config;
    });

    const resId = apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
        // D-09: 401 on protected routes → signOut() → redirect; auth endpoints are exempt so screens can show inline errors.
        const url = error.config?.url ?? '';
        if (
          error.response?.status === 401 &&
          !url.includes('/auth/login') &&
          !url.includes('/auth/register') &&
          !url.includes('/auth/google')
        ) {
          signOut();
        }
        return Promise.reject(error);
      },
    );

    return () => {
      apiClient.interceptors.request.eject(reqId);
      apiClient.interceptors.response.eject(resId);
    };
  }, []); // empty deps — token read via tokenRef; signOut is stable in this scope

  return (
    <AuthContext.Provider value={{ token, signIn, signOut, isRestoring }}>
      {children}
    </AuthContext.Provider>
  );
}
