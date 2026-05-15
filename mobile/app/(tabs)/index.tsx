import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar, Chip, Display, Field, Label, LiveBadge, RideCard, rt } from '@/components/ridetogether-ui';
import { getNearbyRides } from '@/src/api/rides';
import { useSession } from '@/src/context/AuthContext';
import type { Ride, RideUser } from '@/src/types/ride';

export default function DiscoveryScreen() {
  const { token } = useSession();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [cityName, setCityName] = useState('Nearby');
  const [search, setSearch] = useState('');
  const [activeType, setActiveType] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState(50);

  useFocusEffect(
    useCallback(() => {
      loadRides(radiusKm);
    }, [radiusKm]),
  );

  async function loadRides(radius: number) {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      let lat = 52.52;
      let lng = 13.405;

      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        const rev = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (rev[0]?.city) setCityName(rev[0].city);
      }

      const data = await getNearbyRides(lat, lng, radius);
      setRides(data);
    } catch {
      // silently show empty state
    } finally {
      setLoading(false);
    }
  }

  const today = new Date();
  const dateLabel = today.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();

  const myUserId = token ? parseUserId(token) : null;
  const cutoff = new Date(today.getTime() + 30 * 60 * 1000);

  const filtered = rides.filter((r) => {
    if (new Date(r.date) < cutoff) return false;
    if (activeType && r.type !== activeType) return false;
    if (search && !r.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const otherRides = (myUserId
    ? filtered.filter((r) => {
        const cid = typeof r.creatorId === 'object' ? (r.creatorId as RideUser)._id : r.creatorId;
        return cid !== myUserId;
      })
    : filtered
  ).slice().sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const closest = otherRides[0];
  const bucket = closest ? rideBucket(new Date(closest.date), today) : null;
  const bucketCount = bucket ? otherRides.filter((r) => rideBucket(new Date(r.date), today) === bucket).length : 0;
  const todayCount = otherRides.filter((r) => rideBucket(new Date(r.date), today) === 'today').length;

  const displayRides = otherRides.slice(0, 10);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.dateText}>{dateLabel}</Text>
          <View style={styles.locationRow}>
            <Text style={styles.location}>{cityName}</Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color={rt.color.text} />
          </View>
        </View>
        <View style={styles.actionRow}>
          <Pressable style={styles.bellButton}>
            <MaterialIcons name="notifications-none" size={20} color={rt.color.text} />
          </Pressable>
          <Avatar size={40} seed={1} initials="ME" />
        </View>
      </View>

      <View style={styles.radiusRow}>
        <Text style={styles.radiusLabel}>Radius</Text>
        <View style={styles.radiusChips}>
          {[10, 25, 50, 100].map((r) => (
            <Pressable key={r} onPress={() => setRadiusKm(r)} style={[styles.radiusChip, radiusKm === r && styles.radiusChipActive]}>
              <Text style={[styles.radiusChipText, radiusKm === r && styles.radiusChipTextActive]}>{r} km</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroStripes}>
          {Array.from({ length: 9 }).map((_, i) => <View key={i} style={styles.heroStripe} />)}
        </View>
        {loading ? (
          <ActivityIndicator color={rt.color.neon} style={{ marginTop: 20 }} />
        ) : (
          <>
            {todayCount > 0 && <LiveBadge>{todayCount} LIVE</LiveBadge>}
            <View style={styles.heroTitle}>
              <Display light>{bucketCount || otherRides.length} ride{(bucketCount || otherRides.length) === 1 ? '' : 's'}</Display>
              <Display light style={styles.heroMuted}>near you</Display>
              <Display style={styles.heroOrange}>{bucketLabel(bucket)}.</Display>
            </View>
            {closest && (
              <View style={styles.heroFooter}>
                <Text style={styles.heroCopy}>
                  Closest starts{' '}
                  <Text style={styles.neonText}>
                    {formatRelativeDate(closest.date)}
                  </Text>
                </Text>
                <Pressable
                  style={styles.heroButton}
                  onPress={() => router.push({ pathname: '/(tabs)/map', params: { radiusKm: String(radiusKm) } })}
                >
                  <Text style={styles.heroButtonText}>See all</Text>
                </Pressable>
              </View>
            )}
          </>
        )}
      </View>

      <View style={styles.searchRow}>
        <View style={{ flex: 1 }}>
          <Field icon="search" placeholder="Search rides, riders, places" value={search} onChangeText={setSearch} />
        </View>
        {activeType && (
          <Pressable style={styles.filterButton} onPress={() => setActiveType(null)}>
            <MaterialIcons name="tune" size={20} color={rt.color.orange} />
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>1</Text>
            </View>
          </Pressable>
        )}
        {!activeType && (
          <Pressable style={styles.filterButton}>
            <MaterialIcons name="tune" size={20} color={rt.color.text} />
          </Pressable>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {(['ROAD', 'GRAVEL', 'MTB', 'CASUAL'] as const).map((t) => (
          <Pressable key={t} onPress={() => setActiveType(activeType === t ? null : t)}>
            <Chip tone={activeType === t ? 'ink' : 'line'}>{t}</Chip>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Label color={rt.color.text}>Up next</Label>
        <Text style={styles.sectionLink}>All</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={rt.color.orange} style={{ marginTop: 24 }} />
      ) : displayRides.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="directions-bike" size={40} color={rt.color.text3} />
          <Text style={styles.emptyText}>No rides nearby yet.</Text>
          <Text style={styles.emptyHint}>Be the first — tap + to create one.</Text>
        </View>
      ) : (
        <View style={styles.cards}>
          {displayRides.map((ride, index) => (
            <RideCard
              key={ride._id}
              ride={rideToCardProps(ride)}
              large={index === 0}
              isJoined={myUserId
                ? ride.participants.some((p) => {
                    const pid = typeof p === 'object' ? (p as RideUser)._id : p;
                    return pid === myUserId;
                  })
                : false}
              onPress={() => router.push({ pathname: '/ride-detail', params: { id: ride._id } })}
            />
          ))}
        </View>
      )}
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

function rideToCardProps(ride: Ride) {
  const paceStr = ride.paceMinKph && ride.paceMaxKph
    ? `${ride.paceMinKph}–${ride.paceMaxKph} km/h`
    : '—';
  const d = new Date(ride.date);
  return {
    seed: Math.abs(ride._id.charCodeAt(0) % 6),
    title: ride.title,
    location: ride.locationName ?? '—',
    distance: '—',
    km: ride.distanceKm ?? 0,
    elev: 0,
    pace: paceStr,
    time: formatTime(ride.date),
    date: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    joined: ride.participants.length + 1,
    cap: ride.maxRiders ?? 99,
    type: ride.type,
    live: isToday(ride.date),
  };
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function isToday(iso: string) {
  return new Date(iso).toDateString() === new Date().toDateString();
}

function formatRelativeDate(iso?: string) {
  if (!iso) return 'soon';
  const d = new Date(iso);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  if (diffMs < 0) return 'soon';
  const diffH = Math.round(diffMs / 3600000);
  if (diffH < 1) return 'in <1h';
  if (diffH < 24) return `in ${diffH}h`;
  const diffD = Math.round(diffH / 24);
  if (diffD <= 7) return `in ${diffD}d`;
  return 'in over a week';
}

type Bucket = 'today' | 'tomorrow' | 'thisWeek' | 'overWeek';

function rideBucket(rideDate: Date, now: Date): Bucket {
  const sameDay = rideDate.toDateString() === now.toDateString();
  if (sameDay) return 'today';
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (rideDate.toDateString() === tomorrow.toDateString()) return 'tomorrow';
  const diffDays = (rideDate.getTime() - now.getTime()) / 86400000;
  if (diffDays <= 7) return 'thisWeek';
  return 'overWeek';
}

function bucketLabel(bucket: Bucket | null): string {
  switch (bucket) {
    case 'today': return 'today';
    case 'tomorrow': return 'tomorrow';
    case 'thisWeek': return 'this week';
    case 'overWeek': return 'in over a week';
    default: return 'soon';
  }
}

const styles = StyleSheet.create({
  screen: { backgroundColor: rt.color.bg, flex: 1 },
  content: { paddingBottom: 24, paddingHorizontal: 18, paddingTop: 56 },
  topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
  dateText: { color: rt.color.text3, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  locationRow: { alignItems: 'center', flexDirection: 'row', marginTop: 2 },
  location: { color: rt.color.text, fontSize: 24, fontWeight: '900' },
  actionRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  bellButton: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 999,
    borderWidth: 1.5,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  hero: {
    backgroundColor: rt.color.ink,
    borderRadius: 24,
    marginBottom: 18,
    minHeight: 140,
    overflow: 'hidden',
    padding: 20,
    position: 'relative',
  },
  heroStripes: {
    flexDirection: 'row',
    gap: 9,
    height: 150,
    opacity: 0.18,
    position: 'absolute',
    right: -30,
    top: -18,
    transform: [{ rotate: '24deg' }],
    width: 140,
  },
  heroStripe: { backgroundColor: rt.color.orange, width: 5 },
  heroTitle: { marginTop: 12 },
  heroMuted: { color: 'rgba(255,255,255,0.66)' },
  heroOrange: { color: rt.color.orange },
  heroFooter: { alignItems: 'flex-end', flexDirection: 'row', gap: 12, justifyContent: 'space-between', marginTop: 14 },
  heroCopy: { color: 'rgba(255,255,255,0.66)', flex: 1, fontSize: 13, lineHeight: 19 },
  neonText: { color: rt.color.neon, fontWeight: '900' },
  heroButton: { backgroundColor: rt.color.orange, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 11 },
  heroButtonText: { color: rt.color.white, fontSize: 13, fontWeight: '900' },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filterButton: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 12,
    borderWidth: 1.5,
    height: 52,
    justifyContent: 'center',
    position: 'relative',
    width: 52,
  },
  filterBadge: {
    alignItems: 'center',
    backgroundColor: rt.color.orange,
    borderColor: rt.color.bg,
    borderRadius: 9,
    borderWidth: 2,
    height: 18,
    justifyContent: 'center',
    position: 'absolute',
    right: -5,
    top: -5,
    width: 18,
  },
  filterBadgeText: { color: rt.color.white, fontSize: 9, fontWeight: '900' },
  chips: { gap: 8, paddingBottom: 16 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 2 },
  sectionLink: { color: rt.color.orange, fontSize: 12, fontWeight: '900' },
  cards: { gap: 14 },
  emptyState: { alignItems: 'center', gap: 8, paddingTop: 48 },
  emptyText: { color: rt.color.text2, fontSize: 16, fontWeight: '900' },
  emptyHint: { color: rt.color.text3, fontSize: 13 },
  radiusRow: { alignItems: 'center', flexDirection: 'row', gap: 10, marginBottom: 10 },
  radiusLabel: { color: rt.color.text3, fontSize: 11, fontWeight: '900', letterSpacing: 0.7 },
  radiusChips: { flex: 1, flexDirection: 'row', gap: 6 },
  radiusChip: {
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 999,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  radiusChipActive: { backgroundColor: rt.color.ink, borderColor: rt.color.ink },
  radiusChipText: { color: rt.color.text2, fontSize: 11, fontWeight: '900' },
  radiusChipTextActive: { color: rt.color.white },
});
