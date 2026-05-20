import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Avatar, Chip, Label, StatTile, rt } from '@/components/ridetogether-ui';
import { acceptFriendRequest, getRideBuddy, getRiderProfile, sendFriendRequest } from '@/src/api/users';
import type { RideBuddy } from '@/src/api/users';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export default function BuddyProfileScreen() {
  const { id, source } = useLocalSearchParams<{ id: string; source?: string }>();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [buddy, setBuddy] = useState<RideBuddy | null>(null);
  const [loading, setLoading] = useState(true);
  const [friendActionLoading, setFriendActionLoading] = useState(false);
  const isBuddyProfile = source === 'buddy';
  const title = isBuddyProfile ? 'Ride buddy' : 'Rider profile';
  const chipLabel = isBuddyProfile ? 'Buddy' : 'Rider';

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const loadProfile = isBuddyProfile ? getRideBuddy : getRiderProfile;
    loadProfile(id)
      .then(setBuddy)
      .catch(() => setBuddy(null))
      .finally(() => setLoading(false));
  }, [id, isBuddyProfile]);

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator color={rt.color.orange} />
      </View>
    );
  }

  if (!buddy) {
    return (
      <View style={styles.screen}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} style={styles.circleButton}>
            <MaterialIcons name="chevron-left" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.topTitle}>{title}</Text>
          <View style={styles.circleButtonGhost} />
        </View>
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Rider not found</Text>
          <Text style={styles.emptySub}>This rider profile is not available.</Text>
        </View>
      </View>
    );
  }

  const initials = getInitials(buddy.name);
  const bikes = buddy.bikes?.length ? buddy.bikes : buddy.bike ? [buddy.bike] : [];
  const visibleDetails = [
    buddy.gender ? { label: 'Gender', value: formatGender(buddy.gender) } : null,
    buddy.heightCm != null ? { label: 'Height', value: `${buddy.heightCm} cm` } : null,
    buddy.weightKg != null ? { label: 'Weight', value: `${buddy.weightKg} kg` } : null,
    buddy.ftpWatts != null ? { label: 'FTP', value: `${buddy.ftpWatts} W` } : null,
    buddy.vo2Max != null ? { label: 'VO2 max', value: String(buddy.vo2Max) } : null,
  ].filter((item): item is { label: string; value: string } => item !== null);
  const friendAction = getFriendAction(buddy.friendshipStatus);

  async function handleFriendAction() {
    if (!buddy || friendAction.disabled || friendActionLoading) return;
    setFriendActionLoading(true);
    try {
      if (buddy.friendshipStatus === 'pending_received') {
        await acceptFriendRequest(buddy.id);
        setBuddy({ ...buddy, friendshipStatus: 'friends' });
      } else {
        const result = await sendFriendRequest(buddy.id);
        setBuddy({ ...buddy, friendshipStatus: result.status });
      }
    } catch {
      // keep current state if the request fails
    } finally {
      setFriendActionLoading(false);
    }
  }

  return (
    <ScrollView style={styles.screen} showsVerticalScrollIndicator={false}>
      <View style={styles.headerStrip}>
        <View style={styles.headerStripes}>
          {Array.from({ length: 10 }).map((_, index) => (
            <View key={index} style={styles.headerStripe} />
          ))}
        </View>
        <View style={styles.headerContent}>
          <Pressable onPress={() => router.back()} style={styles.headerButton}>
            <MaterialIcons name="chevron-left" size={22} color={rt.color.white} />
          </Pressable>
          <Label color="rgba(255,255,255,0.62)">{title}</Label>
          <View style={styles.headerButtonGhost} />
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.identityRow}>
          <Avatar size={88} initials={initials} seed={2} />
          <View style={styles.identityText}>
            <View style={styles.chips}>
              <Chip tone="neon">{chipLabel}</Chip>
            </View>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>{buddy.name}</Text>
              {!isBuddyProfile ? (
                <Pressable
                  onPress={handleFriendAction}
                  disabled={friendAction.disabled || friendActionLoading}
                  style={[
                    styles.friendButton,
                    friendAction.disabled && styles.friendButtonDisabled,
                  ]}
                >
                  <Text style={[styles.friendButtonText, friendAction.disabled && styles.friendButtonTextDisabled]}>
                    {friendActionLoading ? '...' : friendAction.label}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <Text style={styles.profileMeta} numberOfLines={1}>
              {buddy.username ? `@${buddy.username}` : 'RideTogether rider'}
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          {isBuddyProfile ? (
            <>
              <StatTile value={String(buddy.ridesTogether)} label="Rides together" />
              <StatTile value={String(buddy.kmTogether)} unit="km" label="Km together" />
            </>
          ) : (
            <>
              <StatTile value={String(buddy.totalKm)} unit="km" label="This season" />
              <StatTile value={String(buddy.rideCount)} label="Total rides" />
            </>
          )}
          <View style={styles.ageTile}>
            <Text style={styles.ageValue}>{buddy.age != null ? buddy.age : '-'}</Text>
            <Text style={styles.ageLabel}>Age</Text>
          </View>
        </View>

        {!buddy.publicProfile ? (
          <View style={styles.privateCard}>
            <MaterialIcons name="lock-outline" size={18} color={colors.text3} />
            <Text style={styles.privateText}>This rider keeps profile details and feedback private.</Text>
          </View>
        ) : visibleDetails.length > 0 ? (
          <>
            <Label style={styles.sectionLabel}>Details</Label>
            <View style={styles.detailsGrid}>
              {visibleDetails.map((detail) => (
                <View key={detail.label} style={styles.detailTile}>
                  <Text style={styles.detailValue}>{detail.value}</Text>
                  <Text style={styles.detailLabel}>{detail.label}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <Label style={styles.sectionLabel}>Bikes</Label>
        {bikes.length > 0 ? (
          <View style={styles.bikeList}>
            {bikes.map((bike) => (
              <View key={bike.id} style={styles.bikeCard}>
                {bike.image ? (
                  <Image source={{ uri: bike.image }} style={styles.bikeThumb} contentFit="cover" />
                ) : (
                  <View style={styles.bikeIcon}>
                    <MaterialIcons name="pedal-bike" size={24} color={rt.color.orangeDeep} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{bike.name}</Text>
                  <Text style={styles.cardSub} numberOfLines={1}>{bike.brand} {bike.model}</Text>
                </View>
                <Chip tone="orange">{bike.type.toUpperCase()}</Chip>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.bikeCard}>
            <View style={styles.bikeIcon}>
              <MaterialIcons name="pedal-bike" size={24} color={rt.color.orangeDeep} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>Bike not added</Text>
              <Text style={styles.cardSub} numberOfLines={1}>No bike listed</Text>
            </View>
          </View>
        )}

        {(buddy.feedbacks?.length ?? 0) > 0 && (
          <>
            <Label style={styles.sectionLabel}>Feedback</Label>
            <View style={styles.feedbackList}>
              {buddy.feedbacks.slice(0, 5).map((feedback) => (
                <View key={feedback.id} style={styles.feedbackCard}>
                  <View style={styles.feedbackHeader}>
                    <Text style={styles.feedbackAuthor}>{feedback.fromName}</Text>
                    <Text style={styles.feedbackRide} numberOfLines={1}>{feedback.rideTitle}</Text>
                  </View>
                  <Text style={styles.feedbackNote}>{feedback.note}</Text>
                  <View style={styles.feedbackScores}>
                    {feedback.effort != null ? <Chip tone="orange">Effort {feedback.effort}/10</Chip> : null}
                    {feedback.feeling != null ? <Chip tone="neon">Feeling {feedback.feeling}/10</Chip> : null}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </ScrollView>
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

function formatGender(gender: string): string {
  return gender.charAt(0).toUpperCase() + gender.slice(1);
}

function getFriendAction(status: RideBuddy['friendshipStatus']): { label: string; disabled: boolean } {
  switch (status) {
    case 'friends':
      return { label: 'Friends', disabled: true };
    case 'pending_sent':
      return { label: 'Pending', disabled: true };
    case 'pending_received':
      return { label: 'Accept', disabled: false };
    case 'none':
    default:
      return { label: 'Add friend', disabled: false };
  }
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
    loadingScreen: { alignItems: 'center', backgroundColor: colors.bg, flex: 1, justifyContent: 'center' },
    topRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingTop: 56,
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
    empty: { alignItems: 'center', flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
    emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
    emptySub: { color: colors.text2, fontSize: 13, marginTop: 6, textAlign: 'center' },
    headerStrip: {
      backgroundColor: colors.featureBg,
      height: 130,
      overflow: 'hidden',
      position: 'relative',
    },
    headerStripes: {
      flexDirection: 'row',
      gap: 9,
      height: 180,
      opacity: 0.16,
      position: 'absolute',
      right: -20,
      top: -26,
      transform: [{ rotate: '24deg' }],
      width: 160,
    },
    headerStripe: { backgroundColor: rt.color.orange, width: 5 },
    headerContent: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      left: 18,
      position: 'absolute',
      right: 18,
      top: 50,
    },
    headerButton: {
      alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.12)',
      borderRadius: 999,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    headerButtonGhost: { height: 40, width: 40 },
    content: { paddingBottom: 34, paddingHorizontal: 18 },
    identityRow: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      gap: 14,
      marginTop: -46,
    },
    identityText: { flex: 1, paddingBottom: 6, paddingTop: 32 },
    chips: { flexDirection: 'row', gap: 6, marginBottom: 5 },
    nameRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
    name: { color: colors.text, flex: 1, fontSize: 24, fontWeight: '900' },
    friendButton: {
      backgroundColor: rt.color.orange,
      borderRadius: 999,
      paddingHorizontal: 11,
      paddingVertical: 7,
    },
    friendButtonDisabled: { backgroundColor: colors.surface2 },
    friendButtonText: { color: rt.color.white, fontSize: 10, fontWeight: '900', letterSpacing: 0.4, textTransform: 'uppercase' },
    friendButtonTextDisabled: { color: colors.text2 },
    profileMeta: { color: colors.text2, fontSize: 12, marginTop: 2 },
    stats: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 16,
      borderWidth: 1,
      flexDirection: 'row',
      marginTop: 18,
      overflow: 'hidden',
    },
    ageTile: {
      alignItems: 'center',
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 6,
      paddingVertical: 14,
    },
    ageValue: { color: colors.text, fontSize: 21, fontWeight: '900', lineHeight: 24 },
    ageLabel: {
      color: colors.text3,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.7,
      marginTop: 5,
      textTransform: 'uppercase',
    },
    privateCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 10,
      marginTop: 12,
      padding: 12,
    },
    privateText: { color: colors.text2, flex: 1, fontSize: 12, fontWeight: '700', lineHeight: 17 },
    detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    detailTile: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1,
      minWidth: '31%',
      paddingHorizontal: 10,
      paddingVertical: 10,
    },
    detailValue: { color: colors.text, fontSize: 14, fontWeight: '900' },
    detailLabel: { color: colors.text3, fontSize: 9, fontWeight: '900', letterSpacing: 0.6, marginTop: 4, textTransform: 'uppercase' },
    sectionLabel: { marginBottom: 8, marginTop: 22 },
    bikeList: { gap: 8 },
    bikeCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 12,
      padding: 12,
    },
    bikeIcon: {
      alignItems: 'center',
      backgroundColor: rt.color.orangeSoft,
      borderRadius: 10,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    bikeThumb: { backgroundColor: colors.surface2, borderRadius: 10, height: 44, width: 56 },
    cardTitle: { color: colors.text, fontSize: 14, fontWeight: '900' },
    cardSub: { color: colors.text2, fontSize: 12, marginTop: 2 },
    feedbackList: { gap: 10 },
    feedbackCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      padding: 14,
    },
    feedbackHeader: { gap: 2, marginBottom: 8 },
    feedbackAuthor: { color: colors.text, fontSize: 14, fontWeight: '900' },
    feedbackRide: { color: colors.text3, fontSize: 11, fontWeight: '800' },
    feedbackNote: { color: colors.text, fontSize: 13, fontWeight: '700', lineHeight: 19 },
    feedbackScores: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  });
}
