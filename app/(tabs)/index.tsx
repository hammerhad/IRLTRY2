import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNearby } from '../../hooks/useNearby';
import { useAppStore } from '../../store';
import { ProfileCard } from '../../components/ProfileCard';
import { ActionButtons } from '../../components/ActionButtons';
import { MatchModal } from '../../components/MatchModal';
import { PremiumGate } from '../../components/PremiumGate';
import { sendLike, sendDelayedLike } from '../../services/likes';
import { getUserProfile } from '../../services/auth';
import { UserProfile } from '../../types';
import { DELAYED_LIKE_OPTIONS_MINUTES } from '../../constants';

export default function NearbyTab() {
  const insets = useSafeAreaInsets();
  const { nearbyUsers, isRefreshing, refresh } = useNearby();
  const { user, profile, isPremium, hasLocationPermission } = useAppStore();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [matchModalVisible, setMatchModalVisible] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<UserProfile | null>(null);
  const [matchId, setMatchId] = useState('');
  const [premiumGateVisible, setPremiumGateVisible] = useState(false);
  const [delayModalVisible, setDelayModalVisible] = useState(false);

  const currentUser = nearbyUsers[currentIndex];

  async function handleLike(delayed?: boolean, delayMinutes?: number) {
    if (!user || !currentUser) return;

    if (delayed && delayMinutes) {
      if (!isPremium) { setPremiumGateVisible(true); return; }
      await sendDelayedLike(user.uid, currentUser.profile.uid, delayMinutes);
      advanceCard();
      return;
    }

    const result = await sendLike(user.uid, currentUser.profile.uid, isPremium);
    if (result.rateLimited) {
      Alert.alert(
        'Slow down 😄',
        isPremium
          ? 'You\'ve hit the premium like limit for this hour. Please wait a bit.'
          : 'You\'ve used all your free likes for this hour. Upgrade to Premium for more!',
      );
      return;
    }
    if (result.matchCreated) {
      const theirProfile = await getUserProfile(currentUser.profile.uid);
      if (theirProfile) {
        setMatchedProfile(theirProfile);
        setMatchId(`${user.uid}_${currentUser.profile.uid}`);
        setMatchModalVisible(true);
      }
    }
    advanceCard();
  }

  function handlePass() {
    advanceCard();
  }

  function advanceCard() {
    setCurrentIndex((i) => i + 1);
  }

  if (!hasLocationPermission) {
    return <LocationPermissionPrompt />;
  }

  if (isRefreshing && nearbyUsers.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#6366f1" size="large" />
        <Text style={styles.loadingText}>Finding people nearby…</Text>
      </View>
    );
  }

  if (!isRefreshing && (nearbyUsers.length === 0 || currentIndex >= nearbyUsers.length)) {
    return (
      <EmptyState
        onRefresh={() => {
          setCurrentIndex(0);
          refresh();
        }}
      />
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>IRL</Text>
        <Text style={styles.headerSub}>
          {nearbyUsers.length - currentIndex} nearby
        </Text>
      </View>

      {/* Card stack */}
      <View style={styles.cardStack}>
        {nearbyUsers
          .slice(currentIndex, currentIndex + 3)
          .reverse()
          .map((u, i) => {
            const stackIndex = 2 - i;
            return (
              <ProfileCard
                key={u.profile.uid}
                profile={u.profile}
                distanceMeters={u.distanceMeters}
                onLike={() => handleLike()}
                onPass={handlePass}
                isTop={stackIndex === 2}
                index={stackIndex}
              />
            );
          })}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        {isPremium && (
          <Pressable
            style={styles.delayedLikeBtn}
            onPress={() => setDelayModalVisible(true)}
          >
            <Ionicons name="time-outline" size={16} color="#facc15" />
            <Text style={styles.delayedLikeBtnText}>Delayed Like</Text>
          </Pressable>
        )}
        <ActionButtons
          onLike={() => handleLike()}
          onPass={handlePass}
          isPremium={isPremium}
        />
      </View>

      {/* Delayed like picker */}
      {delayModalVisible && (
        <View style={styles.delayPicker}>
          <Text style={styles.delayPickerTitle}>Send like in…</Text>
          {DELAYED_LIKE_OPTIONS_MINUTES.map((mins) => (
            <Pressable
              key={mins}
              style={styles.delayOption}
              onPress={() => {
                setDelayModalVisible(false);
                handleLike(true, mins);
              }}
            >
              <Text style={styles.delayOptionText}>{mins} minutes</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => setDelayModalVisible(false)}>
            <Text style={styles.delayCancelText}>Cancel</Text>
          </Pressable>
        </View>
      )}

      {/* Match modal */}
      {matchedProfile && (
        <MatchModal
          visible={matchModalVisible}
          myProfile={profile}
          otherProfile={matchedProfile}
          matchId={matchId}
          onClose={() => setMatchModalVisible(false)}
        />
      )}

      {/* Premium gate */}
      <PremiumGate
        visible={premiumGateVisible}
        feature="Delayed Likes"
        onClose={() => setPremiumGateVisible(false)}
      />
    </View>
  );
}

function EmptyState({ onRefresh }: { onRefresh: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.centered, { paddingTop: insets.top }]}>
      <Text style={styles.emptyEmoji}>🏙️</Text>
      <Text style={styles.emptyTitle}>No one nearby right now</Text>
      <Text style={styles.emptySubtitle}>
        Move closer to others or check back later. The app works best in busy spots!
      </Text>
      <Pressable style={styles.refreshBtn} onPress={onRefresh}>
        <Text style={styles.refreshBtnText}>Refresh</Text>
      </Pressable>
    </View>
  );
}

function LocationPermissionPrompt() {
  return (
    <View style={styles.centered}>
      <Ionicons name="location-outline" size={64} color="#6366f1" />
      <Text style={styles.emptyTitle}>Location needed</Text>
      <Text style={styles.emptySubtitle}>
        IRL requires your location to show nearby people. Please enable it in Settings.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  centered: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: 2 },
  headerSub: { color: '#555', fontSize: 13 },
  cardStack: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsContainer: { paddingBottom: 8 },
  delayedLikeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 4,
  },
  delayedLikeBtnText: { color: '#facc15', fontSize: 13, fontWeight: '600' },
  delayPicker: {
    position: 'absolute',
    bottom: 100,
    left: 24,
    right: 24,
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  delayPickerTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 8 },
  delayOption: {
    backgroundColor: '#242424',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  delayOptionText: { color: '#fff', fontSize: 15, fontWeight: '500' },
  delayCancelText: { color: '#555', fontSize: 14, textAlign: 'center', marginTop: 8 },
  loadingText: { color: '#555', fontSize: 14, marginTop: 12 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  emptySubtitle: { color: '#666', fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 24 },
  refreshBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  refreshBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
