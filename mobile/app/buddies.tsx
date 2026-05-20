import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Avatar, Chip, rt } from '@/components/ridetogether-ui';
import { getRideBuddies } from '@/src/api/users';
import type { RideBuddy } from '@/src/api/users';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export default function BuddiesScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [buddies, setBuddies] = useState<RideBuddy[] | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      getRideBuddies()
        .then(setBuddies)
        .catch(() => setBuddies([]))
        .finally(() => setLoading(false));
    }, []),
  );

  return (
    <View style={styles.screen}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.circleButton}>
          <MaterialIcons name="chevron-left" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Ride buddies</Text>
        <View style={styles.circleButtonGhost} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={rt.color.orange} />
        </View>
      ) : buddies && buddies.length > 0 ? (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {buddies.map((buddy, index) => (
            <BuddyRow key={buddy.id} buddy={buddy} seed={index + 1} colors={colors} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <MaterialIcons name="group" size={28} color={rt.color.orangeDeep} />
          </View>
          <Text style={styles.emptyTitle}>No ride buddies yet</Text>
          <Text style={styles.emptySub}>Complete rides with other riders and they will show up here.</Text>
        </View>
      )}
    </View>
  );
}

function BuddyRow({ buddy, seed, colors }: { buddy: RideBuddy; seed: number; colors: RtColors }) {
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const initials = getInitials(buddy.name);
  const handle = buddy.username ? `@${buddy.username}` : buddy.bike ? `${buddy.bike.brand} ${buddy.bike.model}` : 'Ride buddy';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/buddy-profile', params: { id: buddy.id, source: 'buddy' } })}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <Avatar size={52} initials={initials} seed={seed} />
      <View style={styles.cardBody}>
        <Text style={styles.name} numberOfLines={1}>{buddy.name}</Text>
        <Text style={styles.handle} numberOfLines={1}>{handle}</Text>
        <View style={styles.metricRow}>
          <Chip tone="orange">{buddy.ridesTogether} rides</Chip>
          <Chip tone="line">{buddy.kmTogether} km</Chip>
        </View>
      </View>
      <MaterialIcons name="chevron-right" size={22} color={colors.text3} />
    </Pressable>
  );
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'RT';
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
    list: { gap: 12, paddingBottom: 36, paddingHorizontal: 18 },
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
    card: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 16,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 12,
      padding: 14,
    },
    cardPressed: { opacity: 0.85 },
    cardBody: { flex: 1 },
    name: { color: colors.text, fontSize: 16, fontWeight: '900' },
    handle: { color: colors.text2, fontSize: 12, fontWeight: '700', marginTop: 2 },
    metricRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 9 },
  });
}
