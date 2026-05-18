import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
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
import { rt } from '@/components/ridetogether-ui';
import { Bike, listBikes } from '@/src/api/bikes';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export default function BikesScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [bikes, setBikes] = useState<Bike[] | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      listBikes()
        .then((data) => setBikes(data))
        .catch(() => setBikes([]))
        .finally(() => setLoading(false));
    }, []),
  );

  return (
    <View style={styles.screen}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.circleButton}>
          <MaterialIcons name="chevron-left" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>My bikes</Text>
        <View style={styles.circleButton} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={rt.color.orange} />
        </View>
      ) : bikes && bikes.length > 0 ? (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {bikes.map((bike) => (
            <BikeCard key={bike._id} bike={bike} styles={styles} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <MaterialIcons name="pedal-bike" size={28} color={rt.color.orangeDeep} />
          </View>
          <Text style={styles.emptyTitle}>No bikes yet</Text>
          <Text style={styles.emptySub}>Add your first bike with the + button.</Text>
        </View>
      )}

      <Pressable
        onPress={() => router.push('/bike-new')}
        style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
      >
        <MaterialIcons name="add" size={28} color={rt.color.white} />
      </Pressable>
    </View>
  );
}

type BikesStyles = ReturnType<typeof makeStyles>;

function BikeCard({ bike, styles }: { bike: Bike; styles: BikesStyles }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/bike-detail', params: { id: bike._id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.cardImageWrap}>
        {bike.image ? (
          <Image source={{ uri: bike.image }} style={styles.cardImage} contentFit="cover" />
        ) : (
          <View style={[styles.cardImage, styles.cardImageFallback]}>
            <MaterialIcons name="pedal-bike" size={36} color={rt.color.orangeDeep} />
          </View>
        )}
        <View style={styles.cardTypeChip}>
          <Text style={styles.cardTypeText}>{bike.type.toUpperCase()}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>{bike.name}</Text>
        <Text style={styles.cardSub} numberOfLines={1}>
          {bike.brand} {bike.model}
        </Text>
        <View style={styles.metaRow}>
          {bike.frameMaterial ? <MetaChip label={bike.frameMaterial} styles={styles} /> : null}
          {bike.groupset ? <MetaChip label={bike.groupset} styles={styles} /> : null}
          {bike.weightKg != null ? <MetaChip label={`${bike.weightKg} kg`} styles={styles} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

function MetaChip({ label, styles }: { label: string; styles: BikesStyles }) {
  return (
    <View style={styles.metaChip}>
      <Text style={styles.metaChipText} numberOfLines={1}>{label}</Text>
    </View>
  );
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
    center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    list: { gap: 14, paddingBottom: 120, paddingHorizontal: 18 },
    empty: { alignItems: 'center', flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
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
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 18,
      borderWidth: 1,
      overflow: 'hidden',
    },
    cardImageWrap: { position: 'relative' },
    cardImage: { backgroundColor: colors.surface2, height: 160, width: '100%' },
    cardImageFallback: { alignItems: 'center', justifyContent: 'center' },
    cardTypeChip: {
      backgroundColor: colors.featureBg,
      borderRadius: 999,
      left: 12,
      paddingHorizontal: 10,
      paddingVertical: 4,
      position: 'absolute',
      top: 12,
    },
    cardTypeText: { color: rt.color.white, fontSize: 10, fontWeight: '900', letterSpacing: 0.6 },
    cardBody: { padding: 14 },
    cardTitle: { color: colors.text, fontSize: 16, fontWeight: '900' },
    cardSub: { color: colors.text2, fontSize: 12, marginTop: 4 },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
    metaChip: {
      backgroundColor: colors.surface2,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    metaChipText: { color: colors.text2, fontSize: 11, fontWeight: '800' },
    fab: {
      alignItems: 'center',
      backgroundColor: rt.color.orange,
      borderRadius: 999,
      bottom: 32,
      elevation: 6,
      height: 60,
      justifyContent: 'center',
      position: 'absolute',
      right: 22,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
      width: 60,
    },
  });
}
