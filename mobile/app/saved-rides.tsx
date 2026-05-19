import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip, PhotoBlock, rt } from '@/components/ridetogether-ui';
import { getSavedRides } from '@/src/api/rides';
import { RtColors, useTheme } from '@/src/context/ThemeContext';
import type { Ride } from '@/src/types/ride';

export default function SavedRidesScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      getSavedRides()
        .then(setRides)
        .catch(() => setRides([]))
        .finally(() => setLoading(false));
    }, []),
  );

  return (
    <View style={styles.screen}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.circleButton}>
          <MaterialIcons name="chevron-left" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Saved rides</Text>
        <View style={styles.circleButtonGhost} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={rt.color.orange} />
        </View>
      ) : rides.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <MaterialIcons name="favorite-border" size={28} color={rt.color.orangeDeep} />
          </View>
          <Text style={styles.emptyTitle}>No saved rides yet</Text>
          <Text style={styles.emptySub}>Tap the heart on a ride to keep it here.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {rides.map((ride) => (
            <SavedRideRow key={ride._id} ride={ride} colors={colors} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function SavedRideRow({ ride, colors }: { ride: Ride; colors: RtColors }) {
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const today = new Date(ride.date).toDateString() === new Date().toDateString();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/ride-detail', params: { id: ride._id } })}
      style={({ pressed }) => [styles.rideRow, pressed && styles.rideRowPressed]}
    >
      <View style={styles.thumb}>
        <PhotoBlock seed={ride._id.charCodeAt(0) % 6} />
      </View>
      <View style={styles.rideBody}>
        <View style={styles.chips}>
          <Chip style={styles.tinyChip}>{ride.type}</Chip>
          {today ? <Text style={styles.liveText}>TODAY</Text> : null}
        </View>
        <Text style={styles.rideTitle} numberOfLines={1}>{ride.title}</Text>
        <Text style={styles.rideMeta} numberOfLines={1}>
          {ride.distanceKm ? `${ride.distanceKm} km` : '-'} / {formatTime(ride.date)} / {ride.participants.length + 1}
          {ride.maxRiders ? `/${ride.maxRiders}` : ''}
        </Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color={colors.text3} />
    </Pressable>
  );
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1, paddingTop: 56 },
    topRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 16,
      paddingHorizontal: 18,
    },
    topTitle: { color: colors.text, fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
    circleButton: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 999,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    circleButtonGhost: { height: 40, width: 40 },
    center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    list: { gap: 10, paddingBottom: 36, paddingHorizontal: 18 },
    empty: { alignItems: 'center', flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
    emptyIcon: {
      alignItems: 'center',
      backgroundColor: rt.color.orangeSoft,
      borderRadius: 999,
      height: 64,
      justifyContent: 'center',
      marginBottom: 16,
      width: 64,
    },
    emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
    emptySub: { color: colors.text2, fontSize: 13, marginTop: 6, textAlign: 'center' },
    rideRow: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 10,
      padding: 10,
    },
    rideRowPressed: { opacity: 0.85 },
    thumb: { borderRadius: 10, height: 48, overflow: 'hidden', width: 48 },
    rideBody: { flex: 1 },
    chips: { alignItems: 'center', flexDirection: 'row', gap: 5, marginBottom: 2 },
    tinyChip: { paddingHorizontal: 6, paddingVertical: 3 },
    liveText: { color: rt.color.neonDeep, fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
    rideTitle: { color: colors.text, fontSize: 13, fontWeight: '900' },
    rideMeta: { color: colors.text2, fontSize: 11, marginTop: 2 },
  });
}
