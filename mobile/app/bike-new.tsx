import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BikeImagePicker,
  BikeFormState,
  BikeSpecFields,
  EMPTY_BIKE_FORM,
  buildBikePayload,
  validateBikeForm,
} from '@/components/BikeForm';
import { PrimaryButton, rt } from '@/components/ridetogether-ui';
import { createBike } from '@/src/api/bikes';

export default function BikeNewScreen() {
  const [state, setState] = useState<BikeFormState>(EMPTY_BIKE_FORM);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const error = validateBikeForm(state);
    if (error) {
      Alert.alert('Check the form', error);
      return;
    }
    setSaving(true);
    try {
      await createBike(buildBikePayload(state));
      router.back();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Could not save bike.';
      Alert.alert('Error', Array.isArray(msg) ? msg.join('\n') : String(msg));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} style={styles.circleButton}>
            <MaterialIcons name="chevron-left" size={22} color={rt.color.text} />
          </Pressable>
          <Text style={styles.topTitle}>Add a bike</Text>
          <View style={styles.circleButton} />
        </View>

        <BikeImagePicker
          value={state.image}
          onChange={(uri) => setState({ ...state, image: uri })}
        />
        <BikeSpecFields state={state} onChange={setState} />

        <PrimaryButton onPress={handleSave} loading={saving} style={{ marginTop: 24 }}>
          SAVE BIKE
        </PrimaryButton>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: rt.color.bg, flex: 1 },
  content: { paddingBottom: 40, paddingHorizontal: 18, paddingTop: 56 },
  topRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
  topTitle: { color: rt.color.text, fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
  circleButton: { alignItems: 'center', backgroundColor: rt.color.surface, borderRadius: 999, height: 40, justifyContent: 'center', width: 40 },
});
