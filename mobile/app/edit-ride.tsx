import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Chip, Display, Label, MapPreview, PrimaryButton, rt } from '@/components/ridetogether-ui';
import { getRide, updateRide } from '@/src/api/rides';
import { RtColors, useTheme } from '@/src/context/ThemeContext';
import type { RideType } from '@/src/types/ride';

const RIDE_TYPES: RideType[] = ['ROAD', 'GRAVEL', 'MTB', 'CASUAL'];

const PACE_PRESETS = [
  { label: 'SOCIAL', min: 14, max: 18 },
  { label: 'STEADY', min: 18, max: 24 },
  { label: 'TEMPO', min: 24, max: 30 },
  { label: 'RACE', min: 30, max: 40 },
] as const;

type PaceLabel = 'SOCIAL' | 'STEADY' | 'TEMPO' | 'RACE';
type PickerMode = 'date' | 'time' | null;

function paceFromRange(min?: number, max?: number): PaceLabel {
  const match = PACE_PRESETS.find((p) => p.min === min && p.max === max);
  return match ? (match.label as PaceLabel) : 'TEMPO';
}

export default function EditRideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [loadingRide, setLoadingRide] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<RideType>('ROAD');
  const [pace, setPace] = useState<PaceLabel>('TEMPO');
  const [maxRiders, setMaxRiders] = useState(12);
  const [distanceKm, setDistanceKm] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [duration, setDuration] = useState('');
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    getRide(id)
      .then((ride) => {
        setTitle(ride.title);
        setDescription(ride.description ?? '');
        setType(ride.type);
        setPace(paceFromRange(ride.paceMinKph, ride.paceMaxKph));
        setMaxRiders(ride.maxRiders ?? 12);
        setDistanceKm(ride.distanceKm ? String(ride.distanceKm) : '');
        setDate(new Date(ride.date));
        const [lng, lat] = ride.location.coordinates;
        const name = ride.locationName ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        setLocation({ lat, lng, name });
        setLocationQuery(name);
        if (ride.estimatedDurationMin) setDuration(minsToHHMM(ride.estimatedDurationMin));
      })
      .catch(() => Alert.alert('Error', 'Could not load ride.'))
      .finally(() => setLoadingRide(false));
  }, [id]);

  async function handleLocationSearch() {
    if (!locationQuery.trim()) return;
    setSearching(true);
    try {
      const results = await Location.geocodeAsync(locationQuery.trim());
      if (!results.length) { Alert.alert('Not found', 'No location found for that address.'); return; }
      const { latitude, longitude } = results[0];
      const rev = await Location.reverseGeocodeAsync({ latitude, longitude });
      const place = rev[0];
      const name = [place?.name, place?.city, place?.region].filter(Boolean).join(', ');
      setLocation({ lat: latitude, lng: longitude, name: name || locationQuery.trim() });
    } catch {
      Alert.alert('Error', 'Could not search that location.');
    } finally {
      setSearching(false);
    }
  }

  async function handleUseCurrentLocation() {
    setSearching(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Permission denied', 'Location access is needed.'); return; }
      const pos = await Location.getCurrentPositionAsync({});
      const rev = await Location.reverseGeocodeAsync(pos.coords);
      const place = rev[0];
      const name = [place?.name, place?.city].filter(Boolean).join(', ');
      const resolvedName = name || 'Current location';
      setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: resolvedName });
      setLocationQuery(resolvedName);
    } catch {
      Alert.alert('Error', 'Could not get current location.');
    } finally {
      setSearching(false);
    }
  }

  const pacePreset = PACE_PRESETS.find((p) => p.label === pace)!;

  function onPickerChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') setPickerMode(null);
    if (event.type === 'dismissed') { setPickerMode(null); return; }
    if (!selected) return;
    if (pickerMode === 'date') {
      const merged = new Date(selected);
      merged.setHours(date.getHours(), date.getMinutes(), 0, 0);
      setDate(merged);
      if (Platform.OS === 'android') setPickerMode(null);
    } else {
      const merged = new Date(date);
      merged.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      setDate(merged);
      if (Platform.OS === 'android') setPickerMode(null);
    }
  }

  const handleSubmit = async () => {
    if (!id) return;
    if (!title.trim()) { Alert.alert('Missing title', 'Enter a ride title.'); return; }
    if (!location) { Alert.alert('Location required', 'Select a start location.'); return; }
    const parsedDist = distanceKm ? parseFloat(distanceKm) : undefined;
    if (distanceKm && (isNaN(parsedDist!) || parsedDist! <= 0)) {
      Alert.alert('Invalid distance', 'Enter a positive number.');
      return;
    }
    const parsedDuration = duration ? parseHHMM(duration) : undefined;
    if (duration && parsedDuration === null) {
      Alert.alert('Invalid duration', 'Use HH:MM format, e.g. 01:30');
      return;
    }
    setSubmitting(true);
    try {
      await updateRide(id, {
        title: title.trim(),
        description: description.trim(),
        date: date.toISOString(),
        lat: location.lat,
        lng: location.lng,
        locationName: location.name,
        type,
        paceMinKph: pacePreset.min,
        paceMaxKph: pacePreset.max,
        maxRiders,
        distanceKm: parsedDist,
        estimatedDurationMin: parsedDuration ?? undefined,
      });
      router.back();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Something went wrong.';
      Alert.alert('Error', String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingRide) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={rt.color.orange} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.circleButton}>
            <MaterialIcons name="close" size={21} color={colors.text} />
          </Pressable>
          <Label color={colors.text}>Edit ride</Label>
          <View style={{ width: 42 }} />
        </View>

        <Display size="medium">Edit ride.</Display>
        <Text style={styles.subcopy}>Update the details below and save.</Text>

        <Label style={styles.fieldLabel}>Ride title</Label>
        <TextInput
          style={styles.bigInput}
          placeholder="e.g. Sunrise tempo loop"
          placeholderTextColor={colors.text3}
          value={title}
          onChangeText={setTitle}
          returnKeyType="done"
        />
        <View style={styles.orangeRule} />

        <Label style={styles.fieldLabel}>Description</Label>
        <TextInput
          style={styles.descriptionInput}
          placeholder="What should riders know about the route, stops, or vibe?"
          placeholderTextColor={colors.text3}
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <Label style={styles.fieldLabel}>Type</Label>
        <View style={styles.typeRow}>
          {RIDE_TYPES.map((t) => (
            <TouchableOpacity key={t} style={t === type ? styles.typeActive : styles.type} onPress={() => setType(t)}>
              <Text style={t === type ? styles.typeActiveText : styles.typeText}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Label style={styles.fieldLabel}>Start / meeting point</Label>
        <View style={styles.locationSearchRow}>
          <TextInput
            style={styles.locationInput}
            placeholder="Search address…"
            placeholderTextColor={colors.text3}
            value={locationQuery}
            onChangeText={setLocationQuery}
            onSubmitEditing={handleLocationSearch}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.searchBtn} onPress={handleLocationSearch} disabled={searching}>
            {searching
              ? <ActivityIndicator size="small" color={rt.color.white} />
              : <MaterialIcons name="search" size={18} color={rt.color.white} />}
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.currentLocLink} onPress={handleUseCurrentLocation} disabled={searching}>
          <MaterialIcons name="my-location" size={14} color={rt.color.orange} />
          <Text style={styles.currentLocText}>Use current location</Text>
        </TouchableOpacity>
        {location && (
          <View style={styles.locationCard}>
            <View style={styles.iconTile}>
              <MaterialIcons name="place" size={20} color={rt.color.orangeDeep} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locationTitle}>{location.name}</Text>
              <Text style={styles.locationSub}>{location.lat.toFixed(4)}, {location.lng.toFixed(4)}</Text>
            </View>
          </View>
        )}
        <View style={styles.mapCard}>
          <MapPreview compact />
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Label style={styles.smallLabel}>Date</Label>
            <TouchableOpacity style={styles.infoCard} onPress={() => setPickerMode('date')}>
              <MaterialIcons name="event" size={19} color={rt.color.orange} />
              <View>
                <Text style={styles.infoTitle}>{formatDate(date)}</Text>
                <Text style={styles.infoSub}>{isToday(date) ? 'today' : isTomorrow(date) ? 'tomorrow' : formatDayDiff(date)}</Text>
              </View>
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1 }}>
            <Label style={styles.smallLabel}>Time</Label>
            <TouchableOpacity style={styles.infoCard} onPress={() => setPickerMode('time')}>
              <MaterialIcons name="schedule" size={19} color={rt.color.orange} />
              <View>
                <Text style={styles.infoTitle}>{formatTime(date)}</Text>
                <Text style={styles.infoSub}>start</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {pickerMode !== null && (
          <View style={styles.pickerWrap}>
            <DateTimePicker
              value={date}
              mode={pickerMode}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              minimumDate={new Date()}
              onChange={onPickerChange}
              style={Platform.OS === 'ios' ? styles.iosPicker : undefined}
              themeVariant="light"
            />
            {Platform.OS === 'ios' && (
              <TouchableOpacity onPress={() => setPickerMode(null)} style={styles.pickerDone}>
                <Text style={styles.pickerDoneText}>Done</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <Label style={styles.fieldLabel}>Distance (km)</Label>
        <View style={styles.distanceCard}>
          <MaterialIcons name="straighten" size={20} color={colors.text2} />
          <TextInput
            style={styles.distanceInput}
            placeholder="e.g. 45"
            placeholderTextColor={colors.text3}
            keyboardType="decimal-pad"
            value={distanceKm}
            onChangeText={setDistanceKm}
            returnKeyType="done"
          />
          <Text style={styles.distanceUnit}>km</Text>
        </View>

        <Label style={styles.fieldLabel}>Estimated duration</Label>
        <View style={styles.distanceCard}>
          <MaterialIcons name="timer" size={20} color={colors.text2} />
          <TextInput
            style={styles.distanceInput}
            placeholder="HH:MM"
            placeholderTextColor={colors.text3}
            value={duration}
            onChangeText={(t) => setDuration(formatDurationInput(t))}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            returnKeyType="done"
          />
        </View>

        <Label style={styles.fieldLabel}>Pace</Label>
        <View style={styles.paceCard}>
          <View style={styles.paceHeader}>
            <Text style={styles.paceValue}>
              {pacePreset.min}–{pacePreset.max}
              <Text style={styles.paceUnit}> km/h</Text>
            </Text>
            <Chip tone="orange">{pace}</Chip>
          </View>
          <View style={styles.paceRow}>
            {PACE_PRESETS.map((p) => (
              <TouchableOpacity
                key={p.label}
                style={[styles.paceOption, p.label === pace && styles.paceOptionActive]}
                onPress={() => setPace(p.label as PaceLabel)}
              >
                <Text style={[styles.sliderLabel, p.label === pace && styles.sliderLabelActive]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Label style={styles.fieldLabel}>Max riders</Label>
        <View style={styles.capacityCard}>
          <MaterialIcons name="groups" size={20} color={colors.text2} />
          <Text style={styles.capacity}>{maxRiders}</Text>
          <View style={{ flex: 1 }} />
          <TouchableOpacity style={styles.stepperLight} onPress={() => setMaxRiders((n) => Math.max(2, n - 1))}>
            <Text style={styles.stepperText}>−</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.stepperDark} onPress={() => setMaxRiders((n) => Math.min(100, n + 1))}>
            <Text style={styles.stepperDarkText}>+</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.fixedCta}>
        <PrimaryButton onPress={handleSubmit} disabled={submitting}>
          {submitting ? 'Saving…' : 'Save changes'}
        </PrimaryButton>
      </View>
    </View>
  );
}

function parseHHMM(str: string): number | null {
  const parts = str.split(':');
  if (parts.length !== 2) return null;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(h) || isNaN(m) || m < 0 || m > 59 || h < 0) return null;
  return h * 60 + m;
}

function minsToHHMM(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function formatDurationInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function formatDate(d: Date) {
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function isToday(d: Date) {
  return d.toDateString() === new Date().toDateString();
}

function isTomorrow(d: Date) {
  const tom = new Date();
  tom.setDate(tom.getDate() + 1);
  return d.toDateString() === tom.toDateString();
}

function formatDayDiff(d: Date) {
  const diff = Math.round((d.getTime() - Date.now()) / 86400000);
  return `in ${diff} days`;
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
    center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    content: { paddingBottom: 120, paddingHorizontal: 18, paddingTop: 56 },
    topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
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
    subcopy: { color: colors.text2, fontSize: 13, lineHeight: 19, marginBottom: 24, marginTop: 6 },
    fieldLabel: { marginBottom: 8, marginTop: 22 },
    smallLabel: { marginBottom: 8 },
    bigInput: { color: colors.text, fontSize: 26, fontWeight: '900', paddingVertical: 0 },
    descriptionInput: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1.5,
      color: colors.text,
      fontSize: 15,
      fontWeight: '800',
      lineHeight: 22,
      minHeight: 96,
      paddingHorizontal: 14,
      paddingTop: 12,
    },
    orangeRule: { backgroundColor: rt.color.orange, height: 2, marginTop: 5, width: 60 },
    typeRow: { flexDirection: 'row', gap: 8 },
    typeActive: { alignItems: 'center', backgroundColor: rt.color.ink, borderRadius: 10, flex: 1, paddingVertical: 12 },
    type: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 10,
      borderWidth: 1.5,
      flex: 1,
      paddingVertical: 12,
    },
    typeActiveText: { color: rt.color.white, fontSize: 11, fontWeight: '900' },
    typeText: { color: colors.text, fontSize: 11, fontWeight: '900' },
    locationSearchRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 8,
    },
    locationInput: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1.5,
      color: colors.text,
      flex: 1,
      fontSize: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    searchBtn: {
      alignItems: 'center',
      backgroundColor: rt.color.orange,
      borderRadius: 12,
      height: 48,
      justifyContent: 'center',
      width: 48,
    },
    currentLocLink: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 5,
      marginBottom: 10,
      marginTop: 8,
    },
    currentLocText: { color: rt.color.orange, fontSize: 12, fontWeight: '800' },
    locationCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1.5,
      flexDirection: 'row',
      gap: 12,
      marginBottom: 8,
      padding: 14,
    },
    iconTile: { alignItems: 'center', backgroundColor: rt.color.orangeSoft, borderRadius: 10, height: 40, justifyContent: 'center', width: 40 },
    locationTitle: { color: colors.text, fontSize: 14, fontWeight: '900' },
    locationSub: { color: colors.text2, fontSize: 12, marginTop: 2 },
    mapCard: { borderColor: colors.line, borderRadius: 14, borderWidth: 1.5, height: 110, marginTop: 8, overflow: 'hidden' },
    twoCol: { flexDirection: 'row', gap: 10, marginTop: 16 },
    infoCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1.5,
      flexDirection: 'row',
      gap: 10,
      padding: 14,
    },
    infoTitle: { color: colors.text, fontSize: 14, fontWeight: '900' },
    infoSub: { color: colors.text3, fontSize: 11 },
    pickerWrap: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1.5,
      marginTop: 10,
      overflow: 'hidden',
    },
    iosPicker: { height: 180 },
    pickerDone: {
      alignItems: 'center',
      borderTopColor: colors.line,
      borderTopWidth: 1,
      paddingVertical: 12,
    },
    pickerDoneText: { color: rt.color.orange, fontSize: 15, fontWeight: '900' },
    distanceCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1.5,
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    distanceInput: { color: colors.text, flex: 1, fontSize: 22, fontWeight: '900' },
    distanceUnit: { color: colors.text3, fontSize: 13, fontWeight: '700' },
    paceCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1.5, padding: 14 },
    paceHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 13 },
    paceValue: { color: rt.color.orange, fontSize: 22, fontWeight: '900' },
    paceUnit: { color: colors.text3, fontSize: 11 },
    paceRow: { flexDirection: 'row', gap: 6 },
    paceOption: {
      alignItems: 'center',
      borderColor: colors.line,
      borderRadius: 8,
      borderWidth: 1.5,
      flex: 1,
      paddingVertical: 8,
    },
    paceOptionActive: { backgroundColor: rt.color.ink, borderColor: rt.color.ink },
    sliderLabel: { color: colors.text3, fontSize: 10, fontWeight: '800' },
    sliderLabelActive: { color: rt.color.white },
    capacityCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1.5,
      flexDirection: 'row',
      gap: 14,
      padding: 14,
    },
    capacity: { color: colors.text, fontSize: 22, fontWeight: '900' },
    stepperLight: { alignItems: 'center', borderColor: colors.line, borderRadius: 8, borderWidth: 1.5, height: 32, justifyContent: 'center', width: 32 },
    stepperDark: { alignItems: 'center', backgroundColor: rt.color.ink, borderRadius: 8, height: 32, justifyContent: 'center', width: 32 },
    stepperText: { color: colors.text2, fontSize: 18 },
    stepperDarkText: { color: rt.color.white, fontSize: 18 },
    fixedCta: {
      backgroundColor: colors.surface,
      borderTopColor: colors.line,
      borderTopWidth: 1,
      bottom: 0,
      left: 0,
      paddingBottom: 28,
      paddingHorizontal: 18,
      paddingTop: 14,
      position: 'absolute',
      right: 0,
    },
  });
}
