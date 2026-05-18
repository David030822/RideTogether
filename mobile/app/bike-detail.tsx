import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  BikeFormState,
  BikeSpecFields,
  buildBikePayload,
  pickBikeImage,
  validateBikeForm,
} from '@/components/BikeForm';
import { PrimaryButton, rt } from '@/components/ridetogether-ui';
import { Bike, deleteBike, getBike, updateBike } from '@/src/api/bikes';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export default function BikeDetailScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const [bike, setBike] = useState<Bike | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<BikeFormState | null>(null);

  useEffect(() => {
    if (!id) return;
    getBike(id)
      .then((b) => {
        setBike(b);
        setState(bikeToFormState(b));
      })
      .catch(() => Alert.alert('Error', 'Could not load bike.'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSave() {
    if (!id || !state) return;
    const error = validateBikeForm(state);
    if (error) {
      Alert.alert('Check the form', error);
      return;
    }
    setSaving(true);
    try {
      const updated = await updateBike(id, buildBikePayload(state));
      setBike(updated);
      setState(bikeToFormState(updated));
      router.back();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Could not save bike.';
      Alert.alert('Error', Array.isArray(msg) ? msg.join('\n') : String(msg));
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    if (!id) return;
    Alert.alert('Delete bike', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteBike(id);
            router.back();
          } catch (e: unknown) {
            const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Delete failed.';
            Alert.alert('Error', String(msg));
          }
        },
      },
    ]);
  }

  async function handleReplaceImage() {
    if (!state) return;
    const uri = await pickBikeImage();
    if (uri) setState({ ...state, image: uri });
  }

  if (loading || !state || !bike) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={rt.color.orange} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          {state.image ? (
            <Image source={{ uri: state.image }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.heroFallback]}>
              <MaterialIcons name="pedal-bike" size={56} color={rt.color.orangeDeep} />
            </View>
          )}
          <View style={styles.heroOverlay} />
          <View style={styles.heroNav}>
            <Pressable onPress={() => router.back()} style={styles.circleButton}>
              <MaterialIcons name="chevron-left" size={22} color={rt.color.white} />
            </Pressable>
            <Pressable onPress={handleReplaceImage} style={styles.circleButton}>
              <MaterialIcons name="photo-camera" size={20} color={rt.color.white} />
            </Pressable>
          </View>
        </View>

        <View style={styles.body}>
          <TextInput
            style={styles.nameInput}
            value={state.name}
            onChangeText={(v) => setState({ ...state, name: v })}
            placeholder="Bike name"
            placeholderTextColor={colors.text3}
          />

          <BikeSpecFields state={state} onChange={setState} nameSlot={<View />} />

          <PrimaryButton onPress={handleSave} loading={saving} style={{ marginTop: 24 }}>
            SAVE CHANGES
          </PrimaryButton>

          <Pressable onPress={handleDelete} style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.85 }]}>
            <MaterialIcons name="delete-outline" size={18} color={rt.color.danger} />
            <Text style={styles.deleteButtonText}>Delete bike</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function bikeToFormState(b: Bike): BikeFormState {
  return {
    name: b.name,
    brand: b.brand,
    model: b.model,
    type: b.type,
    frameMaterial: b.frameMaterial ?? '',
    groupset: b.groupset ?? '',
    shifting: b.shifting ?? '',
    weightKg: b.weightKg != null ? String(b.weightKg) : '',
    image: b.image,
  };
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bg, flex: 1 },
    loading: { alignItems: 'center', backgroundColor: colors.bg, flex: 1, justifyContent: 'center' },
    content: { paddingBottom: 40 },
    hero: { backgroundColor: colors.surface2, height: 280, position: 'relative' },
    heroFallback: { alignItems: 'center', backgroundColor: rt.color.orangeSoft, justifyContent: 'center' },
    heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,11,12,0.20)' },
    heroNav: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      left: 16,
      position: 'absolute',
      right: 16,
      top: 56,
    },
    circleButton: {
      alignItems: 'center',
      backgroundColor: 'rgba(11,11,12,0.55)',
      borderRadius: 999,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    body: { paddingBottom: 12, paddingHorizontal: 18, paddingTop: 18 },
    nameInput: {
      backgroundColor: 'transparent',
      color: colors.text,
      fontSize: 28,
      fontWeight: '900',
      marginBottom: 4,
      paddingHorizontal: 0,
      paddingVertical: 4,
    },
    deleteButton: {
      alignItems: 'center',
      backgroundColor: 'rgba(229,72,77,0.08)',
      borderColor: 'rgba(229,72,77,0.35)',
      borderRadius: 12,
      borderWidth: 1.5,
      flexDirection: 'row',
      gap: 8,
      justifyContent: 'center',
      marginTop: 14,
      paddingVertical: 14,
    },
    deleteButtonText: { color: rt.color.danger, fontSize: 14, fontWeight: '900', letterSpacing: 0.3 },
  });
}
