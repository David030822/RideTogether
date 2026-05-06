import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Avatar,
  Chip,
  IconButton,
  Label,
  LiveBadge,
  PhotoBlock,
  PrimaryButton,
  StatTile,
  rt,
} from '@/components/ridetogether-ui';

export default function RideDetailScreen() {
  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <PhotoBlock seed={0} label="DOLOMITES / 06:42" />
          <View style={styles.heroOverlay} />
          <View style={styles.nav}>
            <IconButton icon="chevron-left" light onPress={() => router.back()} />
            <View style={styles.navActions}>
              <IconButton icon="ios-share" light />
              <IconButton icon="favorite-border" light />
            </View>
          </View>
          <View style={styles.heroText}>
            <View style={styles.badges}>
              <LiveBadge>FILLING FAST</LiveBadge>
              <Chip tone="ink">Gravel</Chip>
            </View>
            <Text style={styles.title}>Sunrise gravel push</Text>
            <View style={styles.heroLocation}>
              <MaterialIcons name="place" size={15} color="rgba(255,255,255,0.86)" />
              <Text style={styles.heroLocationText}>Berliner Forst / 2.4 km from you</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsStrip}>
          <StatTile value="68" unit="km" label="Distance" />
          <StatTile value="420" unit="m" label="Elevation" />
          <StatTile value="24-28" unit="" label="Pace" />
          <StatTile value="2:45" unit="h" label="Duration" />
        </View>

        <View style={styles.body}>
          <View style={styles.timeCard}>
            <View>
              <Label color={rt.color.neon}>Starts in</Label>
              <Text style={styles.countdown}>4h 12m</Text>
              <Text style={styles.timeMeta}>Wed / 06:00 / Brandenburger Tor</Text>
            </View>
            <View style={styles.dateTile}>
              <Text style={styles.dateDay}>WED</Text>
              <Text style={styles.dateNum}>15</Text>
            </View>
          </View>

          <Label style={styles.sectionLabel}>Host</Label>
          <View style={styles.hostRow}>
            <Avatar size={48} seed={2} initials="MK" />
            <View style={{ flex: 1 }}>
              <View style={styles.hostNameRow}>
                <Text style={styles.hostName}>Mira K.</Text>
                <MaterialIcons name="workspace-premium" size={16} color={rt.color.orange} />
              </View>
              <Text style={styles.hostMeta}>4.9 rating / 47 rides hosted</Text>
            </View>
            <View style={styles.messageButton}>
              <Text style={styles.messageText}>Message</Text>
            </View>
          </View>

          <Label style={styles.sectionLabel}>About this ride</Label>
          <Text style={styles.description}>
            Pre-work gravel session through Grunewald with a cafe stop at Schlachtensee.
            Steady pace, no drops. Lights required.
          </Text>

          <View style={styles.ridersHeader}>
            <Label>Riders / 7 / 12</Label>
            <Text style={styles.orangeLink}>View all</Text>
          </View>
          <View style={styles.riderGrid}>
            {['Mira', 'Jan', 'Tom', 'Sara', 'Dee', 'Eli'].map((name, index) => (
              <View key={name} style={styles.rider}>
                <Avatar size={40} seed={index + 2} initials={name.slice(0, 2).toUpperCase()} />
                <Text style={styles.riderName}>{name}</Text>
              </View>
            ))}
          </View>
          <View style={styles.progressTrack}>
            <View style={styles.progressFill} />
          </View>
          <Text style={styles.progressText}>5 spots left / closes 1 hour before start</Text>
        </View>
      </ScrollView>

      <View style={styles.fixedCta}>
        <View style={{ flex: 1 }}>
          <Label>Free to join</Label>
          <Text style={styles.spots}>5 <Text style={styles.spotsSub}>spots left</Text></Text>
        </View>
        <PrimaryButton style={{ flex: 1.3 }}>Join ride</PrimaryButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: rt.color.bg,
    flex: 1,
  },
  content: {
    paddingBottom: 112,
  },
  hero: {
    height: 320,
    position: 'relative',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11,11,12,0.28)',
  },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: 16,
    position: 'absolute',
    right: 16,
    top: 56,
  },
  navActions: {
    flexDirection: 'row',
    gap: 8,
  },
  heroText: {
    bottom: 18,
    left: 18,
    position: 'absolute',
    right: 18,
  },
  badges: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  title: {
    color: rt.color.white,
    fontSize: 40,
    fontWeight: '900',
    lineHeight: 42,
  },
  heroLocation: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  heroLocationText: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 13,
  },
  statsStrip: {
    backgroundColor: rt.color.surface,
    borderBottomColor: rt.color.line,
    borderBottomWidth: 1,
    flexDirection: 'row',
  },
  body: {
    padding: 18,
  },
  timeCard: {
    alignItems: 'center',
    backgroundColor: rt.color.ink,
    borderRadius: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 18,
  },
  countdown: {
    color: rt.color.white,
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 34,
    marginTop: 4,
  },
  timeMeta: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 12,
    marginTop: 4,
  },
  dateTile: {
    alignItems: 'center',
    backgroundColor: rt.color.orange,
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  dateDay: {
    color: rt.color.white,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  dateNum: {
    color: rt.color.white,
    fontSize: 22,
    fontWeight: '900',
  },
  sectionLabel: {
    marginBottom: 10,
    marginTop: 24,
  },
  hostRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  hostNameRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  hostName: {
    color: rt.color.text,
    fontSize: 15,
    fontWeight: '900',
  },
  hostMeta: {
    color: rt.color.text2,
    fontSize: 12,
    marginTop: 2,
  },
  messageButton: {
    borderColor: rt.color.lineStrong,
    borderRadius: 999,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  messageText: {
    color: rt.color.text,
    fontSize: 12,
    fontWeight: '900',
  },
  description: {
    color: rt.color.text,
    fontSize: 14,
    lineHeight: 22,
  },
  ridersHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 24,
  },
  orangeLink: {
    color: rt.color.orange,
    fontSize: 12,
    fontWeight: '900',
  },
  riderGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rider: {
    alignItems: 'center',
    gap: 4,
  },
  riderName: {
    color: rt.color.text2,
    fontSize: 10,
    fontWeight: '800',
  },
  progressTrack: {
    backgroundColor: rt.color.line,
    borderRadius: 999,
    height: 8,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: rt.color.orange,
    borderRadius: 999,
    height: '100%',
    width: '58%',
  },
  progressText: {
    color: rt.color.text2,
    fontSize: 11,
    marginTop: 7,
  },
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
  spots: {
    color: rt.color.text,
    fontSize: 22,
    fontWeight: '900',
  },
  spotsSub: {
    color: rt.color.text2,
    fontSize: 12,
    fontWeight: '500',
  },
});
