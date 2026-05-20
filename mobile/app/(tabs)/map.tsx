import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import MapView, { Circle, Marker, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import { DateFilterChips } from '@/components/DateFilterChips';
import { Chip, PhotoBlock, rt } from '@/components/ridetogether-ui';
import { autocompletePlaces, getPlaceLocation, PlaceSuggestion } from '@/src/api/places';
import { getNearbyRides } from '@/src/api/rides';
import { useSession } from '@/src/context/AuthContext';
import { RtColors, useTheme } from '@/src/context/ThemeContext';
import type { Ride, RideUser } from '@/src/types/ride';
import {
  dateFilterRange,
  defaultCustomDate,
  parseCustomDate,
  parseDateFilter,
  rideMatchesDateFilter,
} from '@/src/utils/dateFilters';
import type { DateFilterValue } from '@/src/utils/dateFilters';
import { isRideFinished } from '@/src/utils/ride';

const { height: SCREEN_H } = Dimensions.get('window');
const SNAP_COLLAPSED = 64;
const SNAP_DEFAULT = 210;
const SNAP_EXPANDED = Math.min(Math.round(SCREEN_H * 0.62), SCREEN_H - 250);
const EXPANDED_PAGE_SIZE = 6;
const MAX_WORLDWIDE_MARKERS = 80;

type SnapState = 'collapsed' | 'default' | 'expanded';

const DEFAULT_REGION: Region = {
  latitude: 52.52,
  longitude: 13.405,
  latitudeDelta: 0.5,
  longitudeDelta: 0.5,
};

const RADIUS_OPTIONS = [10, 25, 50, 100, 'off'] as const;

type RadiusValue = number | 'off';

export default function MapScreen() {
  const params = useLocalSearchParams<{ radiusKm?: string; dateFilter?: string; customDate?: string }>();
  const initialRadius = parseRadius(params.radiusKm);
  const initialDateFilter = parseDateFilter(params.dateFilter);
  const initialCustomDate = parseCustomDate(params.customDate) ?? defaultCustomDate();
  const { token } = useSession();
  const { colors, dark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, dark), [colors, dark]);
  const myUserId = token ? parseUserId(token) : null;
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);
  const [radiusKm, setRadiusKm] = useState<RadiusValue>(initialRadius);
  const [dateFilter, setDateFilter] = useState<DateFilterValue>(initialDateFilter);
  const [customDate, setCustomDate] = useState<string>(initialCustomDate);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [searchedPlace, setSearchedPlace] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [snap, setSnap] = useState<SnapState>('default');
  const [page, setPage] = useState(0);
  const mapRef = useRef<MapView>(null);
  const searchInputRef = useRef<TextInput>(null);
  const loadSeqRef = useRef(0);
  const sheetHeight = useSharedValue(SNAP_DEFAULT);
  const startHeight = useSharedValue(SNAP_DEFAULT);

  const loadRides = useCallback(async (radius: RadiusValue, requestId: number) => {
    try {
      let lat: number;
      let lng: number;
      let animateMap = false;

      if (searchedPlace) {
        lat = searchedPlace.lat;
        lng = searchedPlace.lng;
        animateMap = true;
      } else {
        lat = DEFAULT_REGION.latitude;
        lng = DEFAULT_REGION.longitude;
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({});
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
          if (requestId === loadSeqRef.current) setUserLoc({ lat, lng });
          animateMap = true;
        }
      }

      if (requestId === loadSeqRef.current && animateMap) {
        const delta = radius === 'off' ? 5 : Math.max(0.2, (radius / 50) * 0.5);
        const newRegion = { latitude: lat, longitude: lng, latitudeDelta: delta, longitudeDelta: delta };
        setRegion(newRegion);
        mapRef.current?.animateToRegion(newRegion, 800);
      }

      const data = await getNearbyRides(
        lat,
        lng,
        radius === 'off' ? null : radius,
        {
          ...dateFilterRange(dateFilter, customDate),
          ...(activeType ? { type: activeType } : {}),
          ...(radius === 'off' ? { all: true } : {}),
        },
      );
      if (requestId === loadSeqRef.current) setRides(data);
    } catch {
      // silently show empty state
    } finally {
      if (requestId === loadSeqRef.current) setLoading(false);
    }
  }, [activeType, customDate, dateFilter, searchedPlace]);

  useFocusEffect(
    useCallback(() => {
      const requestId = ++loadSeqRef.current;
      setLoading(true);
      const timeout = setTimeout(() => {
        loadRides(radiusKm, requestId);
      }, 120);
      return () => {
        clearTimeout(timeout);
        loadSeqRef.current += 1;
      };
    }, [loadRides, radiusKm]),
  );

  const mapCenter = searchedPlace
    ? { lat: searchedPlace.lat, lng: searchedPlace.lng }
    : userLoc;

  const filtered = rides.filter((r) => {
    if (isRideFinished(r)) return false;
    if (activeType && r.type !== activeType) return false;
    if (!rideMatchesDateFilter(r, dateFilter, customDate)) return false;
    if (mapCenter && radiusKm !== 'off') {
      const [lng, lat] = r.location.coordinates;
      if (haversineKm(mapCenter.lat, mapCenter.lng, lat, lng) > radiusKm) return false;
    }
    return true;
  });

  const isOwnRide = (ride: Ride): boolean => {
    if (!myUserId) return false;
    const cid = typeof ride.creatorId === 'object' ? (ride.creatorId as RideUser)._id : ride.creatorId;
    return cid === myUserId;
  };

  const activeSelected = selectedRide ? filtered.find((r) => r._id === selectedRide._id) ?? null : null;

  const mapRides = useMemo(() => {
    if (radiusKm !== 'off' || filtered.length <= MAX_WORLDWIDE_MARKERS) return filtered;
    const selected = activeSelected;
    const selectedId = selected?._id;
    const capped = filtered.slice(0, MAX_WORLDWIDE_MARKERS);
    if (!selected || !selectedId || capped.some((ride) => ride._id === selectedId)) return capped;
    return [selected, ...capped.slice(0, MAX_WORLDWIDE_MARKERS - 1)];
  }, [filtered, radiusKm, activeSelected]);

  function recenter() {
    mapRef.current?.animateToRegion(region, 600);
  }

  function snapTo(target: SnapState) {
    const h = target === 'collapsed' ? SNAP_COLLAPSED : target === 'default' ? SNAP_DEFAULT : SNAP_EXPANDED;
    sheetHeight.value = withSpring(h, { damping: 22, stiffness: 180 });
    setSnap(target);
    if (target !== 'expanded') setPage(0);
  }

  const panGesture = Gesture.Pan()
    .onStart(() => {
      startHeight.value = sheetHeight.value;
    })
    .onUpdate((e) => {
      const next = startHeight.value - e.translationY;
      sheetHeight.value = Math.max(SNAP_COLLAPSED, Math.min(SNAP_EXPANDED, next));
    })
    .onEnd(() => {
      const h = sheetHeight.value;
      const targets: { v: number; name: SnapState }[] = [
        { v: SNAP_COLLAPSED, name: 'collapsed' },
        { v: SNAP_DEFAULT, name: 'default' },
        { v: SNAP_EXPANDED, name: 'expanded' },
      ];
      let pick = targets[0];
      for (const t of targets) if (Math.abs(t.v - h) < Math.abs(pick.v - h)) pick = t;
      sheetHeight.value = withSpring(pick.v, { damping: 22, stiffness: 180 });
      runOnJS(setSnap)(pick.name);
      if (pick.name !== 'expanded') runOnJS(setPage)(0);
    });

  const sheetAnimStyle = useAnimatedStyle(() => ({ height: sheetHeight.value }));

  const pageSize = useMemo(() => {
    if (snap === 'collapsed') return 0;
    if (snap === 'default') return 2;
    return EXPANDED_PAGE_SIZE;
  }, [snap]);

  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
  const currentPage = Math.min(page, totalPages - 1);
  const visibleRides = pageSize > 0 ? filtered.slice(currentPage * pageSize, currentPage * pageSize + pageSize) : [];

  useEffect(() => {
    setPage(0);
  }, [activeType, dateFilter, customDate, radiusKm, rides.length]);

  function updateDateFilter(next: DateFilterValue, nextCustomDate?: string) {
    setDateFilter(next);
    if (nextCustomDate) setCustomDate(nextCustomDate);
  }

  useEffect(() => {
    if (searchQuery.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const results = await autocompletePlaces(searchQuery, controller.signal);
        setSuggestions(results);
      } catch {
        // ignore aborts/network errors
      }
    }, 250);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [searchQuery]);

  async function selectSuggestion(s: PlaceSuggestion) {
    setSearchFocused(false);
    setSuggestions([]);
    setSearchQuery(s.mainText);
    searchInputRef.current?.blur();
    Keyboard.dismiss();
    const loc = await getPlaceLocation(s.placeId);
    if (!loc) return;
    setSearchedPlace({ lat: loc.lat, lng: loc.lng, label: s.mainText });
  }

  function clearSearch() {
    setSearchedPlace(null);
    setSearchQuery('');
    setSuggestions([]);
    setSearchFocused(false);
    searchInputRef.current?.blur();
    Keyboard.dismiss();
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
        {mapCenter && radiusKm !== 'off' && (
          <Circle
            center={{ latitude: mapCenter.lat, longitude: mapCenter.lng }}
            radius={radiusKm * 1000}
            strokeColor="rgba(255,107,53,0.85)"
            strokeWidth={2}
            fillColor="rgba(255,107,53,0.08)"
          />
        )}
        {mapRides.map((ride) => {
          const [lng, lat] = ride.location.coordinates;
          const mine = isOwnRide(ride);
          return (
            <Marker
              key={ride._id}
              coordinate={{ latitude: lat, longitude: lng }}
              onPress={() => focusRide(ride)}
            >
              <View style={[
                styles.pin,
                mine && styles.pinOwn,
                selectedRide?._id === ride._id && styles.pinSelected,
              ]}>
                <MaterialIcons name="directions-bike" size={14} color={rt.color.white} />
              </View>
            </Marker>
          );
        })}
      </MapView>

      <View style={styles.searchBar}>
        <Pressable
          onPress={() => (searchedPlace ? clearSearch() : router.back())}
          style={styles.circleButton}
        >
          <MaterialIcons name="chevron-left" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.searchPill}>
          <MaterialIcons name="search" size={17} color={colors.text3} />
          <TextInput
            ref={searchInputRef}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setSearchFocused(true)}
            placeholder={searchedPlace ? searchedPlace.label : `Search city · ${radiusKm === 'off' ? 'worldwide' : `${radiusKm} km`}`}
            placeholderTextColor={colors.text3}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={clearSearch} hitSlop={8}>
              <MaterialIcons name="close" size={18} color={colors.text3} />
            </Pressable>
          )}
          {loading && <ActivityIndicator size="small" color={rt.color.orange} />}
        </View>
      </View>

      {searchFocused && suggestions.length > 0 && (
        <View style={styles.suggestions}>
          {suggestions.map((s) => (
            <Pressable key={s.placeId} onPress={() => selectSuggestion(s)} style={styles.suggestionRow}>
              <MaterialIcons name="place" size={16} color={rt.color.orange} />
              <View style={{ flex: 1 }}>
                <Text style={styles.suggestionMain} numberOfLines={1}>{s.mainText}</Text>
                {s.secondaryText ? (
                  <Text style={styles.suggestionSub} numberOfLines={1}>{s.secondaryText}</Text>
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {!(searchFocused && suggestions.length > 0) && (
        <>
          <View style={styles.radiusPicker}>
            {RADIUS_OPTIONS.map((r) => (
              <Pressable key={r} onPress={() => setRadiusKm(r)} style={[styles.radiusChip, radiusKm === r && styles.radiusChipActive]}>
                <Text style={[styles.radiusChipText, radiusKm === r && styles.radiusChipTextActive]}>{r === 'off' ? 'Off' : r}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.floatChips}>
            {(['ROAD', 'GRAVEL', 'MTB', 'CASUAL'] as const).map((t) => (
              <Pressable key={t} onPress={() => setActiveType(activeType === t ? null : t)}>
                <Chip
                  tone={activeType === t ? 'ink' : undefined}
                  style={activeType === t ? styles.selectedFilterChip : undefined}
                  textStyle={activeType === t ? styles.selectedFilterChipText : styles.floatChipText}
                >
                  {t}
                </Chip>
              </Pressable>
            ))}
          </View>

          <DateFilterChips
            value={dateFilter}
            customDate={customDate}
            onChange={updateDateFilter}
            style={styles.dateFilters}
            inactiveTextStyle={styles.floatChipText}
            activeStyle={styles.selectedFilterChip}
            activeTextStyle={styles.selectedFilterChipText}
          />
        </>
      )}

      <Pressable style={styles.recenter} onPress={recenter}>
        <MaterialIcons name="explore" size={22} color={rt.color.orange} />
      </Pressable>

      <Animated.View style={[styles.sheet, sheetAnimStyle]}>
        <GestureDetector gesture={panGesture}>
          <Pressable
            onPress={() => snapTo(snap === 'expanded' ? 'default' : snap === 'default' ? 'collapsed' : 'expanded')}
            style={styles.handleArea}
          >
            <View style={styles.handle} />
          </Pressable>
        </GestureDetector>

        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetTitle}>{filtered.length} rides</Text>
            <Text style={styles.sheetSub}>{radiusKm === 'off' ? 'worldwide' : 'in this area'}</Text>
          </View>
          <Pressable onPress={() => snapTo(snap === 'expanded' ? 'default' : 'expanded')}>
            <Text style={styles.sheetLink}>{snap === 'expanded' ? 'COLLAPSE' : 'EXPAND'}</Text>
          </Pressable>
        </View>

        {snap !== 'collapsed' && (
          <View style={styles.miniList}>
            {filtered.length === 0 ? (
              <Text style={styles.emptySheet}>No rides match these filters.</Text>
            ) : (
              visibleRides.map((ride) => {
                const isSelected = activeSelected?._id === ride._id;
                return (
                  <View key={ride._id} style={[styles.miniRide, isSelected && styles.miniRideSelected]}>
                    <Pressable
                      onPress={() => focusRide(ride)}
                      style={styles.miniRideMain}
                    >
                      <View style={styles.thumb}>
                        <PhotoBlock seed={ride._id.charCodeAt(0) % 6} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.miniChips}>
                          <Chip style={styles.tinyChip}>{ride.type}</Chip>
                          {isOwnRide(ride) && (
                            <Chip tone="orange" style={styles.tinyChip}>YOURS</Chip>
                          )}
                          {new Date(ride.date).toDateString() === new Date().toDateString() && (
                            <Text style={styles.liveText}>TODAY</Text>
                          )}
                        </View>
                        <Text style={styles.miniTitle} numberOfLines={1}>{ride.title}</Text>
                        <Text style={styles.miniMeta}>
                          {ride.distanceKm ? `${ride.distanceKm} km` : '—'} / {formatTime(ride.date)} / {ride.participants.length + 1}{ride.maxRiders ? `/${ride.maxRiders}` : ''}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      onPress={() => router.push({ pathname: '/ride-detail', params: { id: ride._id } })}
                      style={styles.openButton}
                      hitSlop={8}
                    >
                      <Text style={styles.openLabel}>OPEN</Text>
                      <MaterialIcons name="chevron-right" size={18} color={rt.color.orange} />
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>
        )}

        {snap === 'expanded' && totalPages > 1 && (
          <View style={styles.pager}>
            <Pressable
              onPress={() => setPage(Math.max(0, currentPage - 1))}
              disabled={currentPage === 0}
              style={[styles.pagerBtn, currentPage === 0 && styles.pagerBtnDisabled]}
            >
              <MaterialIcons name="chevron-left" size={20} color={currentPage === 0 ? colors.text3 : colors.text} />
            </Pressable>
            <Text style={styles.pagerLabel}>{currentPage + 1} / {totalPages}</Text>
            <Pressable
              onPress={() => setPage(Math.min(totalPages - 1, currentPage + 1))}
              disabled={currentPage >= totalPages - 1}
              style={[styles.pagerBtn, currentPage >= totalPages - 1 && styles.pagerBtnDisabled]}
            >
              <MaterialIcons name="chevron-right" size={20} color={currentPage >= totalPages - 1 ? colors.text3 : colors.text} />
            </Pressable>
          </View>
        )}
      </Animated.View>

      {searchedPlace && !loading && filtered.length === 0 && (
        <View style={styles.noResults}>
          <View style={styles.noResultsCard}>
            <MaterialIcons name="search-off" size={48} color={colors.text3} />
            <Text style={styles.noResultsTitle}>No rides nearby</Text>
            <Text style={styles.noResultsBody}>
              {radiusKm === 'off'
                ? `No upcoming rides found for ${searchedPlace.label}. Try another city or ride type.`
                : `No rides within ${radiusKm} km of ${searchedPlace.label}. Try a larger radius or another city.`}
            </Text>
            <Pressable onPress={clearSearch} style={styles.noResultsButton}>
              <Text style={styles.noResultsButtonText}>BACK TO MAP</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );

  function focusRide(ride: Ride) {
    setSelectedRide(ride);
    if (pageSize > 0) {
      const nextIndex = filtered.findIndex((item) => item._id === ride._id);
      if (nextIndex >= 0) {
        setPage(Math.floor(nextIndex / pageSize));
      }
    }
    const [lng, lat] = ride.location.coordinates;
    mapRef.current?.animateToRegion(
      { latitude: lat, longitude: lng, latitudeDelta: 0.08, longitudeDelta: 0.08 },
      600,
    );
  }
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function parseRadius(value?: string): RadiusValue {
  if (value === 'off') return 'off';
  const r = parseInt(value ?? '50', 10);
  if (!Number.isFinite(r)) return 50;
  if (r <= 10) return 10;
  if (r <= 25) return 25;
  if (r <= 50) return 50;
  return 100;
}

function parseUserId(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.sub as string;
  } catch {
    return null;
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function makeStyles(colors: RtColors, dark: boolean) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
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
    pinOwn: { backgroundColor: rt.color.neonDeep, borderColor: rt.color.ink },
    pinSelected: { borderColor: rt.color.ink, transform: [{ scale: 1.3 }] },
    searchBar: { flexDirection: 'row', gap: 8, left: 16, position: 'absolute', right: 16, top: 56 },
    circleButton: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 999, height: 44, justifyContent: 'center', width: 44 },
    searchPill: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 999, flex: 1, flexDirection: 'row', gap: 10, height: 44, paddingHorizontal: 16 },
    searchInput: { color: colors.text, flex: 1, fontSize: 14, padding: 0 },
    suggestions: { backgroundColor: colors.surface, borderRadius: 16, elevation: 4, left: 16 + 44 + 8, position: 'absolute', right: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, top: 56 + 50 },
    suggestionRow: { alignItems: 'center', borderBottomColor: colors.line, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
    suggestionMain: { color: colors.text, fontSize: 13, fontWeight: '700' },
    suggestionSub: { color: colors.text2, fontSize: 11, marginTop: 1 },
    floatChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, left: 16, position: 'absolute', right: 16, top: 160 },
    floatChipText: { color: rt.color.ink },
    dateFilters: { left: 16, position: 'absolute', right: 16, top: 202 },
    radiusPicker: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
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
    radiusChipActive: {
      backgroundColor: dark ? rt.color.white : rt.color.ink,
      borderColor: dark ? rt.color.white : rt.color.ink,
    },
    radiusChipText: { color: colors.text2, fontSize: 11, fontWeight: '900' },
    radiusChipTextActive: { color: dark ? rt.color.ink : rt.color.white },
    selectedFilterChip: {
      backgroundColor: dark ? rt.color.white : rt.color.ink,
      borderColor: dark ? rt.color.white : rt.color.ink,
    },
    selectedFilterChipText: { color: dark ? rt.color.ink : rt.color.white },
    recenter: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 999, bottom: 240, height: 44, justifyContent: 'center', position: 'absolute', right: 16, width: 44 },
    sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, bottom: 0, left: 0, overflow: 'hidden', paddingHorizontal: 18, paddingTop: 0, position: 'absolute', right: 0 },
    handleArea: { alignItems: 'center', paddingBottom: 8, paddingTop: 10 },
    handle: { backgroundColor: colors.lineStrong, borderRadius: 999, height: 5, width: 40 },
    sheetHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
    sheetTitle: { color: colors.text, fontSize: 22, fontWeight: '900' },
    sheetSub: { color: colors.text2, fontSize: 13 },
    sheetLink: { color: rt.color.orange, fontSize: 12, fontWeight: '900' },
    miniList: { gap: 6 },
    miniRide: { alignItems: 'center', flexDirection: 'row', gap: 8 },
    miniRideMain: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 10 },
    miniRideSelected: {
      backgroundColor: colors.surface2,
      borderColor: rt.color.neonDeep,
      borderWidth: 1.5,
      borderRadius: 12,
      marginHorizontal: -9.5,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    openButton: { alignItems: 'center', backgroundColor: rt.color.orangeWash, borderRadius: 999, flexDirection: 'row', gap: 2, paddingHorizontal: 9, paddingVertical: 5 },
    openLabel: { color: rt.color.orange, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
    pager: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'center', paddingBottom: 24, paddingTop: 12 },
    pagerBtn: { alignItems: 'center', backgroundColor: colors.surface2, borderRadius: 999, height: 36, justifyContent: 'center', width: 36 },
    pagerBtnDisabled: { opacity: 0.4 },
    pagerLabel: { color: colors.text2, fontSize: 12, fontWeight: '900', minWidth: 50, textAlign: 'center' },
    thumb: { borderRadius: 10, height: 48, overflow: 'hidden', width: 48 },
    miniChips: { alignItems: 'center', flexDirection: 'row', gap: 5, marginBottom: 2 },
    tinyChip: { paddingHorizontal: 6, paddingVertical: 3 },
    liveText: { color: rt.color.neonDeep, fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
    miniTitle: { color: colors.text, fontSize: 13, fontWeight: '900' },
    miniMeta: { color: colors.text2, fontSize: 11, marginTop: 2 },
    emptySheet: { color: colors.text2, fontSize: 13, paddingVertical: 12, textAlign: 'center' },
    noResults: { alignItems: 'center', backgroundColor: colors.bg, bottom: 0, justifyContent: 'center', left: 0, paddingHorizontal: 24, paddingTop: 120, position: 'absolute', right: 0, top: 0 },
    noResultsCard: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 24, paddingHorizontal: 24, paddingVertical: 32, width: '100%' },
    noResultsTitle: { color: colors.text, fontSize: 22, fontWeight: '900', marginTop: 16 },
    noResultsBody: { color: colors.text2, fontSize: 14, lineHeight: 20, marginTop: 8, textAlign: 'center' },
    noResultsButton: { backgroundColor: rt.color.ink, borderRadius: 999, marginTop: 24, paddingHorizontal: 22, paddingVertical: 12 },
    noResultsButtonText: { color: rt.color.white, fontSize: 12, fontWeight: '900', letterSpacing: 0.5 },
  });
}
