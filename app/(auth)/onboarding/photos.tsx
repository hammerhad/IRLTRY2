import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
} from 'firebase/storage';
import { getStorage } from 'firebase/storage';
import { app } from '../../../services/firebase';
import { updateUserProfile } from '../../../services/auth';
import { useAppStore } from '../../../store';
import { MAX_PROFILE_PHOTOS } from '../../../constants';

export default function OnboardingPhotos() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const storage = getStorage(app);

  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  async function pickPhoto() {
    if (photos.length >= MAX_PROFILE_PHOTOS) {
      Alert.alert('Max photos', `You can add up to ${MAX_PROFILE_PHOTOS} photos`);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: false,
      quality: 0.8,
      aspect: [3, 4],
    });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];

    if (!user) return;
    setUploading(true);
    try {
      const url = await uploadPhoto(user.uid, asset.uri, photos.length);
      setPhotos((prev) => [...prev, url]);
    } catch (err) {
      Alert.alert('Upload failed', 'Please try again.');
    } finally {
      setUploading(false);
    }
  }

  async function uploadPhoto(uid: string, uri: string, index: number): Promise<string> {
    const response = await fetch(uri);
    const blob = await response.blob();
    const storageRef = ref(storage, `users/${uid}/photos/${index}_${Date.now()}.jpg`);
    await uploadBytesResumable(storageRef, blob);
    return getDownloadURL(storageRef);
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleContinue() {
    if (photos.length === 0) {
      Alert.alert('Required', 'Please add at least one photo');
      return;
    }
    if (!user) return;

    try {
      await updateUserProfile(user.uid, { photos });
      router.push('/(auth)/onboarding/preferences');
    } catch {
      Alert.alert('Error', 'Could not save photos. Please try again.');
    }
  }

  const grid = Array.from({ length: MAX_PROFILE_PHOTOS });

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 32 },
      ]}
    >
      <View style={styles.progressRow}>
        <View style={[styles.progressStep, styles.progressStepDone]} />
        <View style={[styles.progressStep, styles.progressStepActive]} />
        <View style={styles.progressStep} />
      </View>

      <Text style={styles.title}>Add your photos</Text>
      <Text style={styles.subtitle}>
        Add up to {MAX_PROFILE_PHOTOS} photos. Your first photo is your main photo.
      </Text>

      <View style={styles.grid}>
        {grid.map((_, i) => {
          const photoUrl = photos[i];
          return (
            <Pressable
              key={i}
              style={styles.gridCell}
              onPress={photoUrl ? undefined : pickPhoto}
            >
              {photoUrl ? (
                <>
                  <Image
                    source={{ uri: photoUrl }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                  />
                  <Pressable
                    style={styles.removeBtn}
                    onPress={() => removePhoto(i)}
                    hitSlop={8}
                  >
                    <Ionicons name="close-circle" size={22} color="#fff" />
                  </Pressable>
                  {i === 0 && (
                    <View style={styles.mainBadge}>
                      <Text style={styles.mainBadgeText}>Main</Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.addPlaceholder}>
                  {uploading && i === photos.length ? (
                    <ActivityIndicator color="#6366f1" />
                  ) : (
                    <Ionicons name="add" size={28} color="#555" />
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={[styles.btn, photos.length === 0 && styles.btnDisabled]}
        onPress={handleContinue}
        disabled={photos.length === 0}
      >
        <Text style={styles.btnText}>Continue</Text>
      </Pressable>

      <Pressable onPress={() => router.push('/(auth)/onboarding/preferences')}>
        <Text style={styles.skipText}>Skip for now</Text>
      </Pressable>
    </View>
  );
}

const CELL_SIZE = 104;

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
  subtitle: { color: '#888', fontSize: 14, lineHeight: 20, marginBottom: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 32 },
  gridCell: {
    width: CELL_SIZE,
    height: CELL_SIZE * (4 / 3),
    borderRadius: 12,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#2e2e2e',
    overflow: 'hidden',
  },
  addPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    zIndex: 2,
  },
  mainBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: '#6366f1',
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  mainBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  btn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 12,
  },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  skipText: { color: '#555', fontSize: 14, textAlign: 'center' },
});
