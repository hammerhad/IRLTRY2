import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height } = Dimensions.get('window');

export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <StatusBar style="light" />

      {/* Logo area */}
      <View style={styles.logoArea}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoText}>IRL</Text>
        </View>
        <Text style={styles.tagline}>Real connections.{'\n'}Real proximity.</Text>
        <Text style={styles.subTagline}>
          Meet people who are within meters of you — right now.
        </Text>
      </View>

      {/* Feature Pills */}
      <View style={styles.pillsRow}>
        {FEATURES.map((f, i) => (
          <View key={i} style={styles.pill}>
            <Text style={styles.pillEmoji}>{f.emoji}</Text>
            <Text style={styles.pillText}>{f.label}</Text>
          </View>
        ))}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => router.push('/(auth)/login?mode=signup')}
        >
          <Text style={styles.primaryBtnText}>Get Started</Text>
        </Pressable>
        <Pressable
          style={styles.secondaryBtn}
          onPress={() => router.push('/(auth)/login?mode=signin')}
        >
          <Text style={styles.secondaryBtnText}>I already have an account</Text>
        </Pressable>
      </View>

      {/* Legal */}
      <Text style={styles.legal}>
        By continuing you agree to our{' '}
        <Text style={styles.legalLink} onPress={() => router.push('/privacy')}>
          Privacy Policy
        </Text>{' '}
        and{' '}
        <Text style={styles.legalLink} onPress={() => router.push('/guidelines')}>
          Community Guidelines
        </Text>
        .
      </Text>
    </View>
  );
}

const FEATURES = [
  { emoji: '📍', label: '10–50m radius' },
  { emoji: '⚡', label: 'Live nearby' },
  { emoji: '🔒', label: 'Privacy-first' },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  logoArea: { alignItems: 'center', marginTop: 60 },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 8,
  },
  logoText: { color: '#fff', fontSize: 32, fontWeight: '900', letterSpacing: 2 },
  tagline: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 42,
    marginBottom: 12,
  },
  subTagline: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  pillsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1a1a1a',
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  pillEmoji: { fontSize: 16 },
  pillText: { color: '#ccc', fontSize: 13, fontWeight: '500' },
  actions: { width: '100%', gap: 12 },
  primaryBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  secondaryBtn: {
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  secondaryBtnText: { color: '#ccc', fontSize: 16, fontWeight: '500' },
  legal: { color: '#444', fontSize: 12, textAlign: 'center', lineHeight: 18, paddingHorizontal: 16 },
  legalLink: { color: '#6366f1' },
});
