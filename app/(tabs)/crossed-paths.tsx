import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCrossedPaths } from '../../hooks/useCrossedPaths';
import { useAppStore } from '../../store';
import { CrossedPathsMatch } from '../../types';
import { formatRelativeTime } from '../../utils/time';
import { updateUserProfile } from '../../services/auth';
import { deleteCrossedPathsHistory } from '../../services/crossedPaths';

export default function CrossedPathsTab() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, profile, setProfile, isPremium } = useAppStore();
  const {
    crossedPaths,
    isLoading,
    crossedPathsEnabled,
    hasBackgroundPermission,
    requestBgPermission,
    refresh,
  } = useCrossedPaths();

  if (!isPremium) {
    return <PremiumUpsell router={router} />;
  }

  if (!crossedPathsEnabled) {
    return (
      <EnableCrossedPaths
        insets={insets}
        hasPermission={hasBackgroundPermission}
        onEnable={async () => {
          if (!hasBackgroundPermission) {
            const granted = await requestBgPermission();
            if (!granted) {
              Alert.alert(
                'Permission needed',
                'Enable "Always" location in Settings to use Crossed Paths.',
              );
              return;
            }
          }
          if (!user || !profile) return;
          const updated = { ...profile, crossedPathsEnabled: true };
          setProfile(updated);
          await updateUserProfile(user.uid, { crossedPathsEnabled: true });
        }}
      />
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Crossed Paths</Text>
        <View style={styles.headerRight}>
          <View style={styles.activePill}>
            <View style={styles.activeDot} />
            <Text style={styles.activePillText}>Tracking</Text>
          </View>
          <Pressable
            onPress={() =>
              Alert.alert(
                'Delete history',
                'Delete all crossed paths history? This cannot be undone.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      if (user) await deleteCrossedPathsHistory(user.uid);
                    },
                  },
                ],
              )
            }
          >
            <Ionicons name="trash-outline" size={20} color="#555" />
          </Pressable>
        </View>
      </View>

      <Text style={styles.subtext}>
        People you shared a space with today — within ~50m.
      </Text>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#6366f1" />
        </View>
      ) : crossedPaths.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>🚶</Text>
          <Text style={styles.emptyTitle}>No crossed paths today</Text>
          <Text style={styles.emptySubtitle}>
            Move around and check back later!
          </Text>
          <Pressable style={styles.refreshBtn} onPress={refresh}>
            <Text style={styles.refreshBtnText}>Refresh</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={crossedPaths}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => <CrossedPathRow item={item} />}
          contentContainerStyle={{ paddingVertical: 8 }}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshing={isLoading}
          onRefresh={refresh}
        />
      )}
    </View>
  );
}

function CrossedPathRow({ item }: { item: CrossedPathsMatch }) {
  const photo = item.profile.photos?.[0];
  return (
    <View style={styles.row}>
      {photo ? (
        <Image source={{ uri: photo }} style={styles.avatar} contentFit="cover" />
      ) : (
        <View style={[styles.avatar, styles.avatarPlaceholder]}>
          <Text style={styles.avatarInitial}>
            {item.profile.displayName?.[0]?.toUpperCase() ?? '?'}
          </Text>
        </View>
      )}
      <View style={styles.rowContent}>
        <Text style={styles.rowName}>{item.profile.displayName}, {item.profile.age}</Text>
        <Text style={styles.rowTime}>
          Last seen {formatRelativeTime(item.lastCrossed)} · {item.overlapCount}× overlap
        </Text>
      </View>
      <View style={styles.rowBadge}>
        <Text style={styles.rowBadgeText}>📍</Text>
      </View>
    </View>
  );
}

function EnableCrossedPaths({
  insets,
  hasPermission,
  onEnable,
}: {
  insets: any;
  hasPermission: boolean;
  onEnable: () => void;
}) {
  return (
    <View style={[styles.container, { paddingTop: insets.top + 20, paddingHorizontal: 24 }]}>
      <Text style={styles.headerTitle}>Crossed Paths</Text>
      <Text style={styles.enableSubtitle}>
        See people you passed by today. Enable Crossed Paths to start recording.
      </Text>
      <View style={styles.warningBox}>
        <Ionicons name="information-circle-outline" size={20} color="#a5b4fc" />
        <Text style={styles.warningText}>
          This feature requires "Always On" background location. Your coarse location (50–100m accuracy) is stored for 24 hours, then automatically deleted. You can pause or delete history at any time.
        </Text>
      </View>
      <Pressable style={styles.enableBtn} onPress={onEnable}>
        <Text style={styles.enableBtnText}>
          {hasPermission ? 'Enable Crossed Paths' : 'Grant Background Location & Enable'}
        </Text>
      </Pressable>
    </View>
  );
}

function PremiumUpsell({ router }: { router: any }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
      <Text style={styles.emptyEmoji}>✨</Text>
      <Text style={styles.emptyTitle}>Crossed Paths</Text>
      <Text style={styles.emptySubtitle}>
        Discover people you passed today — a Premium-exclusive feature.
      </Text>
      <Pressable style={styles.enableBtn} onPress={() => router.push('/paywall')}>
        <Text style={styles.enableBtnText}>Upgrade to Premium</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(74,222,128,0.15)',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ade80' },
  activePillText: { color: '#4ade80', fontSize: 12, fontWeight: '600' },
  subtext: { color: '#555', fontSize: 13, paddingHorizontal: 16, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  avatarPlaceholder: {
    backgroundColor: '#242424',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: '#fff', fontSize: 18, fontWeight: '600' },
  rowContent: { flex: 1 },
  rowName: { color: '#fff', fontSize: 15, fontWeight: '600' },
  rowTime: { color: '#666', fontSize: 12, marginTop: 2 },
  rowBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBadgeText: { fontSize: 18 },
  separator: { height: 1, backgroundColor: '#1e1e1e', marginLeft: 80 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  emptySubtitle: { color: '#666', fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 24 },
  refreshBtn: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  refreshBtnText: { color: '#ccc', fontSize: 14, fontWeight: '500' },
  enableSubtitle: { color: '#888', fontSize: 14, lineHeight: 20, marginTop: 8, marginBottom: 20 },
  warningBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(99,102,241,0.1)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.2)',
    marginBottom: 28,
  },
  warningText: { color: '#a5b4fc', fontSize: 13, lineHeight: 18, flex: 1 },
  enableBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    width: '100%',
  },
  enableBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
