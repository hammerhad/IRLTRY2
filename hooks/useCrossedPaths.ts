import { useEffect, useCallback } from 'react';
import { useAppStore } from '../store';
import {
  getMyBucketTimeline,
  findCrossedPaths,
  setBgUid,
} from '../services/crossedPaths';
import {
  startBackgroundLocationTask,
  stopBackgroundLocationTask,
  requestBackgroundPermission,
  getBackgroundPermissionStatus,
} from '../services/location';

export function useCrossedPaths() {
  const {
    user,
    profile,
    isPremium,
    crossedPaths,
    isLoading,
    setCrossedPaths,
    setIsLoading,
    setBackgroundPermission,
    hasBackgroundPermission,
  } = useAppStore();

  const crossedPathsEnabled =
    isPremium && (profile?.crossedPathsEnabled ?? false);

  // Manage background task based on toggle
  useEffect(() => {
    if (!user) return;

    setBgUid(crossedPathsEnabled ? user.uid : null);

    if (crossedPathsEnabled) {
      startBackgroundLocationTask().catch(console.warn);
    } else {
      stopBackgroundLocationTask().catch(console.warn);
    }
  }, [crossedPathsEnabled, user?.uid]);

  // Check background permission status
  useEffect(() => {
    getBackgroundPermissionStatus().then((status) => {
      setBackgroundPermission(status === 'granted');
    });
  }, []);

  const requestBgPermission = useCallback(async (): Promise<boolean> => {
    const granted = await requestBackgroundPermission();
    setBackgroundPermission(granted);
    return granted;
  }, []);

  const loadCrossedPaths = useCallback(async () => {
    if (!user || !crossedPathsEnabled) return;
    setIsLoading(true);
    try {
      const timeline = await getMyBucketTimeline(user.uid);
      const results = await findCrossedPaths(user.uid, timeline);
      setCrossedPaths(results);
    } catch (err) {
      console.error('[useCrossedPaths]', err);
    } finally {
      setIsLoading(false);
    }
  }, [user?.uid, crossedPathsEnabled]);

  useEffect(() => {
    if (crossedPathsEnabled) {
      loadCrossedPaths();
    }
  }, [crossedPathsEnabled]);

  return {
    crossedPaths,
    isLoading,
    crossedPathsEnabled,
    hasBackgroundPermission,
    requestBgPermission,
    refresh: loadCrossedPaths,
  };
}
