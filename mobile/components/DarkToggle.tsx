import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, View } from 'react-native';
import { rt } from '@/components/ridetogether-ui';
import { useTheme } from '@/src/context/ThemeContext';

const TRACK_W = 64;
const TRACK_H = 32;
const PAD = 3;
const THUMB = TRACK_H - PAD * 2;

export function DarkToggle() {
  const { dark, toggle, colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: dark }}
      accessibilityLabel={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onPress={toggle}
      hitSlop={6}
      style={({ pressed }) => [
        styles.track,
        {
          backgroundColor: dark ? rt.color.ink2 : colors.surface,
          borderColor: colors.lineStrong,
        },
        pressed && { opacity: 0.85 },
      ]}
    >
      <MaterialIcons
        name="wb-sunny"
        size={14}
        color={dark ? colors.text3 : rt.color.orange}
        style={[styles.sun, { opacity: dark ? 0.4 : 1 }]}
      />
      <MaterialIcons
        name="nightlight-round"
        size={14}
        color={dark ? rt.color.neon : colors.text3}
        style={[styles.moon, { opacity: dark ? 1 : 0.45 }]}
      />
      <View
        style={[
          styles.thumb,
          {
            left: dark ? TRACK_W - THUMB - PAD - 1.5 : PAD - 0.5,
            backgroundColor: dark ? rt.color.ink : rt.color.orange,
            shadowColor: dark ? rt.color.neonDeep : rt.color.orange,
            shadowOpacity: dark ? 0.6 : 0.5,
            shadowRadius: dark ? 4 : 6,
            shadowOffset: { width: 0, height: 2 },
            borderColor: dark ? rt.color.neonDeep : 'transparent',
            borderWidth: dark ? 1.5 : 0,
          },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: 999,
    borderWidth: 1.5,
    height: TRACK_H,
    position: 'relative',
    width: TRACK_W,
  },
  sun: {
    left: 8,
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -7 }],
  },
  moon: {
    position: 'absolute',
    right: 8,
    top: '50%',
    transform: [{ translateY: -7 }],
  },
  thumb: {
    borderRadius: 999,
    elevation: 4,
    height: THUMB,
    position: 'absolute',
    top: PAD,
    width: THUMB,
  },
});
