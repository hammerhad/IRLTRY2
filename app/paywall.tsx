import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  getOfferings,
  purchasePackage,
  restorePurchases,
} from '../services/premium';
import { useAppStore } from '../store';
import { PurchasesPackage } from 'react-native-purchases';

const PREMIUM_FEATURES = [
  { icon: '🗺️', label: 'Crossed Paths', desc: 'See who you passed today' },
  { icon: '⏰', label: 'Delayed Likes', desc: 'Send at the perfect moment' },
  { icon: '♾️', label: 'Unlimited Likes', desc: 'Like as many as you want' },
  { icon: '⭐', label: 'Priority Discovery', desc: 'Appear higher in results' },
];

export default function Paywall() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setIsPremium } = useAppStore();

  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    getOfferings().then((pkgs) => {
      setPackages(pkgs);
      if (pkgs.length > 0) setSelected(pkgs[0].identifier);
      setLoading(false);
    });
  }, []);

  async function handlePurchase() {
    const pkg = packages.find((p) => p.identifier === selected);
    if (!pkg) return;

    setPurchasing(true);
    const result = await purchasePackage(pkg);
    setPurchasing(false);

    if (result.success) {
      setIsPremium(true);
      Alert.alert('Welcome to Premium! 🎉', 'You now have access to all premium features.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    }
  }

  async function handleRestore() {
    setPurchasing(true);
    const info = await restorePurchases();
    setPurchasing(false);
    if (info && Object.keys(info.entitlements.active).length > 0) {
      setIsPremium(true);
      Alert.alert('Restored!', 'Your purchases have been restored.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } else {
      Alert.alert('Nothing to restore', 'No previous purchases found.');
    }
  }

  const selectedPkg = packages.find((p) => p.identifier === selected);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Close button */}
      <Pressable style={styles.closeBtn} onPress={() => router.back()}>
        <Ionicons name="close" size={24} color="#555" />
      </Pressable>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.crownEmoji}>👑</Text>
          <Text style={styles.title}>IRL Premium</Text>
          <Text style={styles.subtitle}>
            Go further — see who you've crossed paths with and more.
          </Text>
        </View>

        {/* Features */}
        <View style={styles.featureList}>
          {PREMIUM_FEATURES.map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <View>
                <Text style={styles.featureLabel}>{f.label}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Plans */}
        {loading ? (
          <ActivityIndicator color="#6366f1" style={{ marginVertical: 24 }} />
        ) : packages.length === 0 ? (
          <Text style={styles.noPlansText}>
            Plans unavailable. Please check back later.
          </Text>
        ) : (
          <View style={styles.planList}>
            {packages.map((pkg) => (
              <Pressable
                key={pkg.identifier}
                style={[
                  styles.planCard,
                  selected === pkg.identifier && styles.planCardSelected,
                ]}
                onPress={() => setSelected(pkg.identifier)}
              >
                {pkg.packageType === 'ANNUAL' && (
                  <View style={styles.saveBadge}>
                    <Text style={styles.saveBadgeText}>Best Value</Text>
                  </View>
                )}
                <Text style={styles.planTitle}>{pkg.product.title}</Text>
                <Text style={styles.planPrice}>{pkg.product.priceString}</Text>
                {pkg.product.introPrice && (
                  <Text style={styles.planTrial}>
                    {pkg.product.introPrice.periodNumberOfUnits}-day free trial
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        )}

        {/* CTA */}
        <Pressable
          style={[
            styles.subscribeBtn,
            (purchasing || !selectedPkg) && styles.subscribeBtnDisabled,
          ]}
          onPress={handlePurchase}
          disabled={purchasing || !selectedPkg}
        >
          {purchasing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.subscribeBtnText}>
              {selectedPkg?.product.introPrice
                ? `Start Free Trial`
                : 'Subscribe Now'}
            </Text>
          )}
        </Pressable>

        <Pressable onPress={handleRestore} disabled={purchasing}>
          <Text style={styles.restoreText}>Restore purchases</Text>
        </Pressable>

        <Text style={styles.legalText}>
          Subscriptions auto-renew unless cancelled at least 24 hours before the renewal date. Manage subscriptions in your Apple ID settings.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  closeBtn: {
    position: 'absolute',
    top: 60,
    right: 16,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: 24, paddingTop: 40 },
  header: { alignItems: 'center', marginBottom: 32 },
  crownEmoji: { fontSize: 52, marginBottom: 12 },
  title: { color: '#fff', fontSize: 30, fontWeight: '900', marginBottom: 8 },
  subtitle: {
    color: '#888',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  featureList: {
    backgroundColor: '#141414',
    borderRadius: 16,
    padding: 16,
    gap: 16,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#1e1e1e',
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIcon: { fontSize: 26, width: 36, textAlign: 'center' },
  featureLabel: { color: '#fff', fontSize: 15, fontWeight: '600' },
  featureDesc: { color: '#555', fontSize: 13 },
  planList: { gap: 10, marginBottom: 24 },
  planCard: {
    backgroundColor: '#141414',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#2e2e2e',
    position: 'relative',
  },
  planCardSelected: { borderColor: '#6366f1', backgroundColor: '#1a1440' },
  saveBadge: {
    position: 'absolute',
    top: -10,
    right: 16,
    backgroundColor: '#6366f1',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  saveBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  planTitle: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 4 },
  planPrice: { color: '#6366f1', fontSize: 20, fontWeight: '800' },
  planTrial: { color: '#4ade80', fontSize: 13, marginTop: 4 },
  subscribeBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  subscribeBtnDisabled: { opacity: 0.5 },
  subscribeBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  restoreText: {
    color: '#555',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  noPlansText: {
    color: '#555',
    fontSize: 14,
    textAlign: 'center',
    marginVertical: 24,
  },
  legalText: {
    color: '#333',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});
