import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Avatar,
  Chip,
  Display,
  Field,
  Label,
  LiveBadge,
  RideCard,
  rides,
  rt,
} from '@/components/ridetogether-ui';

export default function DiscoveryScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.dateText}>TUESDAY / 14 MAY</Text>
          <View style={styles.locationRow}>
            <Text style={styles.location}>Berlin</Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color={rt.color.text} />
          </View>
        </View>
        <View style={styles.actionRow}>
          <Pressable style={styles.bellButton}>
            <MaterialIcons name="notifications-none" size={20} color={rt.color.text} />
            <View style={styles.notificationDot} />
          </Pressable>
          <Avatar size={40} seed={1} initials="AM" />
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroStripes}>
          {Array.from({ length: 9 }).map((_, index) => (
            <View key={index} style={styles.heroStripe} />
          ))}
        </View>
        <LiveBadge>3 LIVE</LiveBadge>
        <View style={styles.heroTitle}>
          <Display light>3 rides</Display>
          <Display light style={styles.heroMuted}>near you</Display>
          <Display style={styles.heroOrange}>today.</Display>
        </View>
        <View style={styles.heroFooter}>
          <Text style={styles.heroCopy}>
            Closest one starts in <Text style={styles.neonText}>4h 12m</Text> and is 2.4 km from you.
          </Text>
          <Pressable style={styles.heroButton}>
            <Text style={styles.heroButtonText}>See all</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.searchRow}>
        <View style={{ flex: 1 }}>
          <Field icon="search" placeholder="Search rides, riders, places" />
        </View>
        <Pressable style={styles.filterButton}>
          <MaterialIcons name="tune" size={20} color={rt.color.text} />
          <View style={styles.filterBadge}>
            <Text style={styles.filterBadgeText}>2</Text>
          </View>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip tone="ink">Within 50 km</Chip>
        <Chip tone="ink">Today</Chip>
        <Chip>Road</Chip>
        <Chip>Gravel</Chip>
        <Chip>Casual</Chip>
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Label color={rt.color.text}>Up next</Label>
        <Text style={styles.sectionLink}>All</Text>
      </View>

      <View style={styles.cards}>
        {rides.slice(0, 3).map((ride, index) => (
          <RideCard
            key={ride.title}
            ride={ride}
            large={index === 0}
            onPress={() => router.push('/ride-detail')}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: rt.color.bg,
    flex: 1,
  },
  content: {
    paddingBottom: 24,
    paddingHorizontal: 18,
    paddingTop: 56,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  dateText: {
    color: rt.color.text3,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  locationRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 2,
  },
  location: {
    color: rt.color.text,
    fontSize: 24,
    fontWeight: '900',
  },
  actionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  bellButton: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 999,
    borderWidth: 1.5,
    height: 40,
    justifyContent: 'center',
    position: 'relative',
    width: 40,
  },
  notificationDot: {
    backgroundColor: rt.color.orange,
    borderColor: rt.color.surface,
    borderRadius: 4,
    borderWidth: 2,
    height: 9,
    position: 'absolute',
    right: 9,
    top: 8,
    width: 9,
  },
  hero: {
    backgroundColor: rt.color.ink,
    borderRadius: 24,
    marginBottom: 18,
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
  heroStripe: {
    backgroundColor: rt.color.orange,
    width: 5,
  },
  heroTitle: {
    marginTop: 12,
  },
  heroMuted: {
    color: 'rgba(255,255,255,0.66)',
  },
  heroOrange: {
    color: rt.color.orange,
  },
  heroFooter: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    marginTop: 14,
  },
  heroCopy: {
    color: 'rgba(255,255,255,0.66)',
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  neonText: {
    color: rt.color.neon,
    fontWeight: '900',
  },
  heroButton: {
    backgroundColor: rt.color.orange,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  heroButtonText: {
    color: rt.color.white,
    fontSize: 13,
    fontWeight: '900',
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterButton: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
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
    borderColor: rt.color.bg,
    borderRadius: 9,
    borderWidth: 2,
    height: 18,
    justifyContent: 'center',
    position: 'absolute',
    right: -5,
    top: -5,
    width: 18,
  },
  filterBadgeText: {
    color: rt.color.white,
    fontSize: 9,
    fontWeight: '900',
  },
  chips: {
    gap: 8,
    paddingBottom: 16,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 2,
  },
  sectionLink: {
    color: rt.color.orange,
    fontSize: 12,
    fontWeight: '900',
  },
  cards: {
    gap: 14,
  },
});
