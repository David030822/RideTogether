import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DateFilterChips } from '@/components/DateFilterChips';
import { Avatar, Chip, Display, Label, LiveBadge, RideCard, rt } from '@/components/ridetogether-ui';
import { autocompletePlaces, getPlaceLocation, PlaceSuggestion } from '@/src/api/places';
import { getNearbyRides } from '@/src/api/rides';
import { acceptFriendRequest, declineFriendRequest, getFriendRequests, getMe, UserProfile } from '@/src/api/users';
import type { FriendSummary } from '@/src/api/users';
import { useSession } from '@/src/context/AuthContext';
import { RtColors, useTheme } from '@/src/context/ThemeContext';
import type { Ride, RideUser } from '@/src/types/ride';
import {
  dateFilterHeroLabel,
  dateFilterRange,
  defaultCustomDate,
  rideMatchesDateFilter,
} from '@/src/utils/dateFilters';
import type { DateFilterValue } from '@/src/utils/dateFilters';

type RadiusValue = number | 'off';

const RADIUS_OPTIONS: RadiusValue[] = [10, 25, 50, 100, 'off'];

export default function DiscoveryScreen() {
  const { token } = useSession();
  const { colors, dark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, dark), [colors, dark]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [cityName, setCityName] = useState('Nearby');
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchedPlace, setSearchedPlace] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState<RadiusValue>(50);
  const [dateFilter, setDateFilter] = useState<DateFilterValue>(null);
  const [customDate, setCustomDate] = useState<string>(() => defaultCustomDate());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [friendRequests, setFriendRequests] = useState<FriendSummary[]>([]);
  const [requestsOpen, setRequestsOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [requestActionLoading, setRequestActionLoading] = useState<string | null>(null);
  const searchInputRef = useRef<TextInput>(null);
  const loadSeqRef = useRef(0);

  useEffect(() => {
    if (search.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const results = await autocompletePlaces(search, controller.signal);
        setSuggestions(results);
      } catch {
        // ignore aborts/network errors
      }
    }, 250);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [search]);

  const loadRides = useCallback(async (radius: RadiusValue, requestId: number) => {
    try {
      let lat = 52.52;
      let lng = 13.405;
      let currentLocation: { lat: number; lng: number } | null = null;

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        currentLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (requestId === loadSeqRef.current) setUserLocation(currentLocation);
      }

      if (searchedPlace) {
        lat = searchedPlace.lat;
        lng = searchedPlace.lng;
        if (requestId === loadSeqRef.current) setCityName(searchedPlace.label);
      } else if (currentLocation) {
        lat = currentLocation.lat;
        lng = currentLocation.lng;
        const rev = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (requestId === loadSeqRef.current && rev[0]?.city) setCityName(rev[0].city);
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
      getMe().then(setProfile).catch(() => {});
      getFriendRequests().then(setFriendRequests).catch(() => setFriendRequests([]));
      return () => {
        clearTimeout(timeout);
        loadSeqRef.current += 1;
      };
    }, [loadRides, radiusKm]),
  );

  async function handleFriendRequest(id: string, action: 'accept' | 'decline') {
    setRequestActionLoading(id);
    try {
      if (action === 'accept') {
        await acceptFriendRequest(id);
      } else {
        await declineFriendRequest(id);
      }
      setFriendRequests((current) => current.filter((request) => request.id !== id));
      setSelectedRequestId(null);
    } catch {
      // keep the request visible if the action fails
    } finally {
      setRequestActionLoading(null);
    }
  }

  async function selectSuggestion(s: PlaceSuggestion) {
    setSearchFocused(false);
    setSuggestions([]);
    setSearch(s.mainText);
    setCityName(s.mainText);
    searchInputRef.current?.blur();
    Keyboard.dismiss();
    const loc = await getPlaceLocation(s.placeId);
    if (!loc) return;
    setSearchedPlace({ lat: loc.lat, lng: loc.lng, label: s.mainText });
  }

  function clearSearch() {
    setSearch('');
    setSuggestions([]);
    setSearchFocused(false);
    setSearchedPlace(null);
    setCityName('Nearby');
    searchInputRef.current?.blur();
    Keyboard.dismiss();
  }

  function updateDateFilter(next: DateFilterValue, nextCustomDate?: string) {
    setDateFilter(next);
    if (nextCustomDate) setCustomDate(nextCustomDate);
  }

  const today = new Date();
  const dateLabel = today.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();

  const myUserId = token ? parseUserId(token) : null;
  const cutoff = new Date(today.getTime() + 30 * 60 * 1000);

  const filtered = rides.filter((r) => {
    if (new Date(r.date) < cutoff) return false;
    if (activeType && r.type !== activeType) return false;
    if (!rideMatchesDateFilter(r, dateFilter, customDate, today)) return false;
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
  const todayCount = otherRides.filter((r) => rideBucket(new Date(r.date), today) === 'today').length;

  const displayRides = otherRides.slice(0, 10);
  const heroCount = otherRides.length;
  const heroTimeLabel = dateFilterHeroLabel(dateFilter, customDate);
  const profileName = profile?.name ?? '';
  const profileInitials = getInitials(profileName || profile?.email || '');
  const mapParams = {
    radiusKm: String(radiusKm),
    ...(dateFilter ? { dateFilter, customDate } : {}),
  };

  return (
    <>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.dateText}>{dateLabel}</Text>
          <View style={styles.locationRow}>
            <Text style={styles.location}>{cityName}</Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color={colors.text} />
          </View>
        </View>
        <View style={styles.actionRow}>
          <Pressable style={styles.bellButton} onPress={() => setRequestsOpen(true)}>
            <MaterialIcons name="notifications-none" size={20} color={colors.text} />
            {friendRequests.length > 0 ? <View style={styles.notificationDot} /> : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            onPress={() => router.push('/(tabs)/profile')}
            hitSlop={6}
          >
            <Avatar size={40} seed={0} initials={profileInitials} />
          </Pressable>
        </View>
      </View>

      <View style={styles.radiusRow}>
        <Text style={styles.radiusLabel}>Radius</Text>
        <View style={styles.radiusChips}>
          {RADIUS_OPTIONS.map((r) => (
            <Pressable key={r} onPress={() => setRadiusKm(r)} style={[styles.radiusChip, radiusKm === r && styles.radiusChipActive]}>
              <Text style={[styles.radiusChipText, radiusKm === r && styles.radiusChipTextActive]}>
                {r === 'off' ? 'Off' : `${r} km`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <DateFilterChips
        value={dateFilter}
        customDate={customDate}
        onChange={updateDateFilter}
        style={styles.dateFilters}
        activeStyle={styles.selectedFilterChip}
        activeTextStyle={styles.selectedFilterChipText}
      />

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
              <Display light>{heroCount} ride{heroCount === 1 ? '' : 's'}</Display>
              <Display light style={styles.heroMuted}>{radiusKm === 'off' ? 'worldwide' : 'near you'}</Display>
              <Display style={styles.heroOrange}>{heroTimeLabel}.</Display>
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
                  onPress={() => router.push({
                    pathname: '/(tabs)/map',
                    params: mapParams,
                  })}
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
          <View style={styles.searchField}>
            <MaterialIcons name="search" size={18} color={colors.text3} />
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Search places"
              placeholderTextColor={colors.text3}
              value={search}
              onChangeText={setSearch}
              onFocus={() => setSearchFocused(true)}
              returnKeyType="search"
            />
            {search.length > 0 && (
              <Pressable onPress={clearSearch} hitSlop={8}>
                <MaterialIcons name="close" size={18} color={colors.text3} />
              </Pressable>
            )}
          </View>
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
            <MaterialIcons name="tune" size={20} color={colors.text} />
          </Pressable>
        )}
      </View>

      {searchFocused && suggestions.length > 0 && (
        <View style={styles.suggestions}>
          {suggestions.map((s) => (
            <Pressable key={s.placeId} onPress={() => selectSuggestion(s)} style={styles.suggestionRow}>
              <MaterialIcons name="place" size={16} color={rt.color.orange} />
              <View style={{ flex: 1 }}>
                <Text style={styles.suggestionMain} numberOfLines={1}>{s.mainText}</Text>
                {s.secondaryText ? <Text style={styles.suggestionSub} numberOfLines={1}>{s.secondaryText}</Text> : null}
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {(['ROAD', 'GRAVEL', 'MTB', 'CASUAL'] as const).map((t) => (
          <Pressable key={t} onPress={() => setActiveType(activeType === t ? null : t)}>
            <Chip
              tone={activeType === t ? 'ink' : 'line'}
              style={activeType === t ? styles.selectedFilterChip : undefined}
              textStyle={activeType === t ? styles.selectedFilterChipText : undefined}
            >
              {t}
            </Chip>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Label color={colors.text}>Up next</Label>
        <Text style={styles.sectionLink}>All</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={rt.color.orange} style={{ marginTop: 24 }} />
      ) : displayRides.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="directions-bike" size={40} color={colors.text3} />
          <Text style={styles.emptyText}>No rides nearby yet.</Text>
          <Text style={styles.emptyHint}>Be the first — tap + to create one.</Text>
        </View>
      ) : (
        <View style={styles.cards}>
          {displayRides.map((ride, index) => (
            <RideCard
              key={ride._id}
              ride={rideToCardProps(ride, userLocation)}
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

      <Modal visible={requestsOpen} transparent animationType="fade" onRequestClose={() => setRequestsOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.requestsCard}>
            <View style={styles.requestsHeader}>
              <Text style={styles.requestsTitle}>Friend requests</Text>
              <Pressable onPress={() => setRequestsOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={20} color={colors.text3} />
              </Pressable>
            </View>
            {friendRequests.length === 0 ? (
              <Text style={styles.requestsEmpty}>No pending requests.</Text>
            ) : (
              <ScrollView contentContainerStyle={styles.requestsList} showsVerticalScrollIndicator={false}>
                {friendRequests.map((request) => {
                  const selected = selectedRequestId === request.id;
                  const busy = requestActionLoading === request.id;
                  return (
                    <View key={request.id} style={styles.requestItem}>
                      <Pressable
                        onPress={() => setSelectedRequestId(selected ? null : request.id)}
                        style={styles.requestRow}
                      >
                        <Avatar size={38} initials={getInitials(request.name)} seed={1} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.requestName}>{request.name}</Text>
                          <Text style={styles.requestHandle}>{request.username ? `@${request.username}` : 'RideTogether rider'}</Text>
                        </View>
                        <MaterialIcons name={selected ? 'expand-less' : 'expand-more'} size={20} color={colors.text3} />
                      </Pressable>
                      {selected ? (
                        <View style={styles.requestActions}>
                          <Pressable
                            disabled={busy}
                            onPress={() => handleFriendRequest(request.id, 'accept')}
                            style={[styles.requestActionButton, styles.acceptButton]}
                          >
                            <Text style={styles.acceptButtonText}>{busy ? '...' : 'Accept'}</Text>
                          </Pressable>
                          <Pressable
                            disabled={busy}
                            onPress={() => handleFriendRequest(request.id, 'decline')}
                            style={[styles.requestActionButton, styles.declineButton]}
                          >
                            <Text style={styles.declineButtonText}>Decline</Text>
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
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

function getInitials(value: string): string {
  return value
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'RT';
}

function rideToCardProps(ride: Ride, userLocation: { lat: number; lng: number } | null) {
  const paceStr = ride.paceMinKph && ride.paceMaxKph
    ? `${ride.paceMinKph}–${ride.paceMaxKph} km/h`
    : '—';
  const d = new Date(ride.date);
  const [lng, lat] = ride.location.coordinates;
  const distanceKm = userLocation ? haversineKm(userLocation.lat, userLocation.lng, lat, lng) : null;
  return {
    seed: Math.abs(ride._id.charCodeAt(0) % 6),
    title: ride.title,
    location: ride.locationName ?? '—',
    distance: distanceKm == null ? '—' : formatDistanceKm(distanceKm),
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

function formatDistanceKm(value: number): string {
  if (value < 10) return value.toFixed(1);
  return String(Math.round(value));
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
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

function makeStyles(colors: RtColors, dark: boolean) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
    content: { paddingBottom: 24, paddingHorizontal: 18, paddingTop: 56 },
    topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
    dateText: { color: colors.text3, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
    locationRow: { alignItems: 'center', flexDirection: 'row', marginTop: 2 },
    location: { color: colors.text, fontSize: 24, fontWeight: '900' },
    actionRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
    bellButton: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 999,
      borderWidth: 1.5,
      height: 40,
      justifyContent: 'center',
      position: 'relative',
      width: 40,
    },
    notificationDot: {
      backgroundColor: rt.color.danger,
      borderColor: colors.surface,
      borderRadius: 999,
      borderWidth: 2,
      height: 11,
      position: 'absolute',
      right: 2,
      top: 2,
      width: 11,
    },
    hero: {
      backgroundColor: colors.featureBg,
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
    searchField: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1.5,
      flexDirection: 'row',
      gap: 10,
      height: 52,
      paddingHorizontal: 14,
    },
    searchInput: {
      color: colors.text,
      flex: 1,
      fontSize: 14,
      fontWeight: '700',
      padding: 0,
    },
    suggestions: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      marginBottom: 12,
      marginTop: -6,
      overflow: 'hidden',
    },
    suggestionRow: {
      alignItems: 'center',
      borderBottomColor: colors.line,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 11,
    },
    suggestionMain: { color: colors.text, fontSize: 13, fontWeight: '800' },
    suggestionSub: { color: colors.text2, fontSize: 11, marginTop: 1 },
    filterButton: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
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
      borderColor: colors.bg,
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
    emptyText: { color: colors.text2, fontSize: 16, fontWeight: '900' },
    emptyHint: { color: colors.text3, fontSize: 13 },
    radiusRow: { alignItems: 'center', flexDirection: 'row', gap: 10, marginBottom: 10 },
    radiusLabel: { color: colors.text3, fontSize: 11, fontWeight: '900', letterSpacing: 0.7 },
    radiusChips: { flex: 1, flexDirection: 'row', gap: 6 },
    dateFilters: { marginBottom: 14 },
    radiusChip: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 999,
      borderWidth: 1.5,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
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
    modalBackdrop: {
      alignItems: 'center',
      backgroundColor: 'rgba(0,0,0,0.46)',
      flex: 1,
      justifyContent: 'center',
      padding: 18,
    },
    requestsCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 18,
      borderWidth: 1,
      maxHeight: '72%',
      padding: 16,
      width: '100%',
    },
    requestsHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
    requestsTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
    requestsEmpty: { color: colors.text2, fontSize: 13, fontWeight: '700', paddingVertical: 18, textAlign: 'center' },
    requestsList: { gap: 10 },
    requestItem: {
      backgroundColor: colors.surface2,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      overflow: 'hidden',
    },
    requestRow: { alignItems: 'center', flexDirection: 'row', gap: 10, padding: 12 },
    requestName: { color: colors.text, fontSize: 14, fontWeight: '900' },
    requestHandle: { color: colors.text2, fontSize: 11, marginTop: 1 },
    requestActions: { flexDirection: 'row', gap: 8, paddingBottom: 12, paddingHorizontal: 12 },
    requestActionButton: { alignItems: 'center', borderRadius: 999, flex: 1, paddingVertical: 10 },
    acceptButton: { backgroundColor: rt.color.orange },
    declineButton: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1 },
    acceptButtonText: { color: rt.color.white, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' },
    declineButtonText: { color: colors.text2, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' },
  });
}
