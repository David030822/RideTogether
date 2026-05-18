import { Platform } from 'react-native';

export const RideTheme = {
  color: {
    orange: '#FF4D1A',
    orangeDeep: '#D93A0E',
    orangeSoft: '#FFE4D6',
    orangeWash: '#FFF6F1',
    neon: '#C7FF3E',
    neonDeep: '#9EE000',
    neonSoft: '#EEFFC7',
    ink: '#0B0B0C',
    ink2: '#1A1A1D',
    text: '#0B0B0C',
    text2: '#51525C',
    text3: '#8A8B95',
    bg: '#FAFAF7',
    surface: '#FFFFFF',
    surface2: '#F2F2EE',
    line: '#E6E6E0',
    lineStrong: '#D2D2CB',
    featureBg: '#0B0B0C',
    featureLine: '#1A1A1D',
    danger: '#E5484D',
    warn: '#F5A524',
    info: '#3B82F6',
    white: '#FFFFFF',
  },
  radius: {
    card: 20,
    tile: 14,
    input: 12,
    chip: 6,
    pill: 999,
  },
  spacing: {
    screen: 18,
  },
};

const tintColorLight = RideTheme.color.orange;
const tintColorDark = RideTheme.color.white;

export const Colors = {
  light: {
    text: RideTheme.color.text,
    background: RideTheme.color.bg,
    tint: tintColorLight,
    icon: RideTheme.color.text3,
    tabIconDefault: RideTheme.color.text3,
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: RideTheme.color.white,
    background: RideTheme.color.ink,
    tint: tintColorDark,
    icon: 'rgba(255,255,255,0.66)',
    tabIconDefault: 'rgba(255,255,255,0.42)',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    serif: 'Georgia',
    rounded: 'System',
    mono: 'Menlo',
  },
  default: {
    sans: 'sans-serif',
    serif: 'serif',
    rounded: 'sans-serif',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
