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
import { Avatar, rt } from '@/components/ridetogether-ui';
import { getFriends } from '@/src/api/users';
import type { FriendSummary } from '@/src/api/users';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export default function FriendsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [friends, setFriends] = useState<FriendSummary[] | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      getFriends()
        .then(setFriends)
        .catch(() => setFriends([]))
        .finally(() => setLoading(false));
    }, []),
  );

  return (
    <View style={styles.screen}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.circleButton}>
          <MaterialIcons name="chevron-left" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Friends</Text>
        <View style={styles.circleButtonGhost} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={rt.color.orange} />
        </View>
      ) : friends && friends.length > 0 ? (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {friends.map((friend, index) => (
            <Pressable
              key={friend.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/buddy-profile', params: { id: friend.id } })}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              <Avatar size={52} initials={getInitials(friend.name)} seed={index + 2} />
              <View style={styles.cardBody}>
                <Text style={styles.name} numberOfLines={1}>{friend.name}</Text>
                <Text style={styles.handle} numberOfLines={1}>
                  {friend.username ? `@${friend.username}` : 'RideTogether rider'}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.text3} />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <MaterialIcons name="person-add-alt-1" size={28} color={rt.color.orangeDeep} />
          </View>
          <Text style={styles.emptyTitle}>No friends yet</Text>
          <Text style={styles.emptySub}>Accepted friend requests will appear here.</Text>
        </View>
      )}
    </View>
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
      padding: 12,
    },
    cardPressed: { opacity: 0.82 },
    cardBody: { flex: 1 },
    name: { color: colors.text, fontSize: 15, fontWeight: '900' },
    handle: { color: colors.text2, fontSize: 12, marginTop: 2 },
  });
}
