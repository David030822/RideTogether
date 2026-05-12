import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Circle, Marker, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import { Chip, PhotoBlock, rt } from '@/components/ridetogether-ui';
import { getNearbyRides } from '@/src/api/rides';
import type { Ride } from '@/src/types/ride';
import { isRideFinished } from '@/src/utils/ride';

const DEFAULT_REGION: Region = {
  latitude: 52.52,
  longitude: 13.405,
  latitudeDelta: 0.5,
  longitudeDelta: 0.5,
};

const RADIUS_OPTIONS = [10, 25, 50, 100] as const;

export default function MapScreen() {
  const params = useLocalSearchParams<{ radiusKm?: string }>();
  const initialRadius = clampRadius(parseInt(params.radiusKm ?? '50', 10));
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(initialRadius);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);
  const mapRef = useRef<MapView>(null);

  useFocusEffect(
    useCallback(() => {
      loadRides(radiusKm);
    }, [radiusKm]),
  );

  async function loadRides(radius: number) {
    setLoading(true);
    try {
      let lat = DEFAULT_REGION.latitude;
      let lng = DEFAULT_REGION.longitude;

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        setUserLoc({ lat, lng });
        const delta = Math.max(0.2, (radius / 50) * 0.5);
        const newRegion = { latitude: lat, longitude: lng, latitudeDelta: delta, longitudeDelta: delta };
        setRegion(newRegion);
        mapRef.current?.animateToRegion(newRegion, 800);
      }

      const data = await getNearbyRides(lat, lng, radius);
      setRides(data);
    } catch {
      // silently show empty state
    } finally {
      setLoading(false);
    }
  }

  const filtered = rides.filter((r) => {
    if (isRideFinished(r)) return false;
    if (activeType && r.type !== activeType) return false;
    if (userLoc) {
      const [lng, lat] = r.location.coordinates;
      if (haversineKm(userLoc.lat, userLoc.lng, lat, lng) > radiusKm) return false;
    }
    return true;
  });

  const activeSelected = selectedRide && filtered.some((r) => r._id === selectedRide._id) ? selectedRide : null;

  function recenter() {
    mapRef.current?.animateToRegion(region, 600);
  }

  return (
    <View style={styles.screen}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={DEFAULT_REGION}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {userLoc && (
          <Circle
            center={{ latitude: userLoc.lat, longitude: userLoc.lng }}
            radius={radiusKm * 1000}
            strokeColor="rgba(255,107,53,0.85)"
            strokeWidth={2}
            fillColor="rgba(255,107,53,0.08)"
          />
        )}
        {filtered.map((ride) => {
          const [lng, lat] = ride.location.coordinates;
          return (
            <Marker
              key={ride._id}
              coordinate={{ latitude: lat, longitude: lng }}
              onPress={() => setSelectedRide(ride)}
            >
              <View style={[styles.pin, selectedRide?._id === ride._id && styles.pinSelected]}>
                <MaterialIcons name="directions-bike" size={14} color={rt.color.white} />
              </View>
            </Marker>
          );
        })}
      </MapView>

      <View style={styles.searchBar}>
        <Pressable onPress={() => router.back()} style={styles.circleButton}>
          <MaterialIcons name="chevron-left" size={22} color={rt.color.text} />
        </Pressable>
        <View style={styles.searchPill}>
          <MaterialIcons name="search" size={17} color={rt.color.text3} />
          <Text style={styles.searchText}>{radiusKm} km radius</Text>
          {loading && <ActivityIndicator size="small" color={rt.color.orange} />}
        </View>
      </View>

      <View style={styles.radiusPicker}>
        {RADIUS_OPTIONS.map((r) => (
          <Pressable key={r} onPress={() => setRadiusKm(r)} style={[styles.radiusChip, radiusKm === r && styles.radiusChipActive]}>
            <Text style={[styles.radiusChipText, radiusKm === r && styles.radiusChipTextActive]}>{r}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.floatChips}>
        {(['ROAD', 'GRAVEL', 'MTB', 'CASUAL'] as const).map((t) => (
          <Pressable key={t} onPress={() => setActiveType(activeType === t ? null : t)}>
            <Chip tone={activeType === t ? 'ink' : undefined}>{t}</Chip>
          </Pressable>
        ))}
      </View>

      <Pressable style={styles.recenter} onPress={recenter}>
        <MaterialIcons name="explore" size={22} color={rt.color.orange} />
      </Pressable>

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetTitle}>{filtered.length} rides</Text>
            <Text style={styles.sheetSub}>in this area</Text>
          </View>
          <Text onPress={() => router.push('/(tabs)/rides')} style={styles.sheetLink}>List view</Text>
        </View>
        <View style={styles.miniList}>
          {filtered.length === 0 ? (
            <Text style={styles.emptySheet}>No rides match these filters.</Text>
          ) : (activeSelected ? [activeSelected, ...filtered.filter((r) => r._id !== activeSelected._id)] : filtered)
            .slice(0, 3)
            .map((ride) => {
              const [, lat2] = ride.location.coordinates;
              const isSelected = activeSelected?._id === ride._id;
              return (
                <Pressable
                  key={ride._id}
                  onPress={() => router.push({ pathname: '/ride-detail', params: { id: ride._id } })}
                  style={[styles.miniRide, isSelected && styles.miniRideSelected]}
                >
                  <View style={styles.thumb}>
                    <PhotoBlock seed={ride._id.charCodeAt(0) % 6} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.miniChips}>
                      <Chip style={styles.tinyChip}>{ride.type}</Chip>
                      {new Date(ride.date).toDateString() === new Date().toDateString() && (
                        <Text style={styles.liveText}>TODAY</Text>
                      )}
                    </View>
                    <Text style={styles.miniTitle}>{ride.title}</Text>
                    <Text style={styles.miniMeta}>
                      {ride.distanceKm ? `${ride.distanceKm} km` : '—'} / {formatTime(ride.date)} / {ride.participants.length}{ride.maxRiders ? `/${ride.maxRiders}` : ''}
                    </Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={18} color={rt.color.text3} />
                </Pressable>
              );
            })}
        </View>
      </View>
    </View>
  );
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function clampRadius(r: number): number {
  if (!Number.isFinite(r)) return 50;
  if (r <= 10) return 10;
  if (r <= 25) return 25;
  if (r <= 50) return 50;
  return 100;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const styles = StyleSheet.create({
  screen: { backgroundColor: rt.color.bg, flex: 1 },
  map: { flex: 1 },
  pin: {
    alignItems: 'center',
    backgroundColor: rt.color.orange,
    borderColor: rt.color.white,
    borderRadius: 999,
    borderWidth: 2,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  pinSelected: { backgroundColor: rt.color.ink, transform: [{ scale: 1.25 }] },
  searchBar: { flexDirection: 'row', gap: 8, left: 16, position: 'absolute', right: 16, top: 56 },
  circleButton: { alignItems: 'center', backgroundColor: rt.color.surface, borderRadius: 999, height: 44, justifyContent: 'center', width: 44 },
  searchPill: { alignItems: 'center', backgroundColor: rt.color.surface, borderRadius: 999, flex: 1, flexDirection: 'row', gap: 10, height: 44, paddingHorizontal: 16 },
  searchText: { color: rt.color.text2, flex: 1, fontSize: 13 },
  floatChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, left: 16, position: 'absolute', right: 16, top: 160 },
  radiusPicker: {
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 999,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 4,
    left: 16,
    padding: 4,
    position: 'absolute',
    top: 112,
  },
  radiusChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  radiusChipActive: { backgroundColor: rt.color.ink },
  radiusChipText: { color: rt.color.text2, fontSize: 11, fontWeight: '900' },
  radiusChipTextActive: { color: rt.color.white },
  recenter: { alignItems: 'center', backgroundColor: rt.color.surface, borderRadius: 999, bottom: 240, height: 44, justifyContent: 'center', position: 'absolute', right: 16, width: 44 },
  sheet: { backgroundColor: rt.color.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, bottom: 0, left: 0, paddingBottom: 24, paddingHorizontal: 18, paddingTop: 10, position: 'absolute', right: 0 },
  handle: { alignSelf: 'center', backgroundColor: rt.color.lineStrong, borderRadius: 999, height: 5, marginBottom: 14, width: 40 },
  sheetHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { color: rt.color.text, fontSize: 24, fontWeight: '900' },
  sheetSub: { color: rt.color.text2, fontSize: 13 },
  sheetLink: { color: rt.color.orange, fontSize: 12, fontWeight: '900' },
  miniList: { gap: 10 },
  miniRide: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  miniRideSelected: { backgroundColor: rt.color.orangeWash, borderRadius: 12, padding: 8, marginHorizontal: -8 },
  thumb: { borderRadius: 12, height: 56, overflow: 'hidden', width: 56 },
  miniChips: { alignItems: 'center', flexDirection: 'row', gap: 6, marginBottom: 3 },
  tinyChip: { paddingHorizontal: 6, paddingVertical: 3 },
  liveText: { color: rt.color.neonDeep, fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  miniTitle: { color: rt.color.text, fontSize: 14, fontWeight: '900' },
  miniMeta: { color: rt.color.text2, fontSize: 11, marginTop: 2 },
  emptySheet: { color: rt.color.text2, fontSize: 13, paddingVertical: 12, textAlign: 'center' },
});
