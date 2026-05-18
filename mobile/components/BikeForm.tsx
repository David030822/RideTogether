import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { ReactNode, useMemo } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Label, rt } from '@/components/ridetogether-ui';
import { BIKE_TYPES, BikeType } from '@/src/api/bikes';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export type BikeFormState = {
  name: string;
  brand: string;
  model: string;
  type: BikeType | null;
  frameMaterial: string;
  groupset: string;
  shifting: string;
  weightKg: string;
  image: string | null;
};

export const EMPTY_BIKE_FORM: BikeFormState = {
  name: '',
  brand: '',
  model: '',
  type: null,
  frameMaterial: '',
  groupset: '',
  shifting: '',
  weightKg: '',
  image: null,
};

export const TYPE_LABELS: Record<BikeType, string> = {
  road: 'Road',
  gravel: 'Gravel',
  mtb: 'MTB',
  'e-bike': 'E-bike',
};

export async function pickBikeImage(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Permission needed', 'Allow photo access to add a bike image.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.6,
    base64: true,
    allowsEditing: true,
    aspect: [16, 10],
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset.base64) return null;
  const mime = asset.mimeType ?? 'image/jpeg';
  return `data:${mime};base64,${asset.base64}`;
}

export function BikeImagePicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (uri: string | null) => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  async function handlePick() {
    const uri = await pickBikeImage();
    if (uri) onChange(uri);
  }
  return (
    <Pressable onPress={handlePick} style={styles.imagePicker}>
      {value ? (
        <Image source={{ uri: value }} style={styles.image} contentFit="cover" />
      ) : (
        <View style={styles.imagePlaceholder}>
          <MaterialIcons name="add-a-photo" size={28} color={colors.text2} />
          <Text style={styles.imagePlaceholderText}>Add a photo</Text>
        </View>
      )}
      {value ? (
        <View style={styles.imageEditChip}>
          <MaterialIcons name="edit" size={14} color={rt.color.white} />
          <Text style={styles.imageEditText}>Replace</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function BikeSpecFields({
  state,
  onChange,
  nameSlot,
}: {
  state: BikeFormState;
  onChange: (next: BikeFormState) => void;
  /** Optional override for the Name field (e.g. when rendered inside a hero). */
  nameSlot?: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  function set<K extends keyof BikeFormState>(key: K, value: BikeFormState[K]) {
    onChange({ ...state, [key]: value });
  }

  return (
    <View>
      {nameSlot ?? (
        <>
          <Label style={styles.fieldLabel}>Name *</Label>
          <TextInput
            style={styles.input}
            value={state.name}
            onChangeText={(v) => set('name', v)}
            placeholder="Saturday racer"
            placeholderTextColor={colors.text3}
          />
        </>
      )}

      <View style={styles.row}>
        <View style={styles.col}>
          <Label style={styles.fieldLabel}>Brand *</Label>
          <TextInput
            style={styles.input}
            value={state.brand}
            onChangeText={(v) => set('brand', v)}
            placeholder="Cannondale"
            placeholderTextColor={colors.text3}
          />
        </View>
        <View style={styles.col}>
          <Label style={styles.fieldLabel}>Model *</Label>
          <TextInput
            style={styles.input}
            value={state.model}
            onChangeText={(v) => set('model', v)}
            placeholder="Topstone Carbon"
            placeholderTextColor={colors.text3}
          />
        </View>
      </View>

      <Label style={styles.fieldLabel}>Type *</Label>
      <View style={styles.typeRow}>
        {BIKE_TYPES.map((t) => {
          const active = state.type === t;
          return (
            <Pressable
              key={t}
              onPress={() => set('type', t)}
              style={[styles.typeChip, active && styles.typeChipActive]}
            >
              <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                {TYPE_LABELS[t]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Label style={styles.sectionLabel}>Optional specs</Label>

      <Label style={styles.fieldLabel}>Frame material</Label>
      <TextInput
        style={styles.input}
        value={state.frameMaterial}
        onChangeText={(v) => set('frameMaterial', v)}
        placeholder="Carbon, Aluminium, Steel…"
        placeholderTextColor={colors.text3}
      />

      <Label style={styles.fieldLabel}>Groupset</Label>
      <TextInput
        style={styles.input}
        value={state.groupset}
        onChangeText={(v) => set('groupset', v)}
        placeholder="Shimano 105, SRAM Rival…"
        placeholderTextColor={colors.text3}
      />

      <View style={styles.row}>
        <View style={styles.col}>
          <Label style={styles.fieldLabel}>Shifting</Label>
          <TextInput
            style={styles.input}
            value={state.shifting}
            onChangeText={(v) => set('shifting', v)}
            placeholder="Mechanical / Di2"
            placeholderTextColor={colors.text3}
          />
        </View>
        <View style={styles.col}>
          <Label style={styles.fieldLabel}>Weight (kg)</Label>
          <TextInput
            style={styles.input}
            value={state.weightKg}
            onChangeText={(v) => set('weightKg', v.replace(',', '.'))}
            placeholder="8.4"
            placeholderTextColor={colors.text3}
            keyboardType="decimal-pad"
            maxLength={6}
          />
        </View>
      </View>
    </View>
  );
}

export function validateBikeForm(state: BikeFormState): string | null {
  if (!state.name.trim()) return 'Enter a name.';
  if (!state.brand.trim()) return 'Enter a brand.';
  if (!state.model.trim()) return 'Enter a model.';
  if (!state.type) return 'Pick a bike type.';
  if (state.weightKg) {
    const w = parseFloat(state.weightKg);
    if (!Number.isFinite(w) || w <= 0 || w > 60) return 'Weight must be between 0 and 60 kg.';
  }
  return null;
}

export function buildBikePayload(state: BikeFormState) {
  const weight = state.weightKg ? parseFloat(state.weightKg) : null;
  return {
    name: state.name.trim(),
    brand: state.brand.trim(),
    model: state.model.trim(),
    type: state.type!,
    frameMaterial: state.frameMaterial.trim() || null,
    groupset: state.groupset.trim() || null,
    shifting: state.shifting.trim() || null,
    weightKg: weight,
    image: state.image,
  };
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    imagePicker: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 16,
      borderWidth: 1.5,
      height: 180,
      marginBottom: 8,
      overflow: 'hidden',
      position: 'relative',
    },
    image: { height: '100%', width: '100%' },
    imagePlaceholder: { alignItems: 'center', flex: 1, gap: 6, justifyContent: 'center' },
    imagePlaceholderText: { color: colors.text2, fontSize: 12, fontWeight: '800' },
    imageEditChip: {
      alignItems: 'center',
      backgroundColor: 'rgba(11,11,12,0.78)',
      borderRadius: 999,
      bottom: 12,
      flexDirection: 'row',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      position: 'absolute',
      right: 12,
    },
    imageEditText: { color: rt.color.white, fontSize: 11, fontWeight: '900', letterSpacing: 0.4 },
    fieldLabel: { marginBottom: 6, marginTop: 14 },
    sectionLabel: { marginBottom: 6, marginTop: 24 },
    input: {
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1.5,
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    row: { flexDirection: 'row', gap: 12 },
    col: { flex: 1 },
    typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    typeChip: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 10,
      borderWidth: 1.5,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    typeChipActive: { backgroundColor: colors.featureBg, borderColor: colors.featureBg },
    typeChipText: { color: colors.text2, fontSize: 12, fontWeight: '900', letterSpacing: 0.3 },
    typeChipTextActive: { color: rt.color.white },
  });
}
