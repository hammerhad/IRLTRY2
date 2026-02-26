import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function Guidelines() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={24} color="#ccc" />
        </Pressable>
        <Text style={styles.headerTitle}>Community Guidelines</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 32 },
        ]}
      >
        <Text style={styles.intro}>
          IRL is built on real connections in real proximity. To keep it safe
          and respectful for everyone, please follow these guidelines.
        </Text>

        {GUIDELINES.map((g, i) => (
          <View key={i} style={styles.item}>
            <View style={[styles.itemDot, { backgroundColor: g.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{g.title}</Text>
              <Text style={styles.itemBody}>{g.body}</Text>
            </View>
          </View>
        ))}

        <View style={styles.reportNote}>
          <Ionicons name="shield-checkmark-outline" size={20} color="#6366f1" />
          <Text style={styles.reportNoteText}>
            See something wrong? Use the Report button on any profile or in chat.
            We take safety seriously and review every report.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const GUIDELINES = [
  {
    title: 'Be respectful',
    body: 'Treat everyone with respect. Harassment, hate speech, and discrimination are not tolerated.',
    color: '#4ade80',
  },
  {
    title: 'Use real photos of yourself',
    body: 'Your main profile photo must clearly show your face. No celebrity photos, cartoons, or images of others.',
    color: '#60a5fa',
  },
  {
    title: 'Be honest about who you are',
    body: 'Don't impersonate others or create fake profiles. Your age must be accurate.',
    color: '#a78bfa',
  },
  {
    title: 'No inappropriate content',
    body: 'Do not share explicit, violent, or otherwise inappropriate photos or messages.',
    color: '#f87171',
  },
  {
    title: 'Respect boundaries',
    body: 'If someone is not interested, respect that and don't keep messaging them.',
    color: '#fb923c',
  },
  {
    title: 'No solicitation or spam',
    body: 'Don't use IRL to sell products, services, or for any commercial purpose.',
    color: '#facc15',
  },
  {
    title: 'Must be 18 or older',
    body: 'IRL is for adults only. Users under 18 will be immediately removed.',
    color: '#f472b6',
  },
  {
    title: 'Violations',
    body: 'Violating these guidelines may result in a permanent ban. Serious violations may be reported to law enforcement.',
    color: '#f87171',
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
  intro: { color: '#888', fontSize: 14, lineHeight: 20, marginBottom: 24 },
  item: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  itemDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  itemTitle: { color: '#fff', fontSize: 15, fontWeight: '700', marginBottom: 4 },
  itemBody: { color: '#888', fontSize: 14, lineHeight: 20 },
  reportNote: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: 'rgba(99,102,241,0.1)',
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.2)',
  },
  reportNoteText: { color: '#a5b4fc', fontSize: 13, lineHeight: 18, flex: 1 },
});
