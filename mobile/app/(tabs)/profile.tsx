import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { DarkToggle } from '@/components/DarkToggle';
import { Avatar, Chip, Label, Logo, StatTile, rt } from '@/components/ridetogether-ui';
import { Bike, listBikes } from '@/src/api/bikes';
import { getMyRides, getSavedRides } from '@/src/api/rides';
import { getFriends, getMe, getMyRideFeedbacks, getRideBuddies, updateMe, UserProfile } from '@/src/api/users';
import type { FriendSummary, RideFeedback } from '@/src/api/users';
import { useSession } from '@/src/context/AuthContext';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export default function ProfileScreen() {
  const { signOut } = useSession();
  const { colors, dark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [stats, setStats] = useState({ totalKm: 0, rideCount: 0, buddies: 0 });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [feedbacks, setFeedbacks] = useState<RideFeedback[]>([]);
  const [savedRideCount, setSavedRideCount] = useState(0);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getMe().then(setProfile).catch(() => {});
      listBikes().then(setBikes).catch(() => setBikes([]));
      getMyRides()
        .then(({ created, joined }) => {
          const all = [...created, ...joined];
          const completed = all.filter((r) => r.completed);
          const totalKm = completed.reduce((sum, r) => sum + (r.actualDistanceKm ?? r.distanceKm ?? 0), 0);
          setStats((current) => ({ ...current, totalKm: Math.round(totalKm), rideCount: completed.length }));
        })
        .catch(() => {});
      getRideBuddies()
        .then((buddies) => setStats((current) => ({ ...current, buddies: buddies.length })))
        .catch(() => {});
      getMyRideFeedbacks().then(setFeedbacks).catch(() => setFeedbacks([]));
      getSavedRides().then((rides) => setSavedRideCount(rides.length)).catch(() => setSavedRideCount(0));
      getFriends().then(setFriends).catch(() => setFriends([]));
    }, []),
  );

  const email = profile?.email ?? '';
  const name = profile?.name ?? '';
  const displayHandle = profile?.username ? `@${profile.username}` : name || email.split('@')[0] || '';
  const notificationsEnabled = profile?.notificationsEnabled ?? true;
  const publicProfile = profile?.publicProfile ?? true;

  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'RT';

  async function updateProfileSetting(patch: Partial<UserProfile>) {
    if (!profile) return;
    const previous = profile;
    setProfile({ ...profile, ...patch });
    try {
      const updated = await updateMe(patch);
      setProfile(updated);
    } catch {
      setProfile(previous);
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
          <Label color="rgba(255,255,255,0.56)">Profile</Label>
          <DarkToggle />
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.identityRow}>
          <Pressable
            onPress={() => router.push('/profile-detail')}
            style={styles.avatarPressable}
            hitSlop={6}
          >
            <Avatar size={88} initials={initials} seed={0} online />
          </Pressable>
          <View style={styles.identityText}>
            <View style={styles.chips}>
              <Chip tone="neon">Online</Chip>
            </View>
            <Text style={styles.name} numberOfLines={1}>{displayHandle}</Text>
            {email ? <Text style={styles.email} numberOfLines={1}>{email}</Text> : null}
          </View>
        </View>

        <View style={styles.stats}>
          <StatTile value={String(stats.totalKm)} unit="km" label="This season" />
          <StatTile value={String(stats.rideCount)} label="Total rides" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open ride buddies"
            onPress={() => router.push('/buddies')}
            style={({ pressed }) => [styles.buddyStatTile, pressed && styles.buddyStatTilePressed]}
          >
            <View style={styles.buddyStatIcon}>
              <MaterialIcons name="group" size={15} color={rt.color.orangeDeep} />
            </View>
            <Text style={styles.buddyStatValue}>{stats.buddies}</Text>
            <View style={styles.buddyStatLabelRow}>
              <Text style={styles.buddyStatLabel}>Ride buddies</Text>
              <MaterialIcons name="chevron-right" size={14} color={rt.color.orangeDeep} />
            </View>
          </Pressable>
        </View>

        {(profile?.ftpWatts != null || profile?.vo2Max != null) && (
          <View style={styles.performanceRow}>
            {profile.ftpWatts != null ? (
              <View style={styles.performanceTile}>
                <Text style={styles.performanceValue}>{profile.ftpWatts}</Text>
                <Text style={styles.performanceLabel}>FTP watts</Text>
              </View>
            ) : null}
            {profile.vo2Max != null ? (
              <View style={styles.performanceTile}>
                <Text style={styles.performanceValue}>{profile.vo2Max}</Text>
                <Text style={styles.performanceLabel}>VO2 max</Text>
              </View>
            ) : null}
          </View>
        )}

        <Label style={styles.sectionLabel}>My bikes</Label>
        <Pressable
          onPress={() => router.push('/bikes')}
          style={({ pressed }) => [styles.bikeCard, pressed && { opacity: 0.85 }]}
        >
          {bikes[0]?.image ? (
            <Image source={{ uri: bikes[0].image }} style={styles.bikeThumb} contentFit="cover" />
          ) : (
            <View style={styles.bikeIcon}>
              <MaterialIcons name="pedal-bike" size={24} color={rt.color.orangeDeep} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            {bikes.length === 0 ? (
              <>
                <Text style={styles.cardTitle}>No bikes yet</Text>
                <Text style={styles.cardSub}>Tap to add your first bike</Text>
              </>
            ) : (
              <>
                <Text style={styles.cardTitle} numberOfLines={1}>{bikes[0].name}</Text>
                <Text style={styles.cardSub} numberOfLines={1}>
                  {bikes[0].brand} {bikes[0].model}
                  {bikes.length > 1 ? ` · +${bikes.length - 1} more` : ''}
                </Text>
              </>
            )}
          </View>
          <MaterialIcons name="chevron-right" size={20} color={colors.text3} />
        </Pressable>

        <Label style={styles.sectionLabel}>Friends</Label>
        <Pressable
          onPress={() => router.push('/friends')}
          style={({ pressed }) => [styles.bikeCard, pressed && { opacity: 0.85 }]}
        >
          <View style={styles.friendIcon}>
            <MaterialIcons name="person-add-alt-1" size={23} color={rt.color.orangeDeep} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{friends.length === 0 ? 'No friends yet' : `${friends.length} friend${friends.length === 1 ? '' : 's'}`}</Text>
            <Text style={styles.cardSub} numberOfLines={1}>
              {friends.length === 0
                ? 'Accepted friend requests will show up here'
                : friends.slice(0, 2).map((friend) => friend.name).join(', ')}
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={20} color={colors.text3} />
        </Pressable>

        {feedbacks.length > 0 && (
          <>
            <Label style={styles.sectionLabel}>Feedback</Label>
            <View style={styles.feedbackList}>
              {feedbacks.slice(0, 3).map((feedback) => (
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

        <Label style={styles.sectionLabel}>Settings</Label>
        <View style={styles.settingsList}>
          <SettingsRow
            colors={colors}
            icon="notifications-none"
            title="Notifications"
            sub={notificationsEnabled ? 'Ride reminders, messages' : undefined}
            switchValue={notificationsEnabled}
            onSwitch={(value) => updateProfileSetting({ notificationsEnabled: value })}
          />
          <SettingsRow
            colors={colors}
            icon="lock-outline"
            title="Privacy and visibility"
            sub={publicProfile ? 'Public profile' : 'Private profile'}
            onPress={() => setPrivacyOpen(true)}
          />
          <SettingsRow
            colors={colors}
            icon="favorite-border"
            title="Saved rides"
            sub={`${savedRideCount} saved`}
            onPress={() => router.push('/saved-rides')}
          />
          <SettingsRow colors={colors} icon="emoji-events" title="Achievements" sub="3 unlocked" badge="3 NEW" />
          <SettingsRow colors={colors} icon="logout" title="Log out" danger onPress={signOut} />
        </View>

        <View style={styles.footerMark}>
          <Logo size={14} light={dark} />
          <Text style={styles.version}>v1.0.0 / built in Berlin</Text>
        </View>
      </View>

      <Modal visible={privacyOpen} transparent animationType="fade" onRequestClose={() => setPrivacyOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Privacy</Text>
              <Pressable onPress={() => setPrivacyOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={20} color={colors.text3} />
              </Pressable>
            </View>
            <Text style={styles.modalCopy}>
              Public profiles can be opened by other riders and include selected profile data and public feedback.
            </Text>
            <View style={styles.privacyRows}>
              <PrivacySwitch
                colors={colors}
                label="Public profile"
                value={publicProfile}
                onValueChange={(value) => updateProfileSetting({ publicProfile: value })}
              />
              <PrivacySwitch
                colors={colors}
                label="Show age"
                value={profile?.showAge ?? true}
                disabled={!publicProfile}
                onValueChange={(value) => updateProfileSetting({ showAge: value })}
              />
              <PrivacySwitch
                colors={colors}
                label="Show gender"
                value={profile?.showGender ?? true}
                disabled={!publicProfile}
                onValueChange={(value) => updateProfileSetting({ showGender: value })}
              />
              <PrivacySwitch
                colors={colors}
                label="Show height"
                value={profile?.showHeight ?? true}
                disabled={!publicProfile}
                onValueChange={(value) => updateProfileSetting({ showHeight: value })}
              />
              <PrivacySwitch
                colors={colors}
                label="Show weight"
                value={profile?.showWeight ?? true}
                disabled={!publicProfile}
                onValueChange={(value) => updateProfileSetting({ showWeight: value })}
              />
              <PrivacySwitch
                colors={colors}
                label="Show FTP"
                value={profile?.showFtp ?? true}
                disabled={!publicProfile}
                onValueChange={(value) => updateProfileSetting({ showFtp: value })}
              />
              <PrivacySwitch
                colors={colors}
                label="Show VO2 max"
                value={profile?.showVo2Max ?? true}
                disabled={!publicProfile}
                onValueChange={(value) => updateProfileSetting({ showVo2Max: value })}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function SettingsRow({
  icon,
  title,
  sub,
  switchValue,
  onSwitch,
  badge,
  danger = false,
  onPress,
  colors,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  sub?: string;
  switchValue?: boolean;
  onSwitch?: (value: boolean) => void;
  badge?: string;
  danger?: boolean;
  onPress?: () => void;
  colors: RtColors;
}) {
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const handlePress = () => {
    if (onSwitch && switchValue != null) {
      onSwitch(!switchValue);
      return;
    }
    onPress?.();
  };
  return (
    <Pressable onPress={handlePress} style={({ pressed }) => [styles.settingsRow, pressed && { opacity: 0.75 }]}>
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <MaterialIcons name={icon} size={17} color={danger ? rt.color.danger : colors.text2} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, danger && { color: rt.color.danger }]}>{title}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {onSwitch && switchValue != null ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitch}
          trackColor={{ false: colors.lineStrong, true: rt.color.orange }}
          thumbColor={rt.color.white}
        />
      ) : badge ? (
        <Chip tone="neon">{badge}</Chip>
      ) : !danger ? (
        <MaterialIcons name="chevron-right" size={18} color={colors.text3} />
      ) : null}
    </Pressable>
  );
}

function PrivacySwitch({
  label,
  value,
  disabled = false,
  onValueChange,
  colors,
}: {
  label: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
  colors: RtColors;
}) {
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={[styles.privacyRow, disabled && styles.privacyRowDisabled]}>
      <Text style={styles.privacyLabel}>{label}</Text>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: colors.lineStrong, true: rt.color.orange }}
        thumbColor={rt.color.white}
      />
    </View>
  );
}

const makeStyles = (colors: RtColors) =>
  StyleSheet.create({
    screen: {
      backgroundColor: colors.bg,
      flex: 1,
    },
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
    headerStripe: {
      backgroundColor: rt.color.orange,
      width: 5,
    },
    headerContent: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      left: 18,
      position: 'absolute',
      right: 18,
      top: 56,
    },
    content: {
      paddingBottom: 28,
      paddingHorizontal: 18,
    },
    identityRow: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      gap: 14,
      marginTop: -46,
    },
    avatarPressable: {
      alignSelf: 'flex-end',
    },
    identityText: {
      flex: 1,
      paddingBottom: 6,
      paddingTop: 32,
    },
    chips: {
      flexDirection: 'row',
      gap: 6,
      marginBottom: 5,
    },
    name: {
      color: colors.text,
      fontSize: 24,
      fontWeight: '900',
    },
    email: {
      color: colors.text2,
      fontSize: 12,
      marginTop: 2,
    },
    stats: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 16,
      borderWidth: 1,
      flexDirection: 'row',
      marginTop: 18,
      overflow: 'hidden',
    },
    buddyStatTile: {
      alignItems: 'center',
      backgroundColor: rt.color.orangeSoft,
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 6,
      paddingVertical: 10,
    },
    buddyStatTilePressed: {
      opacity: 0.82,
    },
    buddyStatIcon: {
      alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.6)',
      borderRadius: 999,
      height: 24,
      justifyContent: 'center',
      marginBottom: 3,
      width: 24,
    },
    buddyStatValue: {
      color: rt.color.ink,
      fontSize: 21,
      fontWeight: '900',
      lineHeight: 24,
    },
    buddyStatLabelRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 5,
    },
    buddyStatLabel: {
      color: rt.color.orangeDeep,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.7,
      textTransform: 'uppercase',
    },
    performanceRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 10,
    },
    performanceTile: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1,
      flex: 1,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    performanceValue: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '900',
    },
    performanceLabel: {
      color: colors.text3,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.6,
      marginTop: 3,
      textTransform: 'uppercase',
    },
    sectionLabel: {
      marginBottom: 8,
      marginTop: 22,
    },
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
    friendIcon: {
      alignItems: 'center',
      backgroundColor: rt.color.neonSoft,
      borderRadius: 10,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    bikeThumb: {
      backgroundColor: colors.surface2,
      borderRadius: 10,
      height: 44,
      width: 56,
    },
    cardTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '900',
    },
    cardSub: {
      color: colors.text2,
      fontSize: 12,
      marginTop: 2,
    },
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
    settingsList: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 14,
      borderWidth: 1,
      overflow: 'hidden',
    },
    settingsRow: {
      alignItems: 'center',
      borderBottomColor: colors.line,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    rowIcon: {
      alignItems: 'center',
      backgroundColor: colors.surface2,
      borderRadius: 8,
      height: 32,
      justifyContent: 'center',
      width: 32,
    },
    rowIconDanger: {
      backgroundColor: 'rgba(229,72,77,0.1)',
    },
    rowTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
    },
    rowSub: {
      color: colors.text3,
      fontSize: 11,
      marginTop: 2,
    },
    toggle: {
      backgroundColor: rt.color.orange,
      borderRadius: 999,
      height: 22,
      position: 'relative',
      width: 36,
    },
    toggleKnob: {
      backgroundColor: rt.color.white,
      borderRadius: 9,
      height: 18,
      position: 'absolute',
      right: 2,
      top: 2,
      width: 18,
    },
    modalBackdrop: {
      alignItems: 'center',
      backgroundColor: 'rgba(0,0,0,0.46)',
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 18,
    },
    modalCard: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 16,
      borderWidth: 1,
      padding: 18,
      width: '100%',
    },
    modalHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    modalTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '900',
    },
    modalCopy: {
      color: colors.text2,
      fontSize: 13,
      lineHeight: 19,
      marginBottom: 12,
    },
    privacyRows: {
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1,
      overflow: 'hidden',
    },
    privacyRow: {
      alignItems: 'center',
      borderBottomColor: colors.line,
      borderBottomWidth: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    privacyRowDisabled: {
      opacity: 0.45,
    },
    privacyLabel: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
    },
    footerMark: {
      alignItems: 'center',
      gap: 8,
      marginTop: 22,
    },
    version: {
      color: colors.text3,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
  });
