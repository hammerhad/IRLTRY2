import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { UserProfile } from '../types';
import { CARD_ASPECT_RATIO } from '../constants';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W - 32;
const CARD_H = CARD_W / CARD_ASPECT_RATIO;
const SWIPE_THRESHOLD = CARD_W * 0.35;
const ROTATION_FACTOR = 12;

interface ProfileCardProps {
  profile: UserProfile;
  distanceMeters: number;
  onLike: () => void;
  onPass: () => void;
  isTop?: boolean;
  index?: number;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({
  profile,
  distanceMeters,
  onLike,
  onPass,
  isTop = false,
  index = 0,
}) => {
  const [photoIndex, setPhotoIndex] = useState(0);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const pan = Gesture.Pan()
    .enabled(isTop)
    .onUpdate((e) => {
      translateX.value = e.translationX;
      translateY.value = e.translationY * 0.3;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > SWIPE_THRESHOLD) {
        const direction = e.translationX > 0 ? 1 : -1;
        translateX.value = withSpring(direction * SCREEN_W * 1.5, {
          velocity: e.velocityX,
        });
        if (direction === 1) runOnJS(onLike)();
        else runOnJS(onPass)();
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    const rotate = (translateX.value / SCREEN_W) * ROTATION_FACTOR;
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate}deg` },
      ],
    };
  });

  const likeOpacity = useAnimatedStyle(() => ({
    opacity: Math.max(0, translateX.value / SWIPE_THRESHOLD),
  }));
  const nopeOpacity = useAnimatedStyle(() => ({
    opacity: Math.max(0, -translateX.value / SWIPE_THRESHOLD),
  }));

  const photos = profile.photos?.length > 0 ? profile.photos : [];
  const mainPhoto = photos[photoIndex];
  const distanceLabel =
    distanceMeters < 5 ? '<5m' : `~${Math.round(distanceMeters)}m`;

  const stackStyle = {
    transform: [{ scale: 1 - index * 0.03 }],
    top: index * 8,
    zIndex: -index,
  };

  if (!isTop) {
    return (
      <View
        style={[
          styles.card,
          { width: CARD_W, height: CARD_H },
          stackStyle,
          { position: 'absolute' },
        ]}
      >
        {mainPhoto ? (
          <Image
            source={{ uri: mainPhoto }}
            style={styles.photo}
            contentFit="cover"
          />
        ) : (
          <View style={styles.photoPlaceholder} />
        )}
      </View>
    );
  }

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.card, { width: CARD_W, height: CARD_H }, animatedStyle]}
      >
        {/* LIKE / NOPE labels */}
        <Animated.View style={[styles.likeLabel, likeOpacity]}>
          <Text style={styles.likeLabelText}>LIKE</Text>
        </Animated.View>
        <Animated.View style={[styles.nopeLabel, nopeOpacity]}>
          <Text style={styles.nopeLabelText}>NOPE</Text>
        </Animated.View>

        {/* Photos */}
        {mainPhoto ? (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={(e) => {
              const x = e.nativeEvent.locationX;
              if (x > CARD_W / 2 && photoIndex < photos.length - 1) {
                setPhotoIndex((i) => i + 1);
              } else if (x <= CARD_W / 2 && photoIndex > 0) {
                setPhotoIndex((i) => i - 1);
              }
            }}
          >
            <Image
              source={{ uri: mainPhoto }}
              style={styles.photo}
              contentFit="cover"
            />
          </Pressable>
        ) : (
          <View style={styles.photoPlaceholder}>
            <Text style={styles.placeholderText}>No photos</Text>
          </View>
        )}

        {/* Photo dots */}
        {photos.length > 1 && (
          <View style={styles.dotsRow}>
            {photos.map((_, i) => (
              <View
                key={i}
                style={[styles.dot, i === photoIndex && styles.dotActive]}
              />
            ))}
          </View>
        )}

        {/* Info overlay */}
        <View style={styles.infoOverlay}>
          <View style={styles.infoTop}>
            <Text style={styles.nameAge}>
              {profile.displayName}, {profile.age}
            </Text>
            <View style={styles.distancePill}>
              <Text style={styles.distanceText}>{distanceLabel} away</Text>
            </View>
          </View>
          {!!profile.bio && (
            <Text style={styles.bio} numberOfLines={2}>
              {profile.bio}
            </Text>
          )}
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#242424',
  },
  placeholderText: { color: '#555', fontSize: 14 },
  likeLabel: {
    position: 'absolute',
    top: 24,
    left: 20,
    zIndex: 10,
    borderWidth: 3,
    borderColor: '#4ade80',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    transform: [{ rotate: '-20deg' }],
  },
  likeLabelText: { color: '#4ade80', fontSize: 28, fontWeight: '800' },
  nopeLabel: {
    position: 'absolute',
    top: 24,
    right: 20,
    zIndex: 10,
    borderWidth: 3,
    borderColor: '#f87171',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    transform: [{ rotate: '20deg' }],
  },
  nopeLabelText: { color: '#f87171', fontSize: 28, fontWeight: '800' },
  dotsRow: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  dot: {
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dotActive: { backgroundColor: '#fff' },
  infoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 40,
    background: 'transparent',
    // gradient simulated with multiple shadow layers
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -40 },
    shadowOpacity: 1,
    shadowRadius: 40,
  },
  infoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  nameAge: { color: '#fff', fontSize: 22, fontWeight: '700' },
  distancePill: {
    backgroundColor: 'rgba(99,102,241,0.85)',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  distanceText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  bio: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },
});

export default ProfileCard;
