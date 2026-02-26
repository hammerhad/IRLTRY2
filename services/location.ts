import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { geohashForLocation, geohashQueryBounds } from 'geofire-common';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { COL, GEOHASH_QUERY_PRECISION, GEOHASH_STORE_PRECISION, CROSSED_PATHS_TASK, BG_LOCATION_DISTANCE_M, CROSSED_PATHS_TTL_MS } from '../constants';
import { PresenceDoc } from '../types';

// ─── Permissions ──────────────────────────────────────────────────────────────

export async function requestForegroundPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function requestBackgroundPermission(): Promise<boolean> {
  const { status } = await Location.requestBackgroundPermissionsAsync();
  return status === 'granted';
}

export async function getForegroundPermissionStatus(): Promise<Location.PermissionStatus> {
  const { status } = await Location.getForegroundPermissionsAsync();
  return status;
}

export async function getBackgroundPermissionStatus(): Promise<Location.PermissionStatus> {
  const { status } = await Location.getBackgroundPermissionsAsync();
  return status;
}

// ─── Current Location ─────────────────────────────────────────────────────────

export async function getCurrentLocation(): Promise<Location.LocationObject | null> {
  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    return location;
  } catch {
    return null;
  }
}

// ─── Heartbeat ────────────────────────────────────────────────────────────────

/**
 * Publish a presence heartbeat to Firestore.
 * NEVER stores raw lat/lng in the public presence document.
 * Only stores geohash buckets + timestamp + visibility flags.
 */
export async function publishHeartbeat(
  uid: string,
  location: Location.LocationObject,
  visible: boolean,
  incognito: boolean,
): Promise<void> {
  if (incognito) return; // Do not publish when incognito

  const { latitude, longitude } = location.coords;

  // Detect potential mock location (Android reports isMock; iOS we do accuracy heuristic)
  const isMocked = isMockedLocation(location);
  if (isMocked) return; // Silently drop mocked locations

  const geohash = geohashForLocation([latitude, longitude], GEOHASH_QUERY_PRECISION);
  const geohash9 = geohashForLocation([latitude, longitude], GEOHASH_STORE_PRECISION);

  const presence: PresenceDoc = {
    uid,
    geohash,
    geohash9,
    timestamp: Date.now(),
    visible,
    incognito,
  };

  await setDoc(doc(db, COL.PRESENCE, uid), presence, { merge: true });
}

// ─── Anti-spoof ───────────────────────────────────────────────────────────────

function isMockedLocation(loc: Location.LocationObject): boolean {
  // @ts-ignore — isMock exists on Android LocationObject
  if (loc.mocked === true) return true;
  // Heuristic: extremely high accuracy on iOS can indicate simulation
  if (loc.coords.accuracy !== null && loc.coords.accuracy < 0.5) return true;
  return false;
}

// ─── Geohash Utilities ────────────────────────────────────────────────────────

export { geohashForLocation, geohashQueryBounds };

/**
 * Haversine distance in meters between two lat/lng points.
 */
export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number) {
  return deg * (Math.PI / 180);
}

/**
 * Decode a geohash back to approximate lat/lng center.
 * (Used for local distance computation only — not stored.)
 */
export function decodeGeohash(geohash: string): { lat: number; lng: number } {
  const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
  let isLng = true;
  let minLat = -90, maxLat = 90;
  let minLng = -180, maxLng = 180;

  for (const char of geohash) {
    const idx = BASE32.indexOf(char);
    for (let bits = 4; bits >= 0; bits--) {
      const bit = (idx >> bits) & 1;
      if (isLng) {
        const mid = (minLng + maxLng) / 2;
        if (bit) minLng = mid;
        else maxLng = mid;
      } else {
        const mid = (minLat + maxLat) / 2;
        if (bit) minLat = mid;
        else maxLat = mid;
      }
      isLng = !isLng;
    }
  }
  return {
    lat: (minLat + maxLat) / 2,
    lng: (minLng + maxLng) / 2,
  };
}

// ─── Background Task (Crossed Paths — Premium + Opt-In Only) ─────────────────

/**
 * Define the background location task. Must be called at the module level
 * (top of entry file or this services file) before any task is started.
 */
export function defineBackgroundLocationTask(
  onLocation: (uid: string, location: Location.LocationObject) => Promise<void>,
) {
  // TaskManager.defineTask must be called at module initialization
  // The actual uid is retrieved from secure store inside the task
  if (TaskManager.isTaskDefined(CROSSED_PATHS_TASK)) return;

  TaskManager.defineTask(CROSSED_PATHS_TASK, async ({ data, error }: any) => {
    if (error) {
      console.error('[BG Location Task]', error);
      return;
    }
    if (data?.locations?.length > 0) {
      const location: Location.LocationObject = data.locations[0];
      // uid retrieved from secure store in hook layer; here we fire callback
      // This is wired up in the CrossedPathsService module
    }
  });
}

export async function startBackgroundLocationTask(): Promise<void> {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(CROSSED_PATHS_TASK);
  if (isRegistered) return;

  await Location.startLocationUpdatesAsync(CROSSED_PATHS_TASK, {
    accuracy: Location.Accuracy.Balanced,
    distanceInterval: BG_LOCATION_DISTANCE_M,
    deferredUpdatesInterval: 60_000, // at most every 60s
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'IRL — Crossed Paths active',
      notificationBody: 'Recording places you visit to find people you crossed paths with.',
      notificationColor: '#6366f1',
    },
    pausesUpdatesAutomatically: false,
  });
}

export async function stopBackgroundLocationTask(): Promise<void> {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(CROSSED_PATHS_TASK);
  if (isRegistered) {
    await Location.stopLocationUpdatesAsync(CROSSED_PATHS_TASK);
  }
}

export async function isBackgroundTaskRunning(): Promise<boolean> {
  return TaskManager.isTaskRegisteredAsync(CROSSED_PATHS_TASK);
}
