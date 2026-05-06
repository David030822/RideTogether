import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Chip, MapPreview, PhotoBlock, rides, rt } from '@/components/ridetogether-ui';

export default function MapScreen() {
  return (
    <View style={styles.screen}>
      <MapPreview />

      <View style={styles.searchBar}>
        <Pressable onPress={() => router.back()} style={styles.circleButton}>
          <MaterialIcons name="chevron-left" size={22} color={rt.color.text} />
        </Pressable>
        <View style={styles.searchPill}>
          <MaterialIcons name="search" size={17} color={rt.color.text3} />
          <Text style={styles.searchText}>Berlin / 50 km radius</Text>
          <MaterialIcons name="tune" size={17} color={rt.color.orange} />
        </View>
      </View>

      <View style={styles.floatChips}>
        <Chip tone="ink">Today</Chip>
        <Chip tone="ink">Road</Chip>
        <Chip tone="ink">Gravel</Chip>
        <Chip tone="ink">20-30 km/h</Chip>
      </View>

      <View style={styles.recenter}>
        <MaterialIcons name="explore" size={22} color={rt.color.orange} />
      </View>

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetTitle}>26 rides</Text>
            <Text style={styles.sheetSub}>in this area</Text>
          </View>
          <Text onPress={() => router.push('/(tabs)/rides')} style={styles.sheetLink}>List view</Text>
        </View>
        <View style={styles.miniList}>
          {rides.slice(0, 2).map((ride) => (
            <Pressable key={ride.title} onPress={() => router.push('/ride-detail')} style={styles.miniRide}>
              <View style={styles.thumb}>
                <PhotoBlock seed={ride.seed} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.miniChips}>
                  <Chip style={styles.tinyChip}>{ride.type}</Chip>
                  {ride.live ? <Text style={styles.liveText}>LIVE</Text> : null}
                </View>
                <Text style={styles.miniTitle}>{ride.title}</Text>
                <Text style={styles.miniMeta}>{ride.km} km / {ride.time} / {ride.joined}/{ride.cap}</Text>
              </View>
              <Text style={styles.miniDistance}>
                {ride.distance}
                <Text style={styles.miniDistanceUnit}> km</Text>
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: rt.color.bg,
    flex: 1,
  },
  searchBar: {
    flexDirection: 'row',
    gap: 8,
    left: 16,
    position: 'absolute',
    right: 16,
    top: 56,
  },
  circleButton: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderRadius: 999,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  searchPill: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderRadius: 999,
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    height: 44,
    paddingHorizontal: 16,
  },
  searchText: {
    color: rt.color.text2,
    flex: 1,
    fontSize: 13,
  },
  floatChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    left: 16,
    position: 'absolute',
    right: 16,
    top: 112,
  },
  recenter: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderRadius: 999,
    bottom: 240,
    height: 44,
    justifyContent: 'center',
    position: 'absolute',
    right: 16,
    width: 44,
  },
  sheet: {
    backgroundColor: rt.color.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    bottom: 0,
    left: 0,
    paddingBottom: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    position: 'absolute',
    right: 0,
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: rt.color.lineStrong,
    borderRadius: 999,
    height: 5,
    marginBottom: 14,
    width: 40,
  },
  sheetHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    color: rt.color.text,
    fontSize: 24,
    fontWeight: '900',
  },
  sheetSub: {
    color: rt.color.text2,
    fontSize: 13,
  },
  sheetLink: {
    color: rt.color.orange,
    fontSize: 12,
    fontWeight: '900',
  },
  miniList: {
    gap: 10,
  },
  miniRide: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  thumb: {
    borderRadius: 12,
    height: 56,
    overflow: 'hidden',
    width: 56,
  },
  miniChips: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginBottom: 3,
  },
  tinyChip: {
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  liveText: {
    color: rt.color.neonDeep,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  miniTitle: {
    color: rt.color.text,
    fontSize: 14,
    fontWeight: '900',
  },
  miniMeta: {
    color: rt.color.text2,
    fontSize: 11,
    marginTop: 2,
  },
  miniDistance: {
    color: rt.color.orange,
    fontSize: 18,
    fontWeight: '900',
  },
  miniDistanceUnit: {
    color: rt.color.text3,
    fontSize: 10,
    fontWeight: '700',
  },
});
