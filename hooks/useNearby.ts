import { useEffect, useCallback } from 'react';
import { useAppStore } from '../store';
import { fetchNearbyUsers } from '../services/discovery';
import { NearbyUser } from '../types';

export function useNearby() {
  const {
    user,
    profile,
    currentLat,
    currentLng,
    settings,
    nearbyUsers,
    isRefreshing,
    setNearbyUsers,
    setIsRefreshing,
  } = useAppStore();

  const refresh = useCallback(async () => {
    if (!user || !profile || currentLat === null || currentLng === null) return;
    if (isRefreshing) return;

    setIsRefreshing(true);
    try {
      const users = await fetchNearbyUsers(
        user.uid,
        currentLat,
        currentLng,
        settings.discoveryRadiusMeters,
        profile.blockedUids ?? [],
        profile.preference,
      );
      setNearbyUsers(users);
    } catch (err) {
      console.error('[useNearby]', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [user?.uid, profile, currentLat, currentLng, settings.discoveryRadiusMeters]);

  // Auto-refresh when location changes
  useEffect(() => {
    if (currentLat !== null && currentLng !== null) {
      refresh();
    }
  }, [currentLat, currentLng, settings.discoveryRadiusMeters]);

  return { nearbyUsers, isRefreshing, refresh };
}
