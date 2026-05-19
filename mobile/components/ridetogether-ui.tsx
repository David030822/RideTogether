import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ComponentProps, ReactNode, useMemo } from 'react';
import {
  ActivityIndicator,
  DimensionValue,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { RideTheme } from '@/constants/theme';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

export const rt = RideTheme;

export const rides = [
  {
    seed: 0,
    title: 'Sunrise gravel push',
    location: 'Berliner Forst',
    distance: '2.4',
    km: 68,
    elev: 420,
    pace: '24-28 km/h',
    time: '06:00',
    date: 'Tue tomorrow',
    joined: 7,
    cap: 12,
    type: 'Gravel',
    live: true,
  },
  {
    seed: 1,
    title: 'Tempo loop after work',
    location: 'Grunewald to Wannsee',
    distance: '5.1',
    km: 42,
    elev: 180,
    pace: '28-32 km/h',
    time: '18:30',
    date: 'Today',
    joined: 4,
    cap: 8,
    type: 'Road',
    live: false,
  },
  {
    seed: 4,
    title: 'Coffee ride social',
    location: 'Kreuzberg',
    distance: '0.8',
    km: 22,
    elev: 60,
    pace: '20-22 km/h',
    time: '09:30',
    date: 'Sat',
    joined: 11,
    cap: 20,
    type: 'Casual',
    live: false,
  },
  {
    seed: 3,
    title: 'Spreewald long day',
    location: 'Lubbenau',
    distance: '12.0',
    km: 142,
    elev: 380,
    pace: '26-30 km/h',
    time: '07:00',
    date: 'Sun',
    joined: 6,
    cap: 15,
    type: 'Road',
    live: false,
  },
];

const photoPalettes = [
  ['#C75D2C', '#6B2D1A', '#1A1209'],
  ['#2A3D2A', '#4A5530', '#1A1F12'],
  ['#3A2A4A', '#1F1830', '#0A0810'],
  ['#6B7280', '#3F4956', '#1A1F26'],
  ['#C9874A', '#8B5436', '#2A1810'],
  ['#4A5258', '#2A2F33', '#0F1214'],
];

export function Screen({
  children,
  padded = true,
  scroll = false,
  style,
  contentContainerStyle,
}: {
  children: ReactNode;
  padded?: boolean;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (scroll) {
    return (
      <ScrollView
        style={[styles.screen, style]}
        contentContainerStyle={[
          padded && styles.screenPadding,
          contentContainerStyle,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    );
  }

  return <View style={[styles.screen, padded && styles.screenPadding, style]}>{children}</View>;
}

export function Logo({ light = false, size = 18 }: { light?: boolean; size?: number }) {
  const color = light ? rt.color.white : rt.color.ink;
  return (
    <View style={staticStyles.logoRow}>
      <View style={[staticStyles.logoChevron, { borderColor: color, width: size * 0.9, height: size * 0.9 }]} />
      <View style={[staticStyles.logoChevron, { borderColor: rt.color.orange, width: size * 0.9, height: size * 0.9 }]} />
      <Text style={[staticStyles.logoText, { color, fontSize: size }]}>
        RIDE<Text style={{ color: rt.color.orange }}>/</Text>TOGETHER
      </Text>
    </View>
  );
}

export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <View style={[staticStyles.logoMark, { width: size, height: size, borderRadius: size * 0.25 }]}>
      <View style={[staticStyles.markChevron, { borderColor: rt.color.white }]} />
      <View style={[staticStyles.markChevron, { borderColor: rt.color.orange }]} />
      <View style={staticStyles.markDot} />
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  light = false,
  style,
}: {
  icon: IconName;
  onPress?: () => void;
  light?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        light && styles.iconButtonLight,
        pressed && styles.pressed,
        style,
      ]}
    >
      <MaterialIcons name={icon} size={20} color={light ? rt.color.white : colors.text} />
    </Pressable>
  );
}

export function Label({ children, color, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const resolvedColor = color ?? colors.text3;
  return <Text style={[styles.label, { color: resolvedColor }, style]}>{children}</Text>;
}

export function Display({ children, size = 'large', light = false, style }: { children: ReactNode; size?: 'medium' | 'large' | 'xl'; light?: boolean; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <Text style={[
      styles.display,
      size === 'medium' && styles.displayMedium,
      size === 'xl' && styles.displayXl,
      light && { color: rt.color.white },
      style,
    ]}>
      {children}
    </Text>
  );
}

export function PrimaryButton({
  children,
  onPress,
  loading = false,
  disabled = false,
  dark = false,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        dark && { backgroundColor: rt.color.ink },
        (disabled || loading) && { opacity: 0.65 },
        pressed && !(disabled || loading) && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={rt.color.white} />
      ) : (
        <Text style={styles.primaryButtonText}>{children}</Text>
      )}
    </Pressable>
  );
}

export function GhostButton({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.ghostButton, pressed && styles.pressed, style]}>
      <Text style={styles.ghostButtonText}>{children}</Text>
    </Pressable>
  );
}

export function Field({
  icon,
  error,
  style,
  ...props
}: TextInputProps & {
  icon?: IconName;
  error?: string;
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.fieldWrap}>
      <View style={[styles.field, error && styles.fieldError]}>
        {icon && <MaterialIcons name={icon} size={18} color={colors.text3} style={styles.fieldIcon} />}
        <TextInput
          placeholderTextColor={colors.text3}
          style={[styles.input, icon && { paddingLeft: 44 }, style]}
          {...props}
        />
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export function Chip({
  children,
  tone = 'line',
  style,
  textStyle,
}: {
  children: ReactNode;
  tone?: 'ink' | 'line' | 'orange' | 'neon';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View
      style={[
        styles.chip,
        tone === 'ink' && styles.chipInk,
        tone === 'orange' && styles.chipOrange,
        tone === 'neon' && styles.chipNeon,
        style,
      ]}
    >
      <Text
        style={[
          styles.chipText,
          tone === 'ink' && { color: rt.color.white },
          tone === 'orange' && { color: rt.color.orangeDeep },
          tone === 'neon' && { color: rt.color.ink },
          textStyle,
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

export function LiveBadge({ children = 'LIVE' }: { children?: ReactNode }) {
  return (
    <View style={staticStyles.liveBadge}>
      <View style={staticStyles.liveDot} />
      <Text style={staticStyles.liveBadgeText}>{children}</Text>
    </View>
  );
}

export function PhotoBlock({
  seed = 0,
  height,
  label,
  style,
}: {
  seed?: number;
  height?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = photoPalettes[seed % photoPalettes.length];
  return (
    <View style={[staticStyles.photo, height ? { height } : undefined, { backgroundColor: palette[2] }, style]}>
      <View style={[staticStyles.photoBandTop, { backgroundColor: palette[0] }]} />
      <View style={[staticStyles.photoBandMid, { backgroundColor: palette[1] }]} />
      <View style={staticStyles.photoSun} />
      <View style={staticStyles.photoStripes}>
        {Array.from({ length: 8 }).map((_, index) => (
          <View key={index} style={staticStyles.photoStripe} />
        ))}
      </View>
      <MaterialIcons name="directions-bike" size={86} color="rgba(0,0,0,0.45)" style={staticStyles.photoBike} />
      {label ? <Text style={staticStyles.photoLabel}>{label}</Text> : null}
    </View>
  );
}

export function Avatar({
  size = 36,
  initials = 'AM',
  seed = 0,
  online = false,
}: {
  size?: number;
  initials?: string;
  seed?: number;
  online?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const palette = photoPalettes[seed % photoPalettes.length];
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette[0] }]}>
        <Text style={[styles.avatarText, { fontSize: size * 0.34 }]}>{initials}</Text>
      </View>
      {online ? <View style={[styles.onlineDot, { width: size * 0.3, height: size * 0.3, borderRadius: size * 0.15 }]} /> : null}
    </View>
  );
}

export function AvatarStack({ count = 3, size = 24 }: { count?: number; size?: number }) {
  return (
    <View style={staticStyles.avatarStack}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={{ marginLeft: index === 0 ? 0 : -size * 0.35 }}>
          <Avatar size={size} seed={index + 1} initials={['MK', 'JL', 'TR'][index] ?? 'RT'} />
        </View>
      ))}
    </View>
  );
}

export function RideCard({ ride, large = false, isJoined = false, onPress }: { ride: (typeof rides)[number]; large?: boolean; isJoined?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.rideCard, pressed && styles.pressed]}>
      <View style={{ height: large ? 160 : 120 }}>
        <PhotoBlock seed={ride.seed} />
        <View style={styles.cardBadgeRow}>
          {ride.live ? <LiveBadge>FILLING FAST</LiveBadge> : null}
          <Chip tone="ink">{ride.type}</Chip>
        </View>
        {ride.distance && ride.distance !== '—' ? (
          <View style={styles.distancePill}>
            <Text style={styles.distanceText}>{ride.distance} km away</Text>
          </View>
        ) : null}
        <View style={styles.photoFooter}>
          <Text style={styles.photoFooterText}>
            {ride.km ? `${ride.km} KM` : ''}
            {ride.km && ride.elev ? ' / ' : ''}
            {ride.elev ? `${ride.elev} M UP` : ''}
          </Text>
          {ride.pace && ride.pace !== '—' ? <Text style={styles.photoPace}>{ride.pace}</Text> : null}
        </View>
      </View>

      <View style={styles.rideCardBody}>
        <View style={styles.rideHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rideTitle}>{ride.title}</Text>
            <View style={styles.inlineMeta}>
              <MaterialIcons name="place" size={14} color={colors.text2} />
              <Text style={styles.metaText}>{ride.location}</Text>
            </View>
          </View>
          <View style={styles.timeBlock}>
            <Text style={styles.timeNum}>{ride.time}</Text>
            <Text style={styles.timeLabel}>{ride.date}</Text>
          </View>
        </View>
        <View style={styles.rideFooter}>
          <View style={styles.inlineMeta}>
            <AvatarStack count={Math.min(ride.joined, 3)} size={22} />
            <Text style={styles.metaText}>
              <Text style={styles.metaStrong}>{ride.joined}</Text> / {ride.cap} riders
            </Text>
          </View>
          <View style={[styles.joinPill, isJoined && styles.joinPillDetails]}>
            <Text style={[styles.joinPillText, isJoined && styles.joinPillDetailsText]}>{isJoined ? 'DETAILS' : 'JOIN'}</Text>
            <MaterialIcons name={isJoined ? 'chevron-right' : 'arrow-forward'} size={13} color={isJoined ? colors.text2 : rt.color.neon} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export function MapPreview({ compact = false }: { compact?: boolean }) {
  const pins: { left: DimensionValue; top: DimensionValue; riders: number; hot?: boolean }[] = [
    { left: '32%', top: '30%', riders: 7, hot: true },
    { left: '62%', top: '38%', riders: 4 },
    { left: '48%', top: '62%', riders: 11 },
    { left: '76%', top: '72%', riders: 6 },
    { left: '22%', top: '66%', riders: 3 },
  ];

  return (
    <View style={[staticStyles.map, compact && { height: 110 }]}>
      <View style={staticStyles.mapGrid}>
        {Array.from({ length: 8 }).map((_, index) => (
          <View key={`h-${index}`} style={[staticStyles.mapLineH, { top: `${index * 14}%` as DimensionValue }]} />
        ))}
        {Array.from({ length: 7 }).map((_, index) => (
          <View key={`v-${index}`} style={[staticStyles.mapLineV, { left: `${index * 17}%` as DimensionValue }]} />
        ))}
      </View>
      <View style={staticStyles.radiusRing} />
      <View style={staticStyles.userPin} />
      {pins.map((pin, index) => (
        <View key={index} style={[staticStyles.mapPinWrap, { left: pin.left, top: pin.top }]}>
          {pin.hot ? <View style={staticStyles.mapPulse} /> : null}
          <View style={[staticStyles.mapPin, pin.hot && { backgroundColor: rt.color.orange }]}>
            <Text style={staticStyles.mapPinText}>{pin.riders}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function StatTile({ value, unit, label, dark = false }: { value: string; unit?: string; label: string; dark?: boolean }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={[styles.statTile, dark && { borderColor: 'rgba(255,255,255,0.14)' }]}>
      <Text style={[styles.statValue, dark && { color: rt.color.white }]}>
        {value}
        {unit ? <Text style={[styles.statUnit, dark && { color: 'rgba(255,255,255,0.6)' }]}>{unit}</Text> : null}
      </Text>
      <Text style={[styles.statLabel, dark && { color: 'rgba(255,255,255,0.6)' }]}>{label}</Text>
    </View>
  );
}

// Static (non-themable) styles — brand colors, photo artwork, map artwork, logo.
const staticStyles = StyleSheet.create({
  logoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  logoChevron: {
    borderLeftWidth: 3,
    borderTopWidth: 3,
    transform: [{ rotate: '-45deg' }],
  },
  logoText: {
    fontWeight: '900',
  },
  logoMark: {
    alignItems: 'center',
    backgroundColor: rt.color.ink,
    flexDirection: 'row',
    gap: 2,
    justifyContent: 'center',
  },
  markChevron: {
    borderLeftWidth: 3,
    borderTopWidth: 3,
    height: 11,
    transform: [{ rotate: '-45deg' }],
    width: 11,
  },
  markDot: {
    backgroundColor: rt.color.neon,
    borderRadius: 4,
    height: 5,
    marginLeft: 2,
    width: 5,
  },
  liveBadge: {
    alignItems: 'center',
    backgroundColor: rt.color.neon,
    borderRadius: 4,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  liveDot: {
    backgroundColor: rt.color.ink,
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  liveBadgeText: {
    color: rt.color.ink,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  photo: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  photoBandTop: {
    height: '45%',
    opacity: 0.9,
  },
  photoBandMid: {
    height: '38%',
    opacity: 0.9,
  },
  photoSun: {
    backgroundColor: 'rgba(255,210,116,0.28)',
    borderRadius: 100,
    height: 160,
    position: 'absolute',
    right: -50,
    top: -60,
    width: 160,
  },
  photoStripes: {
    flexDirection: 'row',
    gap: 9,
    height: '130%',
    opacity: 0.22,
    position: 'absolute',
    right: -30,
    top: -20,
    transform: [{ rotate: '28deg' }],
    width: 160,
  },
  photoStripe: {
    backgroundColor: rt.color.white,
    width: 4,
  },
  photoBike: {
    bottom: -11,
    left: 20,
    position: 'absolute',
  },
  photoLabel: {
    bottom: 10,
    color: 'rgba(255,255,255,0.58)',
    fontSize: 9,
    fontWeight: '700',
    left: 12,
    letterSpacing: 1,
    position: 'absolute',
  },
  avatarStack: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  map: {
    backgroundColor: '#DDDBD3',
    flex: 1,
    minHeight: 280,
    overflow: 'hidden',
    position: 'relative',
  },
  mapGrid: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.45,
  },
  mapLineH: {
    backgroundColor: 'rgba(11,11,12,0.08)',
    height: 1,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  mapLineV: {
    backgroundColor: 'rgba(11,11,12,0.08)',
    bottom: 0,
    position: 'absolute',
    top: 0,
    width: 1,
  },
  radiusRing: {
    backgroundColor: 'rgba(255,77,26,0.08)',
    borderColor: 'rgba(255,77,26,0.5)',
    borderRadius: 140,
    borderStyle: 'dashed',
    borderWidth: 2,
    height: 280,
    left: '50%',
    marginLeft: -140,
    marginTop: -140,
    position: 'absolute',
    top: '42%',
    width: 280,
  },
  userPin: {
    backgroundColor: rt.color.orange,
    borderColor: rt.color.white,
    borderRadius: 10,
    borderWidth: 3,
    height: 20,
    left: '50%',
    marginLeft: -10,
    marginTop: -10,
    position: 'absolute',
    top: '42%',
    width: 20,
  },
  mapPinWrap: {
    position: 'absolute',
  },
  mapPulse: {
    backgroundColor: 'rgba(199,255,62,0.55)',
    borderRadius: 22,
    height: 44,
    left: -10,
    position: 'absolute',
    top: -10,
    width: 44,
  },
  mapPin: {
    alignItems: 'center',
    backgroundColor: rt.color.ink,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 30,
    minWidth: 34,
    paddingHorizontal: 8,
  },
  mapPinText: {
    color: rt.color.white,
    fontSize: 14,
    fontWeight: '900',
  },
});

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    screenPadding: {
      paddingHorizontal: rt.spacing.screen,
      paddingTop: 60,
      paddingBottom: 28,
    },
    iconButton: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: rt.radius.pill,
      borderWidth: 1.5,
      height: 42,
      justifyContent: 'center',
      width: 42,
    },
    iconButtonLight: {
      backgroundColor: 'rgba(11,11,12,0.48)',
      borderColor: 'rgba(255,255,255,0.1)',
    },
    label: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    display: {
      color: colors.text,
      fontSize: 40,
      fontWeight: '900',
      letterSpacing: 0,
      lineHeight: 42,
    },
    displayMedium: {
      fontSize: 30,
      lineHeight: 33,
    },
    displayXl: {
      fontSize: 54,
      lineHeight: 54,
    },
    primaryButton: {
      alignItems: 'center',
      backgroundColor: rt.color.orange,
      borderRadius: rt.radius.pill,
      height: 52,
      justifyContent: 'center',
      shadowColor: rt.color.orange,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.24,
      shadowRadius: 18,
    },
    primaryButtonText: {
      color: rt.color.white,
      fontSize: 16,
      fontWeight: '800',
    },
    ghostButton: {
      alignItems: 'center',
      borderColor: colors.lineStrong,
      borderRadius: rt.radius.pill,
      borderWidth: 1.5,
      height: 48,
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    ghostButtonText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
    },
    fieldWrap: {
      gap: 5,
    },
    field: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: rt.radius.input,
      borderWidth: 1.5,
      height: 52,
      justifyContent: 'center',
    },
    fieldError: {
      borderColor: rt.color.danger,
    },
    fieldIcon: {
      left: 16,
      position: 'absolute',
      top: 16,
      zIndex: 1,
    },
    input: {
      color: colors.text,
      fontSize: 15,
      height: '100%',
      paddingHorizontal: 16,
    },
    errorText: {
      color: rt.color.danger,
      fontSize: 12,
    },
    chip: {
      alignItems: 'center',
      borderColor: colors.lineStrong,
      borderRadius: rt.radius.chip,
      borderWidth: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      paddingHorizontal: 8,
      paddingVertical: 5,
    },
    chipInk: {
      backgroundColor: rt.color.ink,
      borderColor: rt.color.ink,
    },
    chipOrange: {
      backgroundColor: rt.color.orangeSoft,
      borderColor: rt.color.orangeSoft,
    },
    chipNeon: {
      backgroundColor: rt.color.neon,
      borderColor: rt.color.neon,
    },
    chipText: {
      color: colors.text,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    avatar: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      color: rt.color.white,
      fontWeight: '900',
    },
    onlineDot: {
      backgroundColor: rt.color.neonDeep,
      borderColor: colors.surface,
      borderWidth: 2,
      bottom: 0,
      position: 'absolute',
      right: 0,
    },
    rideCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: rt.radius.card,
      borderWidth: 1,
      overflow: 'hidden',
    },
    cardBadgeRow: {
      flexDirection: 'row',
      gap: 6,
      left: 12,
      position: 'absolute',
      top: 12,
    },
    distancePill: {
      backgroundColor: 'rgba(11,11,12,0.7)',
      borderRadius: rt.radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 6,
      position: 'absolute',
      right: 12,
      top: 12,
    },
    distanceText: {
      color: rt.color.white,
      fontSize: 11,
      fontWeight: '700',
    },
    photoFooter: {
      alignItems: 'flex-end',
      bottom: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      left: 0,
      padding: 12,
      position: 'absolute',
      right: 0,
    },
    photoFooterText: {
      color: 'rgba(255,255,255,0.72)',
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.8,
    },
    photoPace: {
      color: rt.color.neon,
      fontSize: 12,
      fontWeight: '900',
      textTransform: 'uppercase',
    },
    rideCardBody: {
      padding: 14,
    },
    rideHeader: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      gap: 10,
      justifyContent: 'space-between',
    },
    rideTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '900',
      marginBottom: 4,
    },
    inlineMeta: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 6,
    },
    metaText: {
      color: colors.text2,
      fontSize: 12,
    },
    metaStrong: {
      color: colors.text,
      fontWeight: '800',
    },
    timeBlock: {
      alignItems: 'flex-end',
    },
    timeNum: {
      color: rt.color.orange,
      fontSize: 22,
      fontWeight: '900',
      lineHeight: 24,
    },
    timeLabel: {
      color: colors.text3,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    rideFooter: {
      alignItems: 'center',
      borderTopColor: colors.line,
      borderTopWidth: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 12,
      paddingTop: 12,
    },
    joinPill: {
      alignItems: 'center',
      backgroundColor: rt.color.ink,
      borderRadius: rt.radius.pill,
      flexDirection: 'row',
      gap: 4,
      paddingHorizontal: 15,
      paddingVertical: 8,
    },
    joinPillText: {
      color: rt.color.white,
      fontSize: 12,
      fontWeight: '900',
    },
    joinPillDetails: {
      backgroundColor: colors.surface2,
      borderColor: colors.line,
      borderWidth: 1,
    },
    joinPillDetailsText: {
      color: colors.text2,
    },
    joinArrow: {
      color: rt.color.neon,
      fontSize: 12,
      fontWeight: '900',
    },
    statTile: {
      alignItems: 'center',
      borderColor: colors.line,
      borderRightWidth: 1,
      flex: 1,
      paddingHorizontal: 6,
      paddingVertical: 14,
    },
    statValue: {
      color: colors.text,
      fontSize: 21,
      fontWeight: '900',
      lineHeight: 24,
    },
    statUnit: {
      color: colors.text3,
      fontSize: 10,
      fontWeight: '800',
      marginLeft: 2,
    },
    statLabel: {
      color: colors.text3,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.7,
      marginTop: 5,
      textTransform: 'uppercase',
    },
    pressed: {
      opacity: 0.78,
      transform: [{ scale: 0.99 }],
    },
  });
}
