import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAppStore } from '../store';

export default function Index() {
  const router = useRouter();
  const { user, profile, isLoading } = useAppStore();

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace('/(auth)/welcome');
    } else if (!profile || !profile.displayName) {
      router.replace('/(auth)/onboarding/profile');
    } else {
      router.replace('/(tabs)');
    }
  }, [user, profile, isLoading]);

  return null;
}
