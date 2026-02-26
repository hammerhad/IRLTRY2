import { useEffect } from 'react';
import { useAppStore } from '../store';
import { subscribeToAuthState, getUserProfile } from '../services/auth';
import { registerPushToken } from '../services/notifications';
import { initializePurchases, checkPremiumEntitlement } from '../services/premium';

export function useAuthInit() {
  const { setUser, setProfile, setIsLoading, setIsPremium } = useAppStore();

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (user) => {
      setUser(user);

      if (user) {
        // Fetch profile
        const profile = await getUserProfile(user.uid);
        setProfile(profile);

        // Register push token
        await registerPushToken(user.uid).catch(console.warn);

        // Initialize premium
        await initializePurchases(user.uid).catch(console.warn);
        const premium = await checkPremiumEntitlement().catch(() => false);
        setIsPremium(premium);
      } else {
        setProfile(null);
        setIsPremium(false);
      }

      setIsLoading(false);
    });

    return unsubscribe;
  }, []);
}
