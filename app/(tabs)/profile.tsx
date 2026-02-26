import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useAppStore } from '../../store';
import { updateUserProfile, signOut } from '../../services/auth';
import {
  PROXIMITY_MIN_METERS,
  PROXIMITY_MAX_METERS,
  PROXIMITY_STEP_METERS,
  PRIVACY_POLICY_URL,
} from '../../constants';

export default function ProfileTab() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, profile, setProfile, settings, updateSettings, isPremium } = useAppStore();
  const [signingOut, setSigningOut] = useState(false);

  if (!profile) return null;

  const photo = profile.photos?.[0];
  const radius = settings.discoveryRadiusMeters;

  async function toggleVisible(value: boolean) {
    if (!user) return;
    const updated = { ...profile, visible: value };
    setProfile(updated);
    await updateUserProfile(user.uid, { visible: value });
  }

  async function toggleIncognito(value: boolean) {
    if (!user) return;
    const updated = { ...profile, incognito: value };
    setProfile(updated);
    await updateUserProfile(user.uid, { incognito: value });
  }

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    router.replace('/(auth)/welcome');
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Text style={styles.avatarInitial}>
              {profile.displayName?.[0]?.toUpperCase() ?? '?'}
            </Text>
          </View>
        )}
        <View>
          <Text style={styles.profileName}>
            {profile.displayName}, {profile.age}
          </Text>
          {isPremium && (
            <View style={styles.premiumBadge}>
              <Text style={styles.premiumBadgeText}>👑 Premium</Text>
            </View>
          )}
        </View>
        <Pressable
          style={styles.editBtn}
          onPress={() => router.push('/(auth)/onboarding/profile')}
        >
          <Ionicons name="pencil" size={18} color="#6366f1" />
        </Pressable>
      </View>

      {/* Discovery Settings */}
      <Section title="Discovery">
        <SettingRow
          label="Appear in discovery"
          hint="When off, others can't see you"
          right={
            <Switch
              value={profile.visible}
              onValueChange={toggleVisible}
              trackColor={{ false: '#2e2e2e', true: '#6366f1' }}
              thumbColor="#fff"
            />
          }
        />
        <View style={styles.sliderRow}>
          <View style={styles.sliderHeader}>
            <Text style={styles.settingLabel}>Discovery radius</Text>
            <Text style={styles.radiusValue}>{radius}m</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={PROXIMITY_MIN_METERS}
            maximumValue={PROXIMITY_MAX_METERS}
            step={PROXIMITY_STEP_METERS}
            value={radius}
            onValueChange={(v) =>
              updateSettings({ discoveryRadiusMeters: Math.round(v) })
            }
            minimumTrackTintColor="#6366f1"
            maximumTrackTintColor="#2e2e2e"
            thumbTintColor="#6366f1"
          />
        </View>
      </Section>

      {/* Privacy */}
      <Section title="Privacy">
        <SettingRow
          label="Incognito mode"
          hint="Don't appear to others or record crossed paths"
          right={
            <Switch
              value={profile.incognito}
              onValueChange={toggleIncognito}
              trackColor={{ false: '#2e2e2e', true: '#6366f1' }}
              thumbColor="#fff"
            />
          }
        />
        <SettingLink
          label="Privacy Policy"
          icon="document-text-outline"
          onPress={() => router.push('/privacy')}
        />
      </Section>

      {/* Premium */}
      {!isPremium && (
        <Pressable
          style={styles.premiumCta}
          onPress={() => router.push('/paywall')}
        >
          <Text style={styles.premiumCtaTitle}>👑 Upgrade to Premium</Text>
          <Text style={styles.premiumCtaSubtitle}>
            Crossed Paths, Delayed Likes & more
          </Text>
          <Ionicons name="chevron-forward" size={18} color="#facc15" />
        </Pressable>
      )}

      {/* Support */}
      <Section title="About">
        <SettingLink
          label="Community Guidelines"
          icon="shield-checkmark-outline"
          onPress={() => router.push('/guidelines')}
        />
        <SettingLink
          label="Delete Account"
          icon="trash-outline"
          destructive
          onPress={() =>
            Alert.alert(
              'Delete account',
              'This will permanently delete your account and all data. This cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => router.push('/delete-account'),
                },
              ],
            )
          }
        />
      </Section>

      <Pressable
        style={[styles.signOutBtn, signingOut && styles.signOutBtnDisabled]}
        onPress={handleSignOut}
        disabled={signingOut}
      >
        <Text style={styles.signOutBtnText}>
          {signingOut ? 'Signing out…' : 'Sign Out'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

function SettingRow({
  label,
  hint,
  right,
}: {
  label: string;
  hint?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingLabel}>{label}</Text>
        {hint && <Text style={styles.settingHint}>{hint}</Text>}
      </View>
      {right}
    </View>
  );
}

function SettingLink({
  label,
  icon,
  destructive,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.settingLinkRow} onPress={onPress}>
      <Ionicons name={icon} size={18} color={destructive ? '#f87171' : '#888'} />
      <Text style={[styles.settingLinkLabel, destructive && styles.settingLinkDestructive]}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={16} color="#333" style={{ marginLeft: 'auto' }} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#0a0a0a' },
  container: { paddingHorizontal: 16 },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 28,
  },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  avatarPlaceholder: {
    backgroundColor: '#2e2e2e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: '#fff', fontSize: 24, fontWeight: '700' },
  profileName: { color: '#fff', fontSize: 20, fontWeight: '700' },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  premiumBadgeText: { color: '#facc15', fontSize: 12, fontWeight: '600' },
  editBtn: {
    marginLeft: 'auto',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  section: { marginBottom: 24 },
  sectionTitle: {
    color: '#555',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionContent: {
    backgroundColor: '#141414',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1e1e1e',
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
  },
  settingLabel: { color: '#fff', fontSize: 15, fontWeight: '500' },
  settingHint: { color: '#555', fontSize: 12, marginTop: 2 },
  sliderRow: { padding: 14 },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  radiusValue: { color: '#6366f1', fontSize: 16, fontWeight: '700' },
  slider: { marginVertical: 4 },
  settingLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
  },
  settingLinkLabel: { color: '#ccc', fontSize: 15 },
  settingLinkDestructive: { color: '#f87171' },
  premiumCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1208',
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#3d2f00',
    gap: 8,
  },
  premiumCtaTitle: { color: '#facc15', fontSize: 15, fontWeight: '700', flex: 1 },
  premiumCtaSubtitle: { color: '#8a6d00', fontSize: 12 },
  signOutBtn: {
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  signOutBtnDisabled: { opacity: 0.5 },
  signOutBtnText: { color: '#f87171', fontSize: 15, fontWeight: '600' },
});
