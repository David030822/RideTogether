import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip, Display, Label, MapPreview, PrimaryButton, rt } from '@/components/ridetogether-ui';

export default function CreateRideScreen() {
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.circleButton}>
            <MaterialIcons name="close" size={21} color={rt.color.text} />
          </Pressable>
          <Label color={rt.color.text}>New ride</Label>
          <View style={{ width: 42 }} />
        </View>

        <Display size="medium">Plan a ride.</Display>
        <Text style={styles.subcopy}>Set the pace and place. Riders nearby will see it instantly.</Text>

        <Label style={styles.fieldLabel}>Ride title</Label>
        <Text style={styles.bigInput}>Sunrise tempo loop</Text>
        <View style={styles.orangeRule} />

        <Label style={styles.fieldLabel}>Type</Label>
        <View style={styles.typeRow}>
          <View style={styles.typeActive}><Text style={styles.typeActiveText}>ROAD</Text></View>
          <View style={styles.type}><Text style={styles.typeText}>GRAVEL</Text></View>
          <View style={styles.type}><Text style={styles.typeText}>MTB</Text></View>
          <View style={styles.type}><Text style={styles.typeText}>CASUAL</Text></View>
        </View>

        <Label style={styles.fieldLabel}>Start / meeting point</Label>
        <View style={styles.locationCard}>
          <View style={styles.iconTile}>
            <MaterialIcons name="place" size={20} color={rt.color.orangeDeep} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationTitle}>Brandenburger Tor</Text>
            <Text style={styles.locationSub}>Pariser Platz, 10117 Berlin</Text>
          </View>
          <Text style={styles.changeText}>Change</Text>
        </View>
        <View style={styles.mapCard}>
          <MapPreview compact />
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Label style={styles.smallLabel}>Date</Label>
            <InfoCard icon="event" title="Wed 15" sub="tomorrow" />
          </View>
          <View style={{ flex: 1 }}>
            <Label style={styles.smallLabel}>Time</Label>
            <InfoCard icon="schedule" title="06:00" sub="sunrise" />
          </View>
        </View>

        <Label style={styles.fieldLabel}>Pace</Label>
        <View style={styles.paceCard}>
          <View style={styles.paceHeader}>
            <Text style={styles.paceValue}>24-28<Text style={styles.paceUnit}> km/h</Text></Text>
            <Chip tone="orange">Tempo</Chip>
          </View>
          <View style={styles.sliderTrack}>
            <View style={styles.sliderFill} />
            <View style={[styles.sliderKnob, { left: '38%' }]} />
            <View style={[styles.sliderKnob, { left: '68%' }]} />
          </View>
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabel}>SOCIAL</Text>
            <Text style={styles.sliderLabel}>STEADY</Text>
            <Text style={styles.sliderLabel}>TEMPO</Text>
            <Text style={styles.sliderLabel}>RACE</Text>
          </View>
        </View>

        <Label style={styles.fieldLabel}>Max riders</Label>
        <View style={styles.capacityCard}>
          <MaterialIcons name="groups" size={20} color={rt.color.text2} />
          <Text style={styles.capacity}>12</Text>
          <View style={{ flex: 1 }} />
          <View style={styles.stepperLight}><Text style={styles.stepperText}>-</Text></View>
          <View style={styles.stepperDark}><Text style={styles.stepperDarkText}>+</Text></View>
        </View>
      </ScrollView>

      <View style={styles.fixedCta}>
        <PrimaryButton onPress={() => router.push('/(tabs)/rides')}>Publish ride</PrimaryButton>
      </View>
    </View>
  );
}

function InfoCard({ icon, title, sub }: { icon: keyof typeof MaterialIcons.glyphMap; title: string; sub: string }) {
  return (
    <View style={styles.infoCard}>
      <MaterialIcons name={icon} size={19} color={rt.color.orange} />
      <View>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoSub}>{sub}</Text>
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
    paddingBottom: 120,
    paddingHorizontal: 18,
    paddingTop: 56,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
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
  subcopy: {
    color: rt.color.text2,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 24,
    marginTop: 6,
  },
  fieldLabel: {
    marginBottom: 8,
    marginTop: 22,
  },
  smallLabel: {
    marginBottom: 8,
  },
  bigInput: {
    color: rt.color.text,
    fontSize: 26,
    fontWeight: '900',
  },
  orangeRule: {
    backgroundColor: rt.color.orange,
    height: 2,
    marginTop: 5,
    width: 60,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeActive: {
    alignItems: 'center',
    backgroundColor: rt.color.ink,
    borderRadius: 10,
    flex: 1,
    paddingVertical: 12,
  },
  type: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 10,
    borderWidth: 1.5,
    flex: 1,
    paddingVertical: 12,
  },
  typeActiveText: {
    color: rt.color.white,
    fontSize: 11,
    fontWeight: '900',
  },
  typeText: {
    color: rt.color.text,
    fontSize: 11,
    fontWeight: '900',
  },
  locationCard: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  iconTile: {
    alignItems: 'center',
    backgroundColor: rt.color.orangeSoft,
    borderRadius: 10,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  locationTitle: {
    color: rt.color.text,
    fontSize: 14,
    fontWeight: '900',
  },
  locationSub: {
    color: rt.color.text2,
    fontSize: 12,
    marginTop: 2,
  },
  changeText: {
    color: rt.color.orange,
    fontSize: 12,
    fontWeight: '900',
  },
  mapCard: {
    borderColor: rt.color.line,
    borderRadius: 14,
    borderWidth: 1.5,
    height: 110,
    marginTop: 8,
    overflow: 'hidden',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  infoCard: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
  },
  infoTitle: {
    color: rt.color.text,
    fontSize: 14,
    fontWeight: '900',
  },
  infoSub: {
    color: rt.color.text3,
    fontSize: 11,
  },
  paceCard: {
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
  },
  paceHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  paceValue: {
    color: rt.color.orange,
    fontSize: 22,
    fontWeight: '900',
  },
  paceUnit: {
    color: rt.color.text3,
    fontSize: 11,
  },
  sliderTrack: {
    backgroundColor: rt.color.line,
    borderRadius: 999,
    height: 6,
    position: 'relative',
  },
  sliderFill: {
    backgroundColor: rt.color.orange,
    borderRadius: 999,
    height: '100%',
    left: '40%',
    position: 'absolute',
    right: '30%',
  },
  sliderKnob: {
    backgroundColor: rt.color.white,
    borderColor: rt.color.orange,
    borderRadius: 8,
    borderWidth: 3,
    height: 16,
    marginLeft: -8,
    position: 'absolute',
    top: -5,
    width: 16,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  sliderLabel: {
    color: rt.color.text3,
    fontSize: 10,
    fontWeight: '800',
  },
  capacityCard: {
    alignItems: 'center',
    backgroundColor: rt.color.surface,
    borderColor: rt.color.line,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 14,
    padding: 14,
  },
  capacity: {
    color: rt.color.text,
    fontSize: 22,
    fontWeight: '900',
  },
  stepperLight: {
    alignItems: 'center',
    borderColor: rt.color.line,
    borderRadius: 8,
    borderWidth: 1.5,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  stepperDark: {
    alignItems: 'center',
    backgroundColor: rt.color.ink,
    borderRadius: 8,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  stepperText: {
    color: rt.color.text2,
    fontSize: 18,
  },
  stepperDarkText: {
    color: rt.color.white,
    fontSize: 18,
  },
  fixedCta: {
    backgroundColor: rt.color.surface,
    borderTopColor: rt.color.line,
    borderTopWidth: 1,
    bottom: 0,
    left: 0,
    paddingBottom: 28,
    paddingHorizontal: 18,
    paddingTop: 14,
    position: 'absolute',
    right: 0,
  },
});
