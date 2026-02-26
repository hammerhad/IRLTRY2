import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../../store';
import { createUserProfile } from '../../../services/auth';
import { Gender, Preference } from '../../../types';
import { MIN_AGE, MAX_AGE, MAX_BIO_LENGTH } from '../../../constants';

const GENDERS: { label: string; value: Gender }[] = [
  { label: 'Man', value: 'man' },
  { label: 'Woman', value: 'woman' },
  { label: 'Non-binary', value: 'non-binary' },
  { label: 'Other', value: 'other' },
  { label: 'Prefer not to say', value: 'prefer-not' },
];

const PREFERENCES: { label: string; value: Preference }[] = [
  { label: 'Men', value: 'men' },
  { label: 'Women', value: 'women' },
  { label: 'Everyone', value: 'everyone' },
  { label: 'Non-binary', value: 'non-binary' },
];

export default function OnboardingProfile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [bio, setBio] = useState('');
  const [gender, setGender] = useState<Gender>('man');
  const [preference, setPreference] = useState<Preference>('everyone');
  const [loading, setLoading] = useState(false);

  async function handleNext() {
    const ageNum = parseInt(age, 10);
    if (!name.trim()) { Alert.alert('Required', 'Please enter your name'); return; }
    if (isNaN(ageNum) || ageNum < MIN_AGE || ageNum > MAX_AGE) {
      Alert.alert('Required', `Age must be between ${MIN_AGE} and ${MAX_AGE}`);
      return;
    }
    if (!user) return;

    setLoading(true);
    try {
      await createUserProfile(user.uid, {
        displayName: name.trim(),
        age: ageNum,
        bio: bio.trim(),
        gender,
        preference,
        photos: [],
        visible: true,
        incognito: false,
        blockedUids: [],
        subscriptionTier: 'free',
        crossedPathsEnabled: false,
      });
      router.push('/(auth)/onboarding/photos');
    } catch (err) {
      Alert.alert('Error', 'Could not save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0a0a0a' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.progressRow}>
          <View style={[styles.progressStep, styles.progressStepActive]} />
          <View style={styles.progressStep} />
          <View style={styles.progressStep} />
        </View>

        <Text style={styles.title}>Tell us about you</Text>
        <Text style={styles.subtitle}>Your basic info is only shown to people you match with.</Text>

        <Field label="Your first name">
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Name"
            placeholderTextColor="#444"
            autoCapitalize="words"
            maxLength={30}
          />
        </Field>

        <Field label="Age">
          <TextInput
            style={styles.input}
            value={age}
            onChangeText={setAge}
            placeholder="e.g. 24"
            placeholderTextColor="#444"
            keyboardType="number-pad"
            maxLength={2}
          />
        </Field>

        <Field label="Bio" hint={`${bio.length}/${MAX_BIO_LENGTH}`}>
          <TextInput
            style={[styles.input, styles.bioInput]}
            value={bio}
            onChangeText={(t) => setBio(t.slice(0, MAX_BIO_LENGTH))}
            placeholder="A little about you…"
            placeholderTextColor="#444"
            multiline
            textAlignVertical="top"
          />
        </Field>

        <Field label="I am">
          <ChipGroup options={GENDERS} value={gender} onChange={(v) => setGender(v as Gender)} />
        </Field>

        <Field label="Interested in">
          <ChipGroup options={PREFERENCES} value={preference} onChange={(v) => setPreference(v as Preference)} />
        </Field>

        <Pressable
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleNext}
          disabled={loading}
        >
          <Text style={styles.btnText}>{loading ? 'Saving…' : 'Continue'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.fieldContainer}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

function ChipGroup<T extends string>({
  options, value, onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.chipRow}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          style={[styles.chip, value === o.value && styles.chipActive]}
          onPress={() => onChange(o.value)}
        >
          <Text style={[styles.chipText, value === o.value && styles.chipTextActive]}>
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 24, backgroundColor: '#0a0a0a' },
  progressRow: { flexDirection: 'row', gap: 6, marginBottom: 32 },
  progressStep: {
    flex: 1, height: 4, borderRadius: 2, backgroundColor: '#2e2e2e',
  },
  progressStepActive: { backgroundColor: '#6366f1' },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: { color: '#888', fontSize: 14, lineHeight: 20, marginBottom: 28 },
  fieldContainer: { marginBottom: 20 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  label: { color: '#888', fontSize: 13, fontWeight: '600' },
  hint: { color: '#444', fontSize: 12 },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#fff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  bioInput: { minHeight: 100, paddingTop: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#1a1a1a',
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  chipActive: { backgroundColor: '#4338ca', borderColor: '#6366f1' },
  chipText: { color: '#888', fontSize: 14 },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  btn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
