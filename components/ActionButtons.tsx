import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ActionButtonsProps {
  onLike: () => void;
  onPass: () => void;
  onSuperLike?: () => void;
  isPremium?: boolean;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  onLike,
  onPass,
  onSuperLike,
  isPremium,
}) => {
  return (
    <View style={styles.row}>
      <Pressable
        style={[styles.btn, styles.passBtn]}
        onPress={onPass}
        accessibilityLabel="Pass"
      >
        <Ionicons name="close" size={28} color="#f87171" />
      </Pressable>

      {isPremium && onSuperLike && (
        <Pressable
          style={[styles.btn, styles.starBtn]}
          onPress={onSuperLike}
          accessibilityLabel="Super Like"
        >
          <Ionicons name="star" size={22} color="#facc15" />
        </Pressable>
      )}

      <Pressable
        style={[styles.btn, styles.likeBtn]}
        onPress={onLike}
        accessibilityLabel="Like"
      >
        <Ionicons name="heart" size={28} color="#4ade80" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingVertical: 16,
  },
  btn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  passBtn: { backgroundColor: '#1f1f1f', borderWidth: 1.5, borderColor: '#f87171' },
  likeBtn: { backgroundColor: '#1f1f1f', borderWidth: 1.5, borderColor: '#4ade80' },
  starBtn: { backgroundColor: '#1f1f1f', borderWidth: 1.5, borderColor: '#facc15', width: 48, height: 48, borderRadius: 24 },
});
