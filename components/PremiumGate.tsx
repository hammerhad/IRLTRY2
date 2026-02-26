import React from 'react';
import { View, Text, Pressable, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface PremiumGateProps {
  visible: boolean;
  feature: string;
  onClose: () => void;
}

export const PremiumGate: React.FC<PremiumGateProps> = ({
  visible,
  feature,
  onClose,
}) => {
  const router = useRouter();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.crownContainer}>
            <Text style={styles.crown}>👑</Text>
          </View>
          <Text style={styles.title}>Upgrade to Premium</Text>
          <Text style={styles.subtitle}>
            {feature} is a Premium feature. Unlock it along with:
          </Text>
          <View style={styles.featureList}>
            {PREMIUM_FEATURES.map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={18} color="#6366f1" />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </View>
          <Pressable
            style={styles.upgradeBtn}
            onPress={() => {
              onClose();
              router.push('/paywall');
            }}
          >
            <Text style={styles.upgradeBtnText}>See Plans</Text>
          </Pressable>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Maybe later</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const PREMIUM_FEATURES = [
  'Crossed Paths — see who you passed today',
  'Delayed Likes — send at the perfect moment',
  'Unlimited Likes',
  'Priority in discovery',
];

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#141414',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  crownContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#1f1f1f',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  crown: { fontSize: 36 },
  title: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 8 },
  subtitle: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  featureList: { width: '100%', gap: 10, marginBottom: 24 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { color: '#ccc', fontSize: 14 },
  upgradeBtn: {
    width: '100%',
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  upgradeBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  closeBtn: { paddingVertical: 8 },
  closeBtnText: { color: '#555', fontSize: 14 },
});
