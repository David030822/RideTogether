import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar, Chip, Label, Logo, StatTile, rt } from '@/components/ridetogether-ui';
import { Bike, listBikes } from '@/src/api/bikes';
import { getMyRides } from '@/src/api/rides';
import { getMe, UserProfile } from '@/src/api/users';
import { useSession } from '@/src/context/AuthContext';

export default function ProfileScreen() {
  const { token, signOut } = useSession();
  const [stats, setStats] = useState({ totalKm: 0, rideCount: 0, buddies: 0 });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [bikes, setBikes] = useState<Bike[]>([]);

  const myUserId = token ? parseUserId(token) : null;

  useFocusEffect(
    useCallback(() => {
      getMe().then(setProfile).catch(() => {});
      listBikes().then(setBikes).catch(() => setBikes([]));
      getMyRides()
        .then(({ created, joined }) => {
          const all = [...created, ...joined];
          const completed = all.filter((r) => r.completed);
          const totalKm = completed.reduce((sum, r) => sum + (r.actualDistanceKm ?? r.distanceKm ?? 0), 0);
          const set = new Set<string>();
          for (const r of completed) {
            const creatorId = typeof r.creatorId === 'object' ? r.creatorId._id : r.creatorId;
            if (creatorId && creatorId !== myUserId) set.add(creatorId);
            for (const p of r.participants) {
              const pid = typeof p === 'object' ? p._id : p;
              if (pid && pid !== myUserId) set.add(pid);
            }
          }
          setStats({ totalKm: Math.round(totalKm), rideCount: completed.length, buddies: set.size });
        })
        .catch(() => {});
    }, [myUserId]),
  );

  const email = profile?.email ?? '';
  const name = profile?.name ?? '';
  const displayHandle = profile?.username ? `@${profile.username}` : name || email.split('@')[0] || '';

  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'RT';

  return (
    <ScrollView style={styles.screen} showsVerticalScrollIndicator={false}>
      <View style={styles.headerStrip}>
        <View style={styles.headerStripes}>
          {Array.from({ length: 10 }).map((_, index) => (
            <View key={index} style={styles.headerStripe} />
          ))}
        </View>
        <View style={styles.headerContent}>
          <Label color="rgba(255,255,255,0.56)">Profile</Label>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.identityRow}>
          <Pressable
            onPress={() => router.push('/profile-detail')}
            style={styles.avatarPressable}
            hitSlop={6}
          >
            <Avatar size={88} initials={initials} seed={0} online />
          </Pressable>
          <View style={styles.identityText}>
            <View style={styles.chips}>
              <Chip tone="neon">Online</Chip>
            </View>
            <Text style={styles.name} numberOfLines={1}>{displayHandle}</Text>
            {email ? <Text style={styles.email} numberOfLines={1}>{email}</Text> : null}
          </View>
        </View>

        <View style={styles.stats}>
          <StatTile value={String(stats.totalKm)} unit="km" label="This season" />
          <StatTile value={String(stats.rideCount)} label="Total rides" />
          <StatTile value={String(stats.buddies)} label="Ride buddies" />
        </View>

        <Label style={styles.sectionLabel}>My bikes</Label>
        <Pressable
          onPress={() => router.push('/bikes')}
          style={({ pressed }) => [styles.bikeCard, pressed && { opacity: 0.85 }]}
        >
          {bikes[0]?.image ? (
            <Image source={{ uri: bikes[0].image }} style={styles.bikeThumb} contentFit="cover" />
          ) : (
            <View style={styles.bikeIcon}>
              <MaterialIcons name="pedal-bike" size={24} color={rt.color.orangeDeep} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            {bikes.length === 0 ? (
              <>
                <Text style={styles.cardTitle}>No bikes yet</Text>
                <Text style={styles.cardSub}>Tap to add your first bike</Text>
              </>
            ) : (
              <>
                <Text style={styles.cardTitle} numberOfLines={1}>{bikes[0].name}</Text>
                <Text style={styles.cardSub} numberOfLines={1}>
                  {bikes[0].brand} {bikes[0].model}
                  {bikes.length > 1 ? ` · +${bikes.length - 1} more` : ''}
                </Text>
              </>
            )}
          </View>
          <MaterialIcons name="chevron-right" size={20} color={rt.color.text3} />
        </Pressable>

        <Label style={styles.sectionLabel}>Settings</Label>
        <View style={styles.settingsList}>
          <SettingsRow icon="notifications-none" title="Notifications" sub="Ride reminders, messages" toggle />
          <SettingsRow icon="lock-outline" title="Privacy and visibility" sub="Public profile" />
          <SettingsRow icon="favorite-border" title="Saved rides" sub="8 rides" />
          <SettingsRow icon="emoji-events" title="Achievements" sub="3 unlocked" badge="3 NEW" />
          <SettingsRow icon="logout" title="Log out" danger onPress={signOut} />
        </View>

        <View style={styles.footerMark}>
          <Logo size={14} />
          <Text style={styles.version}>v1.0.0 / built in Berlin</Text>
        </View>
      </View>
    </ScrollView>
  );
}

function parseUserId(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.sub as string;
  } catch {
    return null;
  }
}

function SettingsRow({
  icon,
  title,
  sub,
  toggle = false,
  badge,
  danger = false,
  onPress,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  sub?: string;
  toggle?: boolean;
  badge?: string;
  danger?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.settingsRow, pressed && { opacity: 0.75 }]}>
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <MaterialIcons name={icon} size={17} color={danger ? rt.color.danger : rt.color.text2} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, danger && { color: rt.color.danger }]}>{title}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {toggle ? (
        <View style={styles.toggle}>
          <View style={styles.toggleKnob} />
        </View>
      ) : badge ? (
        <Chip tone="neon">{badge}</Chip>
      ) : !danger ? (
        <MaterialIcons name="chevron-right" size={18} color={rt.color.text3} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: rt.color.bg,
    flex: 1,
  },
  headerStrip: {
    backgroundColor: rt.color.ink,
    height: 130,
    overflow: 'hidden',
    position: 'relative',
  },
  headerStripes: {
    flexDirection: 'row',
    gap: 9,
    height: 180,
    opacity: 0.16,
    position: 'absolute',
    right: -20,
    top: -26,
    transform: [{ rotate: '24deg' }],
    width: 160,
  },
  headerStripe: {
    backgroundColor: rt.color.orange,
    width: 5,
  },
  headerContent: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: 18,
    position: 'absolute',
    right: 18,
    top: 56,
  },
  content: {
    paddingBottom: 28,
    paddingHorizontal: 18,
  },
  identityRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 14,
    marginTop: -46,
  },
  avatarPressable: {
    alignSelf: 'flex-end',
  },
  identityText: {
    flex: 1,
    paddingBottom: 6,
    paddingTop: 32,
  },
  chips: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 5,
  },
  name: {
    color: rt.color.text,
    fontSize: 24,
    fontWeight: '900',
  },
  email: {
    color: rt.color.text2,
    fontSize: 12,
    marginTop: 2,
  },
  stats: {
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 18,
    overflow: 'hidden',
  },
  sectionLabel: {
    marginBottom: 8,
    marginTop: 22,
  },
  bikeCard: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 12,
  },
  bikeIcon: {
    alignItems: 'center',
    backgroundColor: rt.color.orangeSoft,
    borderRadius: 10,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  bikeThumb: {
    backgroundColor: rt.color.surface2,
    borderRadius: 10,
    height: 44,
    width: 56,
  },
  cardTitle: {
    color: rt.color.text,
    fontSize: 14,
    fontWeight: '900',
  },
  cardSub: {
    color: rt.color.text2,
    fontSize: 12,
    marginTop: 2,
  },
  settingsList: {
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingsRow: {
    alignItems: 'center',
    borderBottomColor: rt.color.line,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowIcon: {
    alignItems: 'center',
    backgroundColor: rt.color.surface2,
    borderRadius: 8,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  rowIconDanger: {
    backgroundColor: 'rgba(229,72,77,0.1)',
  },
  rowTitle: {
    color: rt.color.text,
    fontSize: 14,
    fontWeight: '800',
  },
  rowSub: {
    color: rt.color.text3,
    fontSize: 11,
    marginTop: 2,
  },
  toggle: {
    backgroundColor: rt.color.orange,
    borderRadius: 999,
    height: 22,
    position: 'relative',
    width: 36,
  },
  toggleKnob: {
    backgroundColor: rt.color.white,
    borderRadius: 9,
    height: 18,
    position: 'absolute',
    right: 2,
    top: 2,
    width: 18,
  },
  footerMark: {
    alignItems: 'center',
    gap: 8,
    marginTop: 22,
  },
  version: {
    color: rt.color.text3,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
