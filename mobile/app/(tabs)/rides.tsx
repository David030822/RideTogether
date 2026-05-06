import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip, Display, Label, PhotoBlock, rides, rt } from '@/components/ridetogether-ui';

export default function MyRidesScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Label>Your schedule</Label>
          <Display size="medium">My rides.</Display>
        </View>
        <View style={styles.circleButton}>
          <MaterialIcons name="notifications-none" size={20} color={rt.color.text} />
        </View>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statsStripes}>
          {Array.from({ length: 8 }).map((_, index) => (
            <View key={index} style={styles.statsStripe} />
          ))}
        </View>
        <View>
          <Label color={rt.color.neon}>2026 season</Label>
          <View style={styles.statsRow}>
            <SeasonStat value="14" label="RIDES" />
            <SeasonStat value="847" unit="km" label="DISTANCE" />
            <SeasonStat value="32" label="BUDDIES" />
          </View>
        </View>
        <View style={styles.trophy}>
          <MaterialIcons name="emoji-events" size={28} color={rt.color.white} />
        </View>
      </View>

      <View style={styles.tabs}>
        <Text style={[styles.tab, styles.tabActive]}>Upcoming</Text>
        <Text style={styles.tab}>Hosting <Text style={styles.tabBadge}>2</Text></Text>
        <Text style={styles.tab}>Past</Text>
      </View>

      <View style={styles.timeline}>
        {[
          { day: 'WED', date: '15', ride: rides[0], status: 'JOINED' },
          { day: 'SAT', date: '18', ride: rides[2], status: 'JOINED' },
          { day: 'SUN', date: '26', ride: rides[3], status: 'HOSTING' },
        ].map((item, index) => (
          <View key={item.ride.title} style={styles.timelineRow}>
            <View style={[styles.dateBox, index === 0 && styles.dateBoxActive]}>
              <Text style={[styles.dateNum, index === 0 && styles.dateActiveText]}>{item.date}</Text>
              <Text style={[styles.dateDay, index === 0 && styles.dateActiveSub]}>{item.day}</Text>
            </View>

            <Pressable onPress={() => router.push('/ride-detail')} style={styles.timelineCard}>
              <View style={styles.thumb}>
                <PhotoBlock seed={item.ride.seed} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.badges}>
                  <Chip tone={item.status === 'HOSTING' ? 'orange' : 'line'} style={styles.tinyChip}>
                    {item.status}
                  </Chip>
                  <Chip style={styles.tinyChip}>{item.ride.type}</Chip>
                </View>
                <Text style={styles.rideTitle}>{item.ride.title}</Text>
                <Text style={styles.rideMeta}>{item.ride.time} / {item.ride.km} km / {item.ride.joined}/{item.ride.cap}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={rt.color.text3} />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function SeasonStat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <View>
      <Text style={styles.seasonValue}>
        {value}
        {unit ? <Text style={styles.seasonUnit}>{unit}</Text> : null}
      </Text>
      <Text style={styles.seasonLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: rt.color.bg,
    flex: 1,
  },
  content: {
    paddingBottom: 28,
    paddingHorizontal: 18,
    paddingTop: 56,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  circleButton: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 999,
    borderWidth: 1.5,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  statsCard: {
    alignItems: 'center',
    backgroundColor: rt.color.ink,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    overflow: 'hidden',
    padding: 16,
    position: 'relative',
  },
  statsStripes: {
    flexDirection: 'row',
    gap: 8,
    height: 140,
    opacity: 0.08,
    position: 'absolute',
    right: -20,
    top: -20,
    transform: [{ rotate: '24deg' }],
    width: 110,
  },
  statsStripe: {
    backgroundColor: rt.color.white,
    width: 5,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 22,
    marginTop: 8,
  },
  seasonValue: {
    color: rt.color.white,
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 27,
  },
  seasonUnit: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 12,
  },
  seasonLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 3,
  },
  trophy: {
    alignItems: 'center',
    backgroundColor: rt.color.orange,
    borderRadius: 14,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  tabs: {
    borderBottomColor: rt.color.line,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 22,
    marginBottom: 16,
  },
  tab: {
    color: rt.color.text3,
    fontSize: 14,
    fontWeight: '900',
    paddingBottom: 10,
  },
  tabActive: {
    borderBottomColor: rt.color.orange,
    borderBottomWidth: 3,
    color: rt.color.text,
  },
  tabBadge: {
    backgroundColor: rt.color.orange,
    color: rt.color.white,
    fontSize: 10,
  },
  timeline: {
    gap: 18,
  },
  timelineRow: {
    alignItems: 'stretch',
    flexDirection: 'row',
    gap: 14,
  },
  dateBox: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 10,
    borderWidth: 1.5,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  dateBoxActive: {
    backgroundColor: rt.color.orange,
    borderColor: rt.color.orange,
  },
  dateNum: {
    color: rt.color.text,
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
  },
  dateDay: {
    color: rt.color.text3,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  dateActiveText: {
    color: rt.color.white,
  },
  dateActiveSub: {
    color: 'rgba(255,255,255,0.76)',
  },
  timelineCard: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  thumb: {
    borderRadius: 10,
    height: 48,
    overflow: 'hidden',
    width: 48,
  },
  badges: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  tinyChip: {
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  rideTitle: {
    color: rt.color.text,
    fontSize: 14,
    fontWeight: '900',
  },
  rideMeta: {
    color: rt.color.text2,
    fontSize: 11,
    marginTop: 2,
  },
});
