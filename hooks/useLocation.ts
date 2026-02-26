import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAppStore } from '../store';
import {
  requestForegroundPermission,
  getForegroundPermissionStatus,
  getCurrentLocation,
  publishHeartbeat,
  geohashForLocation,
} from '../services/location';
import { HEARTBEAT_INTERVAL_MS, GEOHASH_QUERY_PRECISION } from '../constants';

export function useLocationHeartbeat() {
  const {
    user,
    profile,
    hasLocationPermission,
    setLocationPermission,
    setCurrentLocation,
  } = useAppStore();

  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const startHeartbeat = useCallback(async () => {
    if (!user || !profile) return;

    const permStatus = await getForegroundPermissionStatus();
    if (permStatus !== 'granted') return;

    const location = await getCurrentLocation();
    if (!location) return;

    const { latitude, longitude } = location.coords;
    const geohash = geohashForLocation([latitude, longitude], GEOHASH_QUERY_PRECISION);
    setCurrentLocation(geohash, latitude, longitude);

    if (profile.visible && !profile.incognito) {
      await publishHeartbeat(user.uid, location, profile.visible, profile.incognito).catch(
        console.warn,
      );
    }

    // Schedule periodic heartbeat
    if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    heartbeatRef.current = setInterval(async () => {
      const loc = await getCurrentLocation();
      if (!loc || !user || !profile) return;
      const { latitude: lat, longitude: lng } = loc.coords;
      const gh = geohashForLocation([lat, lng], GEOHASH_QUERY_PRECISION);
      setCurrentLocation(gh, lat, lng);
      if (profile.visible && !profile.incognito) {
        await publishHeartbeat(user.uid, loc, profile.visible, profile.incognito).catch(
          console.warn,
        );
      }
    }, HEARTBEAT_INTERVAL_MS);
  }, [user, profile]);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  // Request permission on mount
  useEffect(() => {
    (async () => {
      const granted = await requestForegroundPermission();
      setLocationPermission(granted);
    })();
  }, []);

  // Start/stop heartbeat based on permission and app state
  useEffect(() => {
    if (!hasLocationPermission || !user || !profile) return;
    startHeartbeat();

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextState === 'active'
      ) {
        startHeartbeat();
      } else if (nextState.match(/inactive|background/)) {
        stopHeartbeat();
      }
      appStateRef.current = nextState;
    });

    return () => {
      stopHeartbeat();
      subscription.remove();
    };
  }, [hasLocationPermission, user?.uid, profile?.visible, profile?.incognito]);
}
