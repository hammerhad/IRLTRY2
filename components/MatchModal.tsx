import React from 'react';
import { View, Text, Pressable, StyleSheet, Modal } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { UserProfile } from '../types';

interface MatchModalProps {
  visible: boolean;
  myProfile: UserProfile | null;
  otherProfile: UserProfile;
  matchId: string;
  onClose: () => void;
}

export const MatchModal: React.FC<MatchModalProps> = ({
  visible,
  myProfile,
  otherProfile,
  matchId,
  onClose,
}) => {
  const router = useRouter();

  const myPhoto = myProfile?.photos?.[0];
  const theirPhoto = otherProfile.photos?.[0];

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Sparks / emoji decoration */}
          <Text style={styles.emoji}>✨</Text>
          <Text style={styles.title}>It's a Match!</Text>
          <Text style={styles.subtitle}>
            You and {otherProfile.displayName} liked each other.
          </Text>

          <View style={styles.photosRow}>
            {myPhoto ? (
              <Image source={{ uri: myPhoto }} style={styles.photo} contentFit="cover" />
            ) : (
              <View style={[styles.photo, styles.photoPlaceholder]} />
            )}
            <View style={styles.heartContainer}>
              <Text style={styles.heart}>💜</Text>
            </View>
            {theirPhoto ? (
              <Image source={{ uri: theirPhoto }} style={styles.photo} contentFit="cover" />
            ) : (
              <View style={[styles.photo, styles.photoPlaceholder]} />
            )}
          </View>

          <Pressable
            style={styles.chatBtn}
            onPress={() => {
              onClose();
              router.push(`/chat/${matchId}`);
            }}
          >
            <Text style={styles.chatBtnText}>Send a Message</Text>
          </Pressable>
          <Pressable style={styles.laterBtn} onPress={onClose}>
            <Text style={styles.laterBtnText}>Keep Swiping</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  container: {
    backgroundColor: '#141414',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    width: '100%',
    maxWidth: 380,
  },
  emoji: { fontSize: 40, marginBottom: 8 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: {
    color: '#888',
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 28,
    lineHeight: 22,
  },
  photosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: -16,
    marginBottom: 32,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#0f0f0f',
  },
  photoPlaceholder: { backgroundColor: '#2e2e2e' },
  heartContainer: {
    zIndex: 1,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0f0f0f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: { fontSize: 22 },
  chatBtn: {
    width: '100%',
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  chatBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  laterBtn: { paddingVertical: 8 },
  laterBtnText: { color: '#555', fontSize: 14 },
});
