import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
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
import { completeRide, deleteRide, getRide, isRideSaved, joinRide, leaveRide, missRide, saveRide as saveRideApi, unsaveRide } from '@/src/api/rides';
import { useSession } from '@/src/context/AuthContext';
import { RtColors, useTheme } from '@/src/context/ThemeContext';
import type { Ride, RideUser } from '@/src/types/ride';

export default function RideDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useSession();
  const { colors } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const completePanelScrollRef = useRef<ScrollView>(null);
  const [ride, setRide] = useState<Ride | null>(null);
  const [saved, setSaved] = useState(false);
  const [savingRide, setSavingRide] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [submittingComplete, setSubmittingComplete] = useState(false);
  const [actualDist, setActualDist] = useState('');
  const [actualDurationMin, setActualDurationMin] = useState<number | null>(null);
  const [showDurationPicker, setShowDurationPicker] = useState(false);
  const [effort, setEffort] = useState(5);
  const [feeling, setFeeling] = useState(7);
  const [completionNotes, setCompletionNotes] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const myUserId = token ? parseUserId(token) : null;

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      setLoading(true);
      Promise.all([getRide(id), isRideSaved(id)])
        .then(([nextRide, nextSaved]) => {
          setRide(nextRide);
          setSaved(nextSaved);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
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
    setSubmittingComplete(true);
    try {
      const updated = await completeRide(id, {
        actualDistanceKm: parsedDist,
        actualDurationMin: actualDurationMin ?? undefined,
        effort,
        feeling,
        notes: completionNotes.trim() || undefined,
      });
      setRide(updated);
      setCompleting(false);
      setCompletionNotes('');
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

  async function handleToggleSaved() {
    if (!id || savingRide) return;
    const previous = saved;
    setSavingRide(true);
    setSaved(!previous);
    try {
      if (previous) {
        await unsaveRide(id);
      } else {
        await saveRideApi(id);
      }
    } catch {
      setSaved(previous);
    } finally {
      setSavingRide(false);
    }
  }

  function openRiderProfile(riderId?: string) {
    if (!riderId || riderId === myUserId) return;
    router.push({ pathname: '/buddy-profile', params: { id: riderId } });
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
  const completePanelMaxHeight = keyboardHeight > 0
    ? Math.max(300, windowHeight - keyboardHeight - 12)
    : undefined;
  const openCompletePanel = () => {
    setActualDist(ride.actualDistanceKm ? String(ride.actualDistanceKm) : ride.distanceKm ? String(ride.distanceKm) : '');
    setActualDurationMin(ride.actualDurationMin ?? ride.estimatedDurationMin ?? 90);
    setEffort(ride.effort ?? 5);
    setFeeling(ride.feeling ?? 7);
    setCompletionNotes(ride.completionNote ?? '');
    setCompleting(true);
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, completing && { paddingBottom: 560 }]}>
        <View style={styles.hero}>
          <PhotoBlock seed={ride._id.charCodeAt(0) % 6} label={rideDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()} />
          <View style={styles.heroOverlay} />
          <View style={styles.nav}>
            <IconButton icon="chevron-left" light onPress={() => router.back()} />
            <View style={styles.navActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={saved ? 'Remove from saved rides' : 'Save ride'}
                onPress={handleToggleSaved}
                disabled={savingRide}
                style={({ pressed }) => [styles.favoriteButton, pressed && { opacity: 0.75 }, savingRide && { opacity: 0.7 }]}
              >
                <MaterialIcons
                  name={saved ? 'favorite' : 'favorite-border'}
                  size={20}
                  color={saved ? rt.color.neon : rt.color.white}
                />
              </Pressable>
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
              {creator._id === myUserId ? (
                <View style={styles.hostRow}>
                  <Avatar size={48} seed={2} initials={creator.name?.slice(0, 2).toUpperCase() ?? '?'} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hostName}>{creator.name}</Text>
                    <Text style={styles.hostMeta}>{creator.email}</Text>
                  </View>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openRiderProfile(creator._id)}
                  style={({ pressed }) => [styles.hostRow, pressed && { opacity: 0.8 }]}
                >
                  <Avatar size={48} seed={2} initials={creator.name?.slice(0, 2).toUpperCase() ?? '?'} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hostName}>{creator.name}</Text>
                    <Text style={styles.hostMeta}>{creator.email}</Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={18} color={colors.text3} />
                </Pressable>
              )}
            </>
          )}

          {ride.description && (
            <>
              <Label style={styles.sectionLabel}>About this ride</Label>
              <View style={styles.descriptionCard}>
                <View style={styles.descriptionAccent} />
                <Text style={styles.description}>{ride.description}</Text>
              </View>
            </>
          )}

          <View style={styles.ridersHeader}>
            <Label>Riders / {totalRiders}{ride.maxRiders ? ` / ${ride.maxRiders}` : ''}</Label>
          </View>
          {participants.length > 0 && (
            <View style={styles.riderGrid}>
              {participants.slice(0, 6).map((p, i) => (
                p._id === myUserId ? (
                  <View key={p._id} style={styles.rider}>
                    <Avatar size={40} seed={i + 2} initials={p.name?.slice(0, 2).toUpperCase() ?? '?'} />
                    <Text style={styles.riderName}>{p.name?.split(' ')[0] ?? '?'}</Text>
                  </View>
                ) : (
                  <Pressable
                    key={p._id}
                    accessibilityRole="button"
                    onPress={() => openRiderProfile(p._id)}
                    style={({ pressed }) => [styles.rider, pressed && { opacity: 0.75 }]}
                  >
                    <Avatar size={40} seed={i + 2} initials={p.name?.slice(0, 2).toUpperCase() ?? '?'} />
                    <Text style={styles.riderName}>{p.name?.split(' ')[0] ?? '?'}</Text>
                  </Pressable>
                )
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
        <View
          style={[
            styles.fixedCta,
            styles.fixedCtaExpanded,
            keyboardHeight > 0 && {
              bottom: keyboardHeight,
              maxHeight: completePanelMaxHeight,
              paddingBottom: 14,
            },
          ]}
        >
          <ScrollView
            ref={completePanelScrollRef}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.completeSheetContent}
          >
            <Text style={styles.completePanelTitle}>Actual ride data</Text>
            <View style={styles.completePanelRow}>
              <View style={{ flex: 1 }}>
                <Label style={{ marginBottom: 6 }}>Distance (km)</Label>
                <TextInput
                  style={styles.completeInput}
                  placeholder={ride.distanceKm ? String(ride.distanceKm) : 'km'}
                  placeholderTextColor={colors.text3}
                  keyboardType="decimal-pad"
                  value={actualDist}
                  onChangeText={setActualDist}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Label style={{ marginBottom: 6 }}>Duration</Label>
                <Pressable style={styles.durationPickerButton} onPress={() => setShowDurationPicker(true)}>
                  <MaterialIcons name="timer" size={18} color={rt.color.orange} />
                  <Text style={styles.durationPickerValue}>{minsToHHMM(actualDurationMin ?? 0)}</Text>
                </Pressable>
              </View>
            </View>
            {showDurationPicker && (
              <View style={styles.completePickerWrap}>
                <DateTimePicker
                  value={durationToDate(actualDurationMin ?? ride.estimatedDurationMin ?? 90)}
                  mode="time"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  is24Hour
                  onChange={(event, selected) => {
                    if (Platform.OS === 'android') setShowDurationPicker(false);
                    handleDurationPickerChange(event, selected, setActualDurationMin, setShowDurationPicker);
                  }}
                  style={Platform.OS === 'ios' ? styles.completeIosPicker : undefined}
                  themeVariant="light"
                />
                {Platform.OS === 'ios' && (
                  <Pressable onPress={() => setShowDurationPicker(false)} style={styles.pickerDone}>
                    <Text style={styles.pickerDoneText}>Done</Text>
                  </Pressable>
                )}
              </View>
            )}
            <RatingSlider colors={colors} label="Effort" value={effort} onChange={setEffort} lowLabel="Easy" highLabel="Brutal" />
            <RatingSlider colors={colors} label="Feeling" value={feeling} onChange={setFeeling} lowLabel="Flat" highLabel="Strong" reverse />
            <Label style={{ marginBottom: 6, marginTop: 12 }}>
              {isCreator ? 'Private notes' : 'Feedback for the host'}
            </Label>
            <TextInput
              style={[styles.completeInput, styles.notesInput]}
              placeholder={isCreator ? 'Notes visible only to you' : 'Optional public feedback'}
              placeholderTextColor={colors.text3}
              value={completionNotes}
              onChangeText={setCompletionNotes}
              onFocus={() => {
                setTimeout(() => completePanelScrollRef.current?.scrollToEnd({ animated: true }), 120);
              }}
              multiline
              textAlignVertical="top"
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <GhostButton style={{ flex: 1 }} onPress={() => setCompleting(false)}>Cancel</GhostButton>
              <PrimaryButton style={{ flex: 1 }} onPress={handleComplete} disabled={submittingComplete}>
                {submittingComplete ? '…' : 'Confirm'}
              </PrimaryButton>
            </View>
          </ScrollView>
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
            <Label color={colors.text2}>Missed</Label>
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
                <PrimaryButton style={{ flex: 1 }} onPress={openCompletePanel}>Complete</PrimaryButton>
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
            <PrimaryButton style={{ flex: 1 }} onPress={openCompletePanel}>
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
    </KeyboardAvoidingView>
  );
}

function minsToHHMM(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function durationToDate(mins: number): Date {
  const date = new Date();
  date.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
  return date;
}

function handleDurationPickerChange(
  event: DateTimePickerEvent,
  selected: Date | undefined,
  setDuration: (mins: number) => void,
  setVisible: (visible: boolean) => void,
) {
  if (event.type === 'dismissed') {
    setVisible(false);
    return;
  }
  if (!selected) return;
  setDuration(selected.getHours() * 60 + selected.getMinutes());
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

function RatingSlider({
  colors,
  label,
  value,
  onChange,
  lowLabel,
  highLabel,
  reverse = false,
}: {
  colors: RtColors;
  label: string;
  value: number;
  onChange: (value: number) => void;
  lowLabel: string;
  highLabel: string;
  reverse?: boolean;
}) {
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const descriptor = ratingDescriptor(label, value);
  return (
    <View style={styles.ratingBlock}>
      <View style={styles.ratingHeader}>
        <Text style={styles.ratingTitle}>
          {label} <Text style={[styles.ratingDescriptor, { color: ratingColor(value, reverse) }]}>{descriptor}</Text>
        </Text>
        <Text style={[styles.ratingValue, { color: ratingColor(value, reverse) }]}>{value}/10</Text>
      </View>
      <View style={styles.ratingTrack}>
        {Array.from({ length: 10 }).map((_, index) => {
          const score = index + 1;
          const active = score <= value;
          return (
            <Pressable
              key={score}
              accessibilityRole="adjustable"
              onPress={() => onChange(score)}
              style={[
                styles.ratingSegment,
                { backgroundColor: active ? ratingColor(score, reverse) : colors.line },
              ]}
            />
          );
        })}
      </View>
      <View style={styles.ratingScale}>
        <Text style={styles.ratingScaleText}>{lowLabel}</Text>
        <Text style={styles.ratingScaleText}>{highLabel}</Text>
      </View>
    </View>
  );
}

function ratingColor(value: number, reverse = false): string {
  const palette = reverse
    ? ['#E5484D', '#EA6A2A', '#F5A524', '#8FBF26', '#39A96B']
    : ['#39A96B', '#8FBF26', '#F5A524', '#EA6A2A', '#E5484D'];
  const index = Math.min(palette.length - 1, Math.max(0, Math.floor((value - 1) / 2)));
  return palette[index];
}

function ratingDescriptor(label: string, value: number): string {
  const bucket = Math.min(4, Math.max(0, Math.floor((value - 1) / 2)));
  if (label === 'Feeling') {
    return ['Empty', 'Heavy', 'Okay', 'Strong', 'Flying'][bucket];
  }
  return ['Easy', 'Steady', 'Working', 'Hard', 'Brutal'][bucket];
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
    center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    errorText: { color: colors.text2, fontSize: 16 },
    content: { paddingBottom: 112 },
    hero: { height: 320, position: 'relative' },
    heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,11,12,0.28)' },
    nav: { flexDirection: 'row', justifyContent: 'space-between', left: 16, position: 'absolute', right: 16, top: 56 },
    navActions: { flexDirection: 'row', gap: 8 },
    favoriteButton: { alignItems: 'center', backgroundColor: 'rgba(11,11,12,0.5)', borderRadius: 999, height: 36, justifyContent: 'center', width: 36 },
    deleteButton: { alignItems: 'center', backgroundColor: 'rgba(229,72,77,0.75)', borderRadius: 999, height: 36, justifyContent: 'center', width: 36 },
    heroText: { bottom: 18, left: 18, position: 'absolute', right: 18 },
    badges: { flexDirection: 'row', gap: 6, marginBottom: 10 },
    title: { color: rt.color.white, fontSize: 36, fontWeight: '900', lineHeight: 40 },
    heroLocation: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 14 },
    heroLocationText: { color: 'rgba(255,255,255,0.86)', fontSize: 13 },
    statsStrip: { backgroundColor: colors.surface, borderBottomColor: colors.line, borderBottomWidth: 1, flexDirection: 'row' },
    body: { padding: 18 },
    timeCard: { alignItems: 'center', backgroundColor: colors.featureBg, borderRadius: 18, flexDirection: 'row', justifyContent: 'space-between', padding: 18 },
    countdown: { color: rt.color.white, fontSize: 30, fontWeight: '900', lineHeight: 34, marginTop: 4 },
    timeMeta: { color: 'rgba(255,255,255,0.66)', fontSize: 12, marginTop: 4 },
    dateTile: { alignItems: 'center', backgroundColor: rt.color.orange, borderRadius: 12, height: 56, justifyContent: 'center', width: 56 },
    dateDay: { color: rt.color.white, fontSize: 9, fontWeight: '900', letterSpacing: 0.7 },
    dateNum: { color: rt.color.white, fontSize: 22, fontWeight: '900' },
    sectionLabel: { marginBottom: 10, marginTop: 24 },
    hostRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
    hostName: { color: colors.text, fontSize: 15, fontWeight: '900' },
    hostMeta: { color: colors.text2, fontSize: 12, marginTop: 2 },
    descriptionCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 12,
      overflow: 'hidden',
      padding: 14,
    },
    descriptionAccent: {
      backgroundColor: rt.color.orange,
      borderRadius: 999,
      width: 4,
    },
    description: {
      color: colors.text,
      flex: 1,
      fontSize: 15,
      fontStyle: 'italic',
      fontWeight: '800',
      lineHeight: 23,
    },
    ridersHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 24 },
    riderGrid: { flexDirection: 'row', justifyContent: 'space-between' },
    rider: { alignItems: 'center', gap: 4 },
    riderName: { color: colors.text2, fontSize: 10, fontWeight: '800' },
    progressTrack: { backgroundColor: colors.line, borderRadius: 999, height: 8, marginTop: 16, overflow: 'hidden' },
    progressFill: { backgroundColor: rt.color.orange, borderRadius: 999, height: '100%' },
    progressText: { color: colors.text2, fontSize: 11, marginTop: 7 },
    fixedCta: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderTopColor: colors.line,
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
    completeSheetContent: {
      paddingBottom: 2,
    },
    spots: { color: colors.text, fontSize: 22, fontWeight: '900' },
    spotsSub: { color: colors.text2, fontSize: 12, fontWeight: '500' },
    durationMeta: { color: rt.color.neon, fontSize: 11, fontWeight: '800', marginTop: 4 },
    completePanelTitle: { color: colors.text, fontSize: 13, fontWeight: '900', marginBottom: 10 },
    completePanelRow: { flexDirection: 'row', gap: 10 },
    completeInput: {
      backgroundColor: colors.bg,
      borderColor: colors.line,
      borderRadius: 10,
      borderWidth: 1.5,
      color: colors.text,
      fontSize: 16,
      fontWeight: '800',
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    durationPickerButton: {
      alignItems: 'center',
      backgroundColor: colors.bg,
      borderColor: colors.line,
      borderRadius: 10,
      borderWidth: 1.5,
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    durationPickerValue: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '900',
    },
    completePickerWrap: {
      backgroundColor: colors.bg,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1,
      marginTop: 10,
      overflow: 'hidden',
    },
    completeIosPicker: { height: 136 },
    pickerDone: {
      alignItems: 'center',
      borderTopColor: colors.line,
      borderTopWidth: 1,
      paddingVertical: 10,
    },
    pickerDoneText: { color: rt.color.orange, fontSize: 14, fontWeight: '900' },
    ratingBlock: { marginTop: 12 },
    ratingHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 7,
    },
    ratingTitle: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '900',
      textTransform: 'uppercase',
    },
    ratingDescriptor: {
      fontSize: 13,
      fontStyle: 'italic',
      fontWeight: '900',
      textTransform: 'none',
    },
    ratingValue: { fontSize: 14, fontWeight: '900' },
    ratingTrack: { flexDirection: 'row', gap: 4 },
    ratingSegment: {
      borderRadius: 999,
      flex: 1,
      height: 12,
    },
    ratingScale: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 5,
    },
    ratingScaleText: { color: colors.text3, fontSize: 10, fontWeight: '800' },
    notesInput: {
      minHeight: 72,
      paddingTop: 10,
    },
    missButton: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 999,
      borderWidth: 1.5,
      flex: 1,
      height: 52,
      justifyContent: 'center',
    },
    missButtonText: { color: colors.text2, fontSize: 13, fontWeight: '900' },
  });
}
