import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMatches } from '../../hooks/useMatches';
import { MatchCard } from '../../components/MatchCard';
import { useAppStore } from '../../store';
import { getUserProfile } from '../../services/auth';
import { MatchDoc, UserProfile } from '../../types';
import { getOtherUid } from '../../services/matches';

export default function MatchesTab() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches } = useMatches();
  const { user } = useAppStore();
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user || matches.length === 0) return;
    setLoading(true);

    const otherUids = matches.map((m) => getOtherUid(m, user.uid));
    const missing = otherUids.filter((uid) => !profiles[uid]);

    Promise.all(missing.map((uid) => getUserProfile(uid))).then((results) => {
      const newProfiles: Record<string, UserProfile> = {};
      results.forEach((p, i) => {
        if (p) newProfiles[missing[i]] = p;
      });
      setProfiles((prev) => ({ ...prev, ...newProfiles }));
      setLoading(false);
    });
  }, [matches.length]);

  if (loading && matches.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Matches</Text>
        {matches.length > 0 && (
          <Text style={styles.headerCount}>{matches.length}</Text>
        )}
      </View>

      {matches.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>💬</Text>
          <Text style={styles.emptyTitle}>No matches yet</Text>
          <Text style={styles.emptySubtitle}>
            Like someone nearby and hope they like you back!
          </Text>
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(item) => item.matchId}
          renderItem={({ item }) => {
            if (!user) return null;
            const otherUid = getOtherUid(item, user.uid);
            const otherProfile = profiles[otherUid];
            if (!otherProfile) return null;
            return (
              <MatchCard
                match={item}
                otherProfile={otherProfile}
                myUid={user.uid}
                onPress={() => router.push(`/chat/${item.matchId}`)}
              />
            );
          }}
          ItemSeparatorComponent={() => (
            <View style={styles.separator} />
          )}
          contentContainerStyle={{ paddingVertical: 8 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  headerCount: {
    backgroundColor: '#6366f1',
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 100,
  },
  separator: { height: 1, backgroundColor: '#1e1e1e', marginLeft: 84 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#666',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
