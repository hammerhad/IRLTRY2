import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { MatchDoc, UserProfile } from '../types';
import { formatRelativeTime } from '../utils/time';

interface MatchCardProps {
  match: MatchDoc;
  otherProfile: UserProfile;
  myUid: string;
  onPress: () => void;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  match,
  otherProfile,
  myUid,
  onPress,
}) => {
  const unreadCount = match.unreadCounts?.[myUid] ?? 0;
  const photo = otherProfile.photos?.[0];
  const lastActivity = match.lastMessageAt ?? match.createdAt;

  return (
    <Pressable style={styles.container} onPress={onPress}>
      <View style={styles.avatarContainer}>
        {photo ? (
          <Image
            source={{ uri: photo }}
            style={styles.avatar}
            contentFit="cover"
          />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Text style={styles.avatarInitial}>
              {otherProfile.displayName?.[0]?.toUpperCase() ?? '?'}
            </Text>
          </View>
        )}
        <View style={styles.onlineDot} />
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.name}>{otherProfile.displayName}</Text>
          <Text style={styles.time}>{formatRelativeTime(lastActivity)}</Text>
        </View>
        <Text
          style={[styles.lastMessage, unreadCount > 0 && styles.lastMessageUnread]}
          numberOfLines={1}
        >
          {match.lastMessage ?? 'New match! Say hi 👋'}
        </Text>
      </View>

      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  avatarContainer: { position: 'relative' },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  avatarPlaceholder: {
    backgroundColor: '#242424',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: '#fff', fontSize: 20, fontWeight: '600' },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4ade80',
    borderWidth: 2,
    borderColor: '#0f0f0f',
  },
  content: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: '#fff', fontSize: 16, fontWeight: '600' },
  time: { color: '#555', fontSize: 12 },
  lastMessage: { color: '#888', fontSize: 14, marginTop: 2 },
  lastMessageUnread: { color: '#fff', fontWeight: '600' },
  badge: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
