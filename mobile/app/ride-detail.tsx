import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Avatar,
  Chip,
  GhostButton,
  IconButton,
  Label,
  LiveBadge,
  PhotoBlock,
  PrimaryButton,
  StatTile,
  rt,
} from '@/components/ridetogether-ui';
import { completeRide, deleteRide, getRide, joinRide, leaveRide, missRide } from '@/src/api/rides';
import { useSession } from '@/src/context/AuthContext';
import type { Ride, RideUser } from '@/src/types/ride';

export default function RideDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useSession();
  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [submittingComplete, setSubmittingComplete] = useState(false);
  const [actualDist, setActualDist] = useState('');
  const [actualDur, setActualDur] = useState('');

  const myUserId = token ? parseUserId(token) : null;

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      setLoading(true);
      getRide(id).then(setRide).catch(() => {}).finally(() => setLoading(false));
    }, [id]),
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={rt.color.orange} size="large" />
      </View>
    );
  }

  if (!ride) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Ride not found.</Text>
      </View>
    );
  }

  const creator = typeof ride.creatorId === 'object' ? ride.creatorId as RideUser : null;
  const participants = (ride.participants as (RideUser | string)[]).filter(
    (p): p is RideUser => typeof p === 'object',
  );
  async function handleComplete() {
    if (!id) return;
    const parsedDist = actualDist ? parseFloat(actualDist) : undefined;
    if (actualDist && (isNaN(parsedDist!) || parsedDist! <= 0)) {
      Alert.alert('Invalid distance', 'Enter a positive number.'); return;
    }
    const parsedDur = actualDur ? parseHHMM(actualDur) : undefined;
    if (actualDur && parsedDur === null) {
      Alert.alert('Invalid duration', 'Use HH:MM format, e.g. 01:30'); return;
    }
    setSubmittingComplete(true);
    try {
      const updated = await completeRide(id, {
        actualDistanceKm: parsedDist,
        actualDurationMin: parsedDur ?? undefined,
      });
      setRide(updated);
      setCompleting(false);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Something went wrong.';
      Alert.alert('Error', String(msg));
    } finally {
      setSubmittingComplete(false);
    }
  }

  const isParticipant = myUserId
    ? ride.participants.some((p) => {
        const pid = typeof p === 'object' ? (p as RideUser)._id : p;
        return pid === myUserId;
      })
    : false;
  const isCreator = creator?._id === myUserId;
  const estimatedEnd = new Date(new Date(ride.date).getTime() + (ride.estimatedDurationMin ?? 0) * 60000);
  const canComplete = (isCreator || isParticipant) && !ride.completed && !ride.missed && new Date() >= estimatedEnd;
  // Host counts as the first rider; participants array excludes the host.
  const totalRiders = ride.participants.length + 1;
  const spotsLeft = ride.maxRiders ? Math.max(0, ride.maxRiders - totalRiders) : null;
  const isFull = ride.maxRiders ? totalRiders >= ride.maxRiders : false;
  const today = new Date(ride.date).toDateString() === new Date().toDateString();

  async function handleMissed() {
    if (!id) return;
    setJoining(true);
    try {
      const updated = await missRide(id);
      setRide(updated);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Something went wrong.';
      Alert.alert('Error', String(msg));
    } finally {
      setJoining(false);
    }
  }

  async function handleJoinLeave() {
    if (!id) return;
    setJoining(true);
    try {
      const updated = isParticipant ? await leaveRide(id) : await joinRide(id);
      setRide(updated);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Something went wrong.';
      Alert.alert('Error', String(msg));
    } finally {
      setJoining(false);
    }
  }

  function handleDelete() {
    if (!id) return;
    Alert.alert('Delete ride', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRide(id);
            router.replace('/(tabs)/rides');
          } catch (e: unknown) {
            const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Delete failed.';
            Alert.alert('Error', String(msg));
          }
        },
      },
    ]);
  }

  const rideDate = new Date(ride.date);
  const paceStr = ride.paceMinKph && ride.paceMaxKph ? `${ride.paceMinKph}–${ride.paceMaxKph}` : '—';

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, completing && { paddingBottom: 220 }]}>
        <View style={styles.hero}>
          <PhotoBlock seed={ride._id.charCodeAt(0) % 6} label={rideDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()} />
          <View style={styles.heroOverlay} />
          <View style={styles.nav}>
            <IconButton icon="chevron-left" light onPress={() => router.back()} />
            <View style={styles.navActions}>
              <IconButton icon="ios-share" light />
              {isCreator && (
                <Pressable onPress={handleDelete} style={styles.deleteButton}>
                  <MaterialIcons name="delete-outline" size={20} color={rt.color.white} />
                </Pressable>
              )}
            </View>
          </View>
          <View style={styles.heroText}>
            <View style={styles.badges}>
              {today && <LiveBadge>TODAY</LiveBadge>}
              {ride.completed && <LiveBadge>COMPLETED</LiveBadge>}
              {ride.missed && <Chip tone="ink">MISSED</Chip>}
              <Chip tone="ink">{ride.type}</Chip>
            </View>
            <Text style={styles.title}>{ride.title}</Text>
            {ride.locationName && (
              <View style={styles.heroLocation}>
                <MaterialIcons name="place" size={15} color="rgba(255,255,255,0.86)" />
                <Text style={styles.heroLocationText}>{ride.locationName}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.statsStrip}>
          <StatTile value={ride.distanceKm ? String(ride.distanceKm) : '—'} unit="km" label="Distance" />
          <StatTile value={paceStr} unit="" label="Pace" />
          <StatTile value={String(totalRiders)} unit={ride.maxRiders ? `/${ride.maxRiders}` : ''} label="Riders" />
          <StatTile value={formatTime(ride.date)} unit="" label="Start" />
        </View>

        <View style={styles.body}>
          <View style={styles.timeCard}>
            <View>
              <Label color={rt.color.neon}>
                {today ? 'Today' : formatDateLabel(ride.date)}
              </Label>
              <Text style={styles.countdown}>{formatTime(ride.date)}</Text>
              <Text style={styles.timeMeta}>{rideDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
              {(ride.estimatedDurationMin || ride.actualDurationMin) && (
                <Text style={styles.durationMeta}>
                  {ride.completed && ride.actualDurationMin
                    ? `Actual: ${minsToHHMM(ride.actualDurationMin)}`
                    : ride.estimatedDurationMin
                    ? `Est. ${minsToHHMM(ride.estimatedDurationMin)}`
                    : null}
                </Text>
              )}
            </View>
            <View style={styles.dateTile}>
              <Text style={styles.dateDay}>{rideDate.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}</Text>
              <Text style={styles.dateNum}>{rideDate.getDate()}</Text>
            </View>
          </View>

          {creator && (
            <>
              <Label style={styles.sectionLabel}>Host</Label>
              <View style={styles.hostRow}>
                <Avatar size={48} seed={2} initials={creator.name?.slice(0, 2).toUpperCase() ?? '?'} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.hostName}>{creator.name}</Text>
                  <Text style={styles.hostMeta}>{creator.email}</Text>
                </View>
              </View>
            </>
          )}

          {ride.description && (
            <>
              <Label style={styles.sectionLabel}>About this ride</Label>
              <Text style={styles.description}>{ride.description}</Text>
            </>
          )}

          <View style={styles.ridersHeader}>
            <Label>Riders / {totalRiders}{ride.maxRiders ? ` / ${ride.maxRiders}` : ''}</Label>
          </View>
          {participants.length > 0 && (
            <View style={styles.riderGrid}>
              {participants.slice(0, 6).map((p, i) => (
                <View key={p._id} style={styles.rider}>
                  <Avatar size={40} seed={i + 2} initials={p.name?.slice(0, 2).toUpperCase() ?? '?'} />
                  <Text style={styles.riderName}>{p.name?.split(' ')[0] ?? '?'}</Text>
                </View>
              ))}
            </View>
          )}

          {ride.maxRiders && (
            <>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.min(100, (totalRiders / ride.maxRiders) * 100)}%` }]} />
              </View>
              <Text style={styles.progressText}>
                {spotsLeft !== null && spotsLeft > 0 ? `${spotsLeft} spot${spotsLeft !== 1 ? 's' : ''} left` : 'Ride is full'}
              </Text>
            </>
          )}
        </View>
      </ScrollView>

      {completing ? (
        <View style={[styles.fixedCta, styles.fixedCtaExpanded]}>
          <Text style={styles.completePanelTitle}>Actual ride data</Text>
          <View style={styles.completePanelRow}>
            <View style={{ flex: 1 }}>
              <Label style={{ marginBottom: 6 }}>Distance (km)</Label>
              <TextInput
                style={styles.completeInput}
                placeholder={ride.distanceKm ? String(ride.distanceKm) : 'km'}
                placeholderTextColor={rt.color.text3}
                keyboardType="decimal-pad"
                value={actualDist}
                onChangeText={setActualDist}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Label style={{ marginBottom: 6 }}>Duration</Label>
              <TextInput
                style={styles.completeInput}
                placeholder={ride.estimatedDurationMin ? minsToHHMM(ride.estimatedDurationMin) : 'HH:MM'}
                placeholderTextColor={rt.color.text3}
                value={actualDur}
                onChangeText={(t) => setActualDur(formatDurationInput(t))}
                maxLength={5}
              />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <GhostButton style={{ flex: 1 }} onPress={() => setCompleting(false)}>Cancel</GhostButton>
            <PrimaryButton style={{ flex: 1 }} onPress={handleComplete} disabled={submittingComplete}>
              {submittingComplete ? '…' : 'Confirm'}
            </PrimaryButton>
          </View>
        </View>
      ) : ride.completed ? (
        <View style={styles.fixedCta}>
          <View style={{ flex: 1 }}>
            <Label color={rt.color.neon}>Completed</Label>
            <Text style={styles.spots}>
              {ride.avgSpeedKph
                ? <>{ride.avgSpeedKph} <Text style={styles.spotsSub}>km/h avg</Text></>
                : 'Done'}
            </Text>
          </View>
          {isCreator && (
            <PrimaryButton style={{ flex: 1.3 }} onPress={() => router.push({ pathname: '/edit-ride', params: { id: ride._id } })}>
              Edit ride
            </PrimaryButton>
          )}
        </View>
      ) : ride.missed ? (
        <View style={styles.fixedCta}>
          <View style={{ flex: 1 }}>
            <Label color={rt.color.text2}>Missed</Label>
            <Text style={styles.spots}>Skipped</Text>
          </View>
          {isCreator && (
            <PrimaryButton style={{ flex: 1.3 }} onPress={() => router.push({ pathname: '/edit-ride', params: { id: ride._id } })}>
              Edit ride
            </PrimaryButton>
          )}
        </View>
      ) : isCreator ? (
        <View style={styles.fixedCta}>
          <View style={{ flex: 1 }}>
            <Label color={rt.color.orange}>Hosting</Label>
            <Text style={styles.spots}>
              {totalRiders}
              {ride.maxRiders ? <Text style={styles.spotsSub}> / {ride.maxRiders} riders</Text> : <Text style={styles.spotsSub}> riders</Text>}
            </Text>
          </View>
          <View style={{ flex: 1.3, gap: 8 }}>
            {canComplete && (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <PrimaryButton style={{ flex: 1 }} onPress={() => setCompleting(true)}>Complete</PrimaryButton>
                <Pressable
                  onPress={handleMissed}
                  disabled={joining}
                  style={({ pressed }) => [styles.missButton, pressed && { opacity: 0.7 }, joining && { opacity: 0.6 }]}
                >
                  <Text style={styles.missButtonText}>Missed</Text>
                </Pressable>
              </View>
            )}
            <PrimaryButton dark={canComplete} onPress={() => router.push({ pathname: '/edit-ride', params: { id: ride._id } })}>
              Edit ride
            </PrimaryButton>
          </View>
        </View>
      ) : canComplete ? (
        <View style={styles.fixedCta}>
          <View style={{ flex: 1 }}>
            <Label color={rt.color.neon}>Ride ended</Label>
            <Text style={styles.spots}>
              Joined <Text style={styles.spotsSub}>· not marked</Text>
            </Text>
          </View>
          <View style={{ flex: 1.3, flexDirection: 'row', gap: 6 }}>
            <PrimaryButton style={{ flex: 1 }} onPress={() => setCompleting(true)}>
              Complete
            </PrimaryButton>
            <Pressable
              onPress={handleMissed}
              disabled={joining}
              style={({ pressed }) => [styles.missButton, pressed && { opacity: 0.7 }, joining && { opacity: 0.6 }]}
            >
              <Text style={styles.missButtonText}>Missed</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.fixedCta}>
          <View style={{ flex: 1 }}>
            <Label>{isFull && !isParticipant ? 'Ride full' : 'Free to join'}</Label>
            {spotsLeft !== null && (
              <Text style={styles.spots}>
                {spotsLeft} <Text style={styles.spotsSub}>spots left</Text>
              </Text>
            )}
          </View>
          <PrimaryButton
            style={{ flex: 1.3 }}
            onPress={handleJoinLeave}
            disabled={joining || (isFull && !isParticipant)}
          >
            {joining ? '…' : isParticipant ? 'Leave ride' : 'Join ride'}
          </PrimaryButton>
        </View>
      )}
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

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDateLabel(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.round((d.getTime() - now.getTime()) / 86400000);
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === 0) return 'Today';
  return d.toLocaleDateString('en-US', { weekday: 'long' });
}

function parseUserId(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.sub as string;
  } catch {
    return null;
  }
}

const styles = StyleSheet.create({
  screen: { backgroundColor: rt.color.bg, flex: 1 },
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  errorText: { color: rt.color.text2, fontSize: 16 },
  content: { paddingBottom: 112 },
  hero: { height: 320, position: 'relative' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,11,12,0.28)' },
  nav: { flexDirection: 'row', justifyContent: 'space-between', left: 16, position: 'absolute', right: 16, top: 56 },
  navActions: { flexDirection: 'row', gap: 8 },
  deleteButton: { alignItems: 'center', backgroundColor: 'rgba(229,72,77,0.75)', borderRadius: 999, height: 36, justifyContent: 'center', width: 36 },
  heroText: { bottom: 18, left: 18, position: 'absolute', right: 18 },
  badges: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  title: { color: rt.color.white, fontSize: 36, fontWeight: '900', lineHeight: 40 },
  heroLocation: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 14 },
  heroLocationText: { color: 'rgba(255,255,255,0.86)', fontSize: 13 },
  statsStrip: { backgroundColor: rt.color.surface, borderBottomColor: rt.color.line, borderBottomWidth: 1, flexDirection: 'row' },
  body: { padding: 18 },
  timeCard: { alignItems: 'center', backgroundColor: rt.color.ink, borderRadius: 18, flexDirection: 'row', justifyContent: 'space-between', padding: 18 },
  countdown: { color: rt.color.white, fontSize: 30, fontWeight: '900', lineHeight: 34, marginTop: 4 },
  timeMeta: { color: 'rgba(255,255,255,0.66)', fontSize: 12, marginTop: 4 },
  dateTile: { alignItems: 'center', backgroundColor: rt.color.orange, borderRadius: 12, height: 56, justifyContent: 'center', width: 56 },
  dateDay: { color: rt.color.white, fontSize: 9, fontWeight: '900', letterSpacing: 0.7 },
  dateNum: { color: rt.color.white, fontSize: 22, fontWeight: '900' },
  sectionLabel: { marginBottom: 10, marginTop: 24 },
  hostRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  hostName: { color: rt.color.text, fontSize: 15, fontWeight: '900' },
  hostMeta: { color: rt.color.text2, fontSize: 12, marginTop: 2 },
  description: { color: rt.color.text, fontSize: 14, lineHeight: 22 },
  ridersHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 24 },
  riderGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  rider: { alignItems: 'center', gap: 4 },
  riderName: { color: rt.color.text2, fontSize: 10, fontWeight: '800' },
  progressTrack: { backgroundColor: rt.color.line, borderRadius: 999, height: 8, marginTop: 16, overflow: 'hidden' },
  progressFill: { backgroundColor: rt.color.orange, borderRadius: 999, height: '100%' },
  progressText: { color: rt.color.text2, fontSize: 11, marginTop: 7 },
  fixedCta: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderTopColor: rt.color.line,
    borderTopWidth: 1,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    left: 0,
    paddingBottom: 28,
    paddingHorizontal: 18,
    paddingTop: 14,
    position: 'absolute',
    right: 0,
  },
  fixedCtaExpanded: {
    alignItems: 'stretch',
    flexDirection: 'column',
    gap: 0,
  },
  spots: { color: rt.color.text, fontSize: 22, fontWeight: '900' },
  spotsSub: { color: rt.color.text2, fontSize: 12, fontWeight: '500' },
  durationMeta: { color: rt.color.neon, fontSize: 11, fontWeight: '800', marginTop: 4 },
  completePanelTitle: { color: rt.color.text, fontSize: 13, fontWeight: '900', marginBottom: 10 },
  completePanelRow: { flexDirection: 'row', gap: 10 },
  completeInput: {
    backgroundColor: rt.color.bg,
    borderColor: rt.color.line,
    borderRadius: 10,
    borderWidth: 1.5,
    color: rt.color.text,
    fontSize: 16,
    fontWeight: '800',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  missButton: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 999,
    borderWidth: 1.5,
    flex: 1,
    height: 52,
    justifyContent: 'center',
  },
  missButtonText: { color: rt.color.text2, fontSize: 13, fontWeight: '900' },
});
