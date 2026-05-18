import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip, Display, Label, PhotoBlock, rt } from '@/components/ridetogether-ui';
import { getMyRides } from '@/src/api/rides';
import { useSession } from '@/src/context/AuthContext';
import { RtColors, useTheme } from '@/src/context/ThemeContext';
import type { MyRidesResponse, Ride, RideUser } from '@/src/types/ride';

type Tab = 'upcoming' | 'hosting' | 'past';

export default function MyRidesScreen() {
  const { token } = useSession();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const myUserId = token ? parseUserId(token) : null;
  const [data, setData] = useState<MyRidesResponse>({ created: [], joined: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('upcoming');

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      getMyRides().then(setData).catch(() => {}).finally(() => setLoading(false));
    }, []),
  );

  const now = new Date();

  const upcoming = data.joined.filter((r) => new Date(r.date) >= now);
  const hosting = data.created.filter((r) => new Date(r.date) >= now);
  const past = [
    ...data.joined.filter((r) => new Date(r.date) < now),
    ...data.created.filter((r) => new Date(r.date) < now),
  ].sort((a, b) => {
    const aUnmarked = !a.completed && !a.missed ? 1 : 0;
    const bUnmarked = !b.completed && !b.missed ? 1 : 0;
    if (aUnmarked !== bUnmarked) return bUnmarked - aUnmarked;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  const completedRides = [...data.created, ...data.joined].filter((r) => r.completed);
  const totalRides = completedRides.length;
  const totalKm = completedRides.reduce((sum, r) => sum + (r.actualDistanceKm ?? r.distanceKm ?? 0), 0);
  const buddies = countBuddies(completedRides, myUserId);

  const tabRides: Ride[] = tab === 'upcoming' ? upcoming : tab === 'hosting' ? hosting : past;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Label>Your schedule</Label>
          <Display size="medium">My rides.</Display>
        </View>
        <View style={styles.circleButton}>
          <MaterialIcons name="notifications-none" size={20} color={colors.text} />
        </View>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statsStripes}>
          {Array.from({ length: 8 }).map((_, i) => <View key={i} style={styles.statsStripe} />)}
        </View>
        <View>
          <Label color={rt.color.neon}>{new Date().getFullYear()} season</Label>
          <View style={styles.statsRow}>
            <SeasonStat value={String(totalRides)} label="RIDES" styles={styles} />
            <SeasonStat value={String(Math.round(totalKm))} unit="km" label="DISTANCE" styles={styles} />
            <SeasonStat value={String(buddies)} label="BUDDIES" styles={styles} />
          </View>
        </View>
        <View style={styles.trophy}>
          <MaterialIcons name="emoji-events" size={28} color={rt.color.white} />
        </View>
      </View>

      <View style={styles.tabs}>
        <Pressable onPress={() => setTab('upcoming')}>
          <Text style={[styles.tab, tab === 'upcoming' && styles.tabActive]}>
            Upcoming {upcoming.length > 0 ? <Text style={styles.tabBadge}>{upcoming.length}</Text> : null}
          </Text>
        </Pressable>
        <Pressable onPress={() => setTab('hosting')}>
          <Text style={[styles.tab, tab === 'hosting' && styles.tabActive]}>
            Hosting {hosting.length > 0 ? <Text style={styles.tabBadge}>{hosting.length}</Text> : null}
          </Text>
        </Pressable>
        <Pressable onPress={() => setTab('past')}>
          <Text style={[styles.tab, tab === 'past' && styles.tabActive]}>
            Past {past.length > 0 ? <Text style={styles.tabBadgeGray}>{past.length}</Text> : null}
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={rt.color.orange} style={{ marginTop: 32 }} />
      ) : tabRides.length === 0 ? (
        <View style={styles.empty}>
          <MaterialIcons name="directions-bike" size={36} color={colors.text3} />
          <Text style={styles.emptyText}>
            {tab === 'upcoming' ? 'No upcoming rides.' : tab === 'hosting' ? 'Not hosting any rides.' : 'No past rides.'}
          </Text>
        </View>
      ) : (
        <View style={styles.timeline}>
          {tabRides.map((ride, index) => {
            const d = new Date(ride.date);
            const isHosting = data.created.some((c) => c._id === ride._id);
            return (
              <View key={ride._id} style={styles.timelineRow}>
                <View style={[styles.dateBox, index === 0 && styles.dateBoxActive]}>
                  <Text style={[styles.dateNum, index === 0 && styles.dateActiveText]}>{d.getDate()}</Text>
                  <Text style={[styles.dateDay, index === 0 && styles.dateActiveSub]}>
                    {d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}
                  </Text>
                </View>
                <Pressable onPress={() => router.push({ pathname: '/ride-detail', params: { id: ride._id } })} style={styles.timelineCard}>
                  <View style={styles.thumb}>
                    <PhotoBlock seed={ride._id.charCodeAt(0) % 6} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.badges}>
                      <Chip tone={isHosting ? 'orange' : 'line'} style={styles.tinyChip}>
                        {isHosting ? 'HOSTING' : 'JOINED'}
                      </Chip>
                      <Chip style={styles.tinyChip}>{ride.type}</Chip>
                      {tab === 'past' && ride.completed && (
                        <Chip tone="neon" style={styles.tinyChip}>COMPLETED</Chip>
                      )}
                      {tab === 'past' && ride.missed && (
                        <Chip tone="ink" style={styles.tinyChip}>MISSED</Chip>
                      )}
                      {tab === 'past' && !ride.completed && !ride.missed && (
                        <Chip tone="ink" style={styles.tinyChip}>UNMARKED</Chip>
                      )}
                    </View>
                    <Text style={styles.rideTitle}>{ride.title}</Text>
                    <Text style={styles.rideMeta}>{rideMetaLine(ride, tab)}</Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={20} color={colors.text3} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

function SeasonStat({
  value,
  unit,
  label,
  styles,
}: {
  value: string;
  unit?: string;
  label: string;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View>
      <Text style={styles.seasonValue}>
        {value}
        {unit ? <Text style={styles.seasonUnit}>{unit}</Text> : null}
      </Text>
      <Text style={styles.seasonLabel}>{label}</Text>
    </View>
  );
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function minsToHHMM(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function rideMetaLine(ride: Ride, tab: Tab): string {
  if (tab === 'past' && ride.completed) {
    const km = ride.actualDistanceKm ?? ride.distanceKm;
    const dur = ride.actualDurationMin;
    const parts = [
      km ? `${km} km` : null,
      dur ? minsToHHMM(dur) : null,
      ride.avgSpeedKph ? `${ride.avgSpeedKph} km/h` : null,
    ].filter(Boolean);
    return parts.length ? parts.join(' / ') : 'Completed';
  }
  const totalRiders = ride.participants.length + 1;
  return `${formatTime(ride.date)} / ${ride.distanceKm ? `${ride.distanceKm} km` : '—'} / ${totalRiders}${ride.maxRiders ? `/${ride.maxRiders}` : ''}`;
}

function countBuddies(rides: Ride[], myUserId: string | null): number {
  const set = new Set<string>();
  for (const r of rides) {
    const creatorId = typeof r.creatorId === 'object' ? (r.creatorId as RideUser)._id : r.creatorId;
    if (creatorId && creatorId !== myUserId) set.add(creatorId);
    for (const p of r.participants) {
      const pid = typeof p === 'object' ? (p as RideUser)._id : p;
      if (pid && pid !== myUserId) set.add(pid);
    }
  }
  return set.size;
}

function parseUserId(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.sub as string;
  } catch {
    return null;
  }
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
    content: { paddingBottom: 28, paddingHorizontal: 18, paddingTop: 56 },
    header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
    circleButton: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 999,
      borderWidth: 1.5,
      height: 42,
      justifyContent: 'center',
      width: 42,
    },
    statsCard: {
      alignItems: 'center',
      backgroundColor: colors.featureBg,
      borderRadius: 16,
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 16,
      overflow: 'hidden',
      padding: 16,
      position: 'relative',
    },
    statsStripes: { flexDirection: 'row', gap: 8, height: 140, opacity: 0.08, position: 'absolute', right: -20, top: -20, transform: [{ rotate: '24deg' }], width: 110 },
    statsStripe: { backgroundColor: rt.color.white, width: 5 },
    statsRow: { flexDirection: 'row', gap: 22, marginTop: 8 },
    seasonValue: { color: rt.color.white, fontSize: 24, fontWeight: '900', lineHeight: 27 },
    seasonUnit: { color: 'rgba(255,255,255,0.62)', fontSize: 12 },
    seasonLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginTop: 3 },
    trophy: { alignItems: 'center', backgroundColor: rt.color.orange, borderRadius: 14, height: 56, justifyContent: 'center', width: 56 },
    tabs: { borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row', gap: 22, marginBottom: 16 },
    tab: { color: colors.text3, fontSize: 14, fontWeight: '900', paddingBottom: 10 },
    tabActive: { borderBottomColor: rt.color.orange, borderBottomWidth: 3, color: colors.text },
    tabBadge: { color: rt.color.orange, fontSize: 12 },
    tabBadgeGray: { color: colors.text3, fontSize: 12 },
    timeline: { gap: 18 },
    timelineRow: { alignItems: 'stretch', flexDirection: 'row', gap: 14 },
    dateBox: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 10, borderWidth: 1.5, height: 52, justifyContent: 'center', width: 52 },
    dateBoxActive: { backgroundColor: rt.color.orange, borderColor: rt.color.orange },
    dateNum: { color: colors.text, fontSize: 18, fontWeight: '900', lineHeight: 20 },
    dateDay: { color: colors.text3, fontSize: 9, fontWeight: '900', letterSpacing: 0.7 },
    dateActiveText: { color: rt.color.white },
    dateActiveSub: { color: 'rgba(255,255,255,0.76)' },
    timelineCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, flex: 1, flexDirection: 'row', gap: 12, padding: 14 },
    thumb: { borderRadius: 10, height: 48, overflow: 'hidden', width: 48 },
    badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
    tinyChip: { paddingHorizontal: 6, paddingVertical: 3 },
    rideTitle: { color: colors.text, fontSize: 14, fontWeight: '900' },
    rideMeta: { color: colors.text2, fontSize: 11, marginTop: 2 },
    empty: { alignItems: 'center', gap: 10, paddingTop: 48 },
    emptyText: { color: colors.text2, fontSize: 15 },
  });
}
