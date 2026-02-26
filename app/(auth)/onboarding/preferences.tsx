import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Switch,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../../store';
import { updateUserProfile } from '../../../services/auth';
import {
  PROXIMITY_MIN_METERS,
  PROXIMITY_MAX_METERS,
  PROXIMITY_DEFAULT_METERS,
  PROXIMITY_STEP_METERS,
} from '../../../constants';

export default function OnboardingPreferences() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, settings, updateSettings } = useAppStore();

  const [visible, setVisible] = useState(true);
  const [radius, setRadius] = useState(PROXIMITY_DEFAULT_METERS);
  const [loading, setLoading] = useState(false);

  async function handleFinish() {
    if (!user) return;
    setLoading(true);
    try {
      await updateUserProfile(user.uid, { visible });
      updateSettings({ discoveryRadiusMeters: radius });
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Error', 'Could not save preferences. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 32 },
      ]}
    >
      <View style={styles.progressRow}>
        <View style={[styles.progressStep, styles.progressStepDone]} />
        <View style={[styles.progressStep, styles.progressStepDone]} />
        <View style={[styles.progressStep, styles.progressStepActive]} />
      </View>

      <Text style={styles.title}>Discovery settings</Text>
      <Text style={styles.subtitle}>
        You can change these anytime in Settings.
      </Text>

      {/* Visibility toggle */}
      <View style={styles.settingRow}>
        <View>
          <Text style={styles.settingLabel}>Appear in discovery</Text>
          <Text style={styles.settingHint}>
            When off, you won't show up for others — but you can still browse.
          </Text>
        </View>
        <Switch
          value={visible}
          onValueChange={setVisible}
          trackColor={{ false: '#2e2e2e', true: '#6366f1' }}
          thumbColor="#fff"
        />
      </View>

      {/* Radius slider */}
      <View style={styles.sliderContainer}>
        <View style={styles.sliderHeader}>
          <Text style={styles.settingLabel}>Discovery radius</Text>
          <Text style={styles.radiusValue}>{radius}m</Text>
        </View>
        <Text style={styles.settingHint}>
          Only show people within this many meters of you.
        </Text>
        <Slider
          style={styles.slider}
          minimumValue={PROXIMITY_MIN_METERS}
          maximumValue={PROXIMITY_MAX_METERS}
          step={PROXIMITY_STEP_METERS}
          value={radius}
          onValueChange={(v) => setRadius(Math.round(v))}
          minimumTrackTintColor="#6366f1"
          maximumTrackTintColor="#2e2e2e"
          thumbTintColor="#6366f1"
        />
        <View style={styles.sliderLabels}>
          <Text style={styles.sliderLabel}>{PROXIMITY_MIN_METERS}m</Text>
          <Text style={styles.sliderLabel}>{PROXIMITY_MAX_METERS}m</Text>
        </View>
      </View>

      {/* Privacy note */}
      <View style={styles.privacyNote}>
        <Text style={styles.privacyNoteText}>
          🔒 We never share your exact location. We use approximate location buckets (geohash) to match you with nearby people.
        </Text>
      </View>

      <Pressable
        style={[styles.btn, loading && styles.btnDisabled]}
        onPress={handleFinish}
        disabled={loading}
      >
        <Text style={styles.btnText}>{loading ? 'Saving…' : 'Finish Setup'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    paddingHorizontal: 24,
  },
  progressRow: { flexDirection: 'row', gap: 6, marginBottom: 32 },
  progressStep: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#2e2e2e' },
  progressStepActive: { backgroundColor: '#6366f1' },
  progressStepDone: { backgroundColor: '#4ade80' },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: { color: '#888', fontSize: 14, lineHeight: 20, marginBottom: 32 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  settingLabel: { color: '#fff', fontSize: 15, fontWeight: '600', marginBottom: 4 },
  settingHint: { color: '#666', fontSize: 12, lineHeight: 16, flex: 1 },
  sliderContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  sliderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  radiusValue: { color: '#6366f1', fontSize: 18, fontWeight: '700' },
  slider: { marginVertical: 8 },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  sliderLabel: { color: '#555', fontSize: 11 },
  privacyNote: {
    backgroundColor: 'rgba(99,102,241,0.1)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.3)',
    marginBottom: 28,
  },
  privacyNoteText: { color: '#a5b4fc', fontSize: 13, lineHeight: 18 },
  btn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
