import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PRIVACY_POLICY_URL, SUPPORT_EMAIL } from '../constants';

export default function Privacy() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={24} color="#ccc" />
        </Pressable>
        <Text style={styles.headerTitle}>Privacy & Data</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          We built IRL with privacy as a core principle. Here's a plain-English
          summary of what we collect and why.
        </Text>

        {SECTIONS.map((section, i) => (
          <View key={i} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionEmoji}>{section.emoji}</Text>
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>
            <Text style={styles.sectionBody}>{section.body}</Text>
          </View>
        ))}

        {/* Links */}
        <View style={styles.linksSection}>
          <Pressable
            style={styles.linkBtn}
            onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
          >
            <Ionicons name="document-text-outline" size={18} color="#6366f1" />
            <Text style={styles.linkBtnText}>Full Privacy Policy</Text>
            <Ionicons name="open-outline" size={14} color="#555" style={{ marginLeft: 'auto' }} />
          </Pressable>
          <Pressable
            style={styles.linkBtn}
            onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
          >
            <Ionicons name="mail-outline" size={18} color="#6366f1" />
            <Text style={styles.linkBtnText}>Contact Support</Text>
            <Ionicons name="open-outline" size={14} color="#555" style={{ marginLeft: 'auto' }} />
          </Pressable>
        </View>

        {/* TODO note for developers */}
        <View style={styles.todoNote}>
          <Text style={styles.todoNoteText}>
            [DEV NOTE] Replace PRIVACY_POLICY_URL in constants/index.ts with your actual hosted privacy policy URL before App Store submission.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const SECTIONS = [
  {
    emoji: '📍',
    title: 'Location data',
    body:
      'When the app is open, we record your approximate location as a geohash bucket (≈76m precision) — not your exact GPS coordinates. This lets us show you nearby people without exposing your precise whereabouts. Location data is never shared with other users.\n\nIf you enable the "Crossed Paths" premium feature, we also record coarse location events in the background so you can see who you passed by. This is opt-in only and requires explicit "Always On" permission.',
  },
  {
    emoji: '👤',
    title: 'Profile data',
    body:
      'Your name, age, bio, gender, and photos are stored in our database. Other users see this data only if they match with you. Your email address is used only for authentication and is never shared.',
  },
  {
    emoji: '💬',
    title: 'Messages',
    body:
      'Messages between matched users are stored in our database. Only the two matched users can read their conversation. We do not read or analyze message content.',
  },
  {
    emoji: '🔒',
    title: 'What we do NOT collect',
    body:
      '• Exact GPS coordinates are never stored in shared/public documents.\n• We do not sell your data to advertisers.\n• We do not track you across other apps or websites.',
  },
  {
    emoji: '🗑️',
    title: 'Your controls',
    body:
      '• Toggle "Incognito" in Settings to stop appearing in discovery and stop all location recording.\n• Toggle off "Crossed Paths" in Settings to stop background location tracking.\n• Delete crossed paths history at any time from the Crossed Paths tab.\n• Delete your account in Settings → Delete Account to remove all data permanently.',
  },
  {
    emoji: '⏳',
    title: 'Data retention',
    body:
      'Crossed Paths events are automatically deleted after 24 hours. Presence (heartbeat) data older than 3 minutes is ignored. Your profile data is kept until you delete your account.',
  },
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
  },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  scroll: { padding: 20 },
  intro: {
    color: '#888',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  section: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  sectionEmoji: { fontSize: 20 },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  sectionBody: { color: '#888', fontSize: 14, lineHeight: 21 },
  linksSection: {
    gap: 8,
    marginTop: 8,
    marginBottom: 20,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#141414',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e1e1e',
  },
  linkBtnText: { color: '#ccc', fontSize: 14, flex: 1 },
  todoNote: {
    backgroundColor: '#1a1000',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#3d2800',
  },
  todoNoteText: { color: '#8a6d00', fontSize: 11, lineHeight: 16 },
});
