import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance } from 'react-native';
import { RideTheme } from '@/constants/theme';

const STORE_KEY = 'rt-dark-mode';

export type RtColors = typeof RideTheme.color;

const lightColors: RtColors = RideTheme.color;

const darkColors: RtColors = {
  ...RideTheme.color,
  text: '#FFFFFF',
  text2: 'rgba(255,255,255,0.66)',
  text3: 'rgba(255,255,255,0.42)',
  bg: '#0B0B0C',
  surface: '#16161A',
  surface2: '#1F1F24',
  line: '#2A2A30',
  lineStrong: '#3A3A42',
  orangeSoft: 'rgba(255,77,26,0.16)',
  orangeWash: 'rgba(255,77,26,0.08)',
  neonSoft: 'rgba(199,255,62,0.18)',
  featureBg: '#1F1F24',
  featureLine: '#2A2A30',
};

type ThemeContextValue = {
  dark: boolean;
  ready: boolean;
  colors: RtColors;
  toggle: () => void;
  setDark: (next: boolean) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  dark: false,
  ready: false,
  colors: lightColors,
  toggle: () => {},
  setDark: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDarkState] = useState<boolean>(
    Appearance.getColorScheme() === 'dark',
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    SecureStore.getItemAsync(STORE_KEY)
      .then((value) => {
        if (cancelled) return;
        if (value === '1' || value === '0') {
          setDarkState(value === '1');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setDark = useCallback((next: boolean) => {
    setDarkState(next);
    SecureStore.setItemAsync(STORE_KEY, next ? '1' : '0').catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setDarkState((current) => {
      const next = !current;
      SecureStore.setItemAsync(STORE_KEY, next ? '1' : '0').catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      dark,
      ready,
      colors: dark ? darkColors : lightColors,
      toggle,
      setDark,
    }),
    [dark, ready, toggle, setDark],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function useColors() {
  return useContext(ThemeContext).colors;
}

export function useDark() {
  return useContext(ThemeContext).dark;
}
