import Purchases, {
  PurchasesPackage,
  CustomerInfo,
  LOG_LEVEL,
} from 'react-native-purchases';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { COL, REVENUECAT_OFFERING } from '../constants';

let initialized = false;

// ─── Initialize RevenueCat ────────────────────────────────────────────────────

export async function initializePurchases(uid: string): Promise<void> {
  if (initialized) return;

  const apiKey = Constants.expoConfig?.extra?.revenueCatApiKey ?? '';
  if (!apiKey) {
    console.warn('[Premium] RevenueCat API key not set');
    return;
  }

  if (__DEV__) {
    await Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  }

  await Purchases.configure({ apiKey, appUserID: uid });
  initialized = true;
}

// ─── Get Offerings ────────────────────────────────────────────────────────────

export async function getOfferings(): Promise<PurchasesPackage[]> {
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current?.availablePackages ?? [];
  } catch (err) {
    console.error('[Premium] getOfferings error', err);
    return [];
  }
}

// ─── Purchase ────────────────────────────────────────────────────────────────

export async function purchasePackage(
  pkg: PurchasesPackage,
): Promise<{ success: boolean; customerInfo?: CustomerInfo }> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return { success: true, customerInfo };
  } catch (err: any) {
    if (!err.userCancelled) {
      console.error('[Premium] purchase error', err);
    }
    return { success: false };
  }
}

// ─── Restore Purchases ────────────────────────────────────────────────────────

export async function restorePurchases(): Promise<CustomerInfo | null> {
  try {
    return await Purchases.restorePurchases();
  } catch {
    return null;
  }
}

// ─── Check Entitlement ────────────────────────────────────────────────────────

export async function checkPremiumEntitlement(): Promise<boolean> {
  try {
    const info = await Purchases.getCustomerInfo();
    return !!info.entitlements.active['premium'];
  } catch {
    return false;
  }
}

// ─── Sync Tier to Firestore ───────────────────────────────────────────────────

export async function syncSubscriptionTier(uid: string): Promise<boolean> {
  const isPremium = await checkPremiumEntitlement();
  await setDoc(
    doc(db, COL.USERS, uid),
    { subscriptionTier: isPremium ? 'premium' : 'free', updatedAt: Date.now() },
    { merge: true },
  );
  return isPremium;
}

// ─── Customer Info Listener ───────────────────────────────────────────────────

export function subscribeToCustomerInfo(
  callback: (info: CustomerInfo) => void,
): () => void {
  return Purchases.addCustomerInfoUpdateListener(callback);
}
