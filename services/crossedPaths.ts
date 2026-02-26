import {
  collection,
  doc,
  setDoc,
  query,
  where,
  getDocs,
  orderBy,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { geohashForLocation, geohashQueryBounds } from 'geofire-common';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { db } from './firebase';
import {
  COL,
  GEOHASH_QUERY_PRECISION,
  CROSSED_PATHS_TASK,
  CROSSED_PATHS_TTL_MS,
  BG_LOCATION_DISTANCE_M,
} from '../constants';
import { CrossedPathEvent, UserProfile, CrossedPathsMatch } from '../types';
import { decodeGeohash, haversineDistance } from './location';

// ─── Record a Crossed Paths Event ────────────────────────────────────────────

export async function recordCrossedPathsEvent(
  uid: string,
  latitude: number,
  longitude: number,
): Promise<void> {
  const bucket = geohashForLocation([latitude, longitude], GEOHASH_QUERY_PRECISION);
  const now = Date.now();
  const eventRef = doc(collection(db, COL.CROSSED_PATHS, uid, COL.EVENTS));

  const event: CrossedPathEvent = {
    eventId: eventRef.id,
    uid,
    bucket,
    timestamp: now,
    expiresAt: now + CROSSED_PATHS_TTL_MS,
  };

  await setDoc(eventRef, event);
}

// ─── Fetch My Timeline ────────────────────────────────────────────────────────

export async function getMyBucketTimeline(uid: string): Promise<CrossedPathEvent[]> {
  const cutoff = Date.now() - CROSSED_PATHS_TTL_MS;
  const q = query(
    collection(db, COL.CROSSED_PATHS, uid, COL.EVENTS),
    where('timestamp', '>=', cutoff),
    orderBy('timestamp', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as CrossedPathEvent);
}

// ─── Find Who Crossed Paths ───────────────────────────────────────────────────

export async function findCrossedPaths(
  uid: string,
  myTimeline: CrossedPathEvent[],
): Promise<CrossedPathsMatch[]> {
  if (myTimeline.length === 0) return [];

  // Get unique buckets from my timeline
  const myBuckets = new Set(myTimeline.map((e) => e.bucket));
  const matchMap = new Map<string, { firstCrossed: number; lastCrossed: number; overlapCount: number }>();

  // For each bucket, query presence/events of other users
  for (const bucket of myBuckets) {
    // Query nearby geohash bounds around this bucket
    const center = decodeGeohash(bucket);
    const bounds = geohashQueryBounds([center.lat, center.lng], 100);
    const cutoff = Date.now() - CROSSED_PATHS_TTL_MS;

    // Find my events in this bucket time range
    const myBucketEvents = myTimeline.filter((e) => e.bucket === bucket);

    for (const [start, end] of bounds) {
      // Query other users' presence docs that match this geohash bucket range
      const q = query(
        collection(db, COL.PRESENCE),
        where('geohash', '>=', start),
        where('geohash', '<=', end),
        where('timestamp', '>=', cutoff),
        where('visible', '==', true),
      );
      const snap = await getDocs(q);

      snap.forEach((d) => {
        const presence = d.data();
        if (presence.uid === uid) return; // skip self

        // Check temporal overlap — did they emit a heartbeat close in time to one of my events?
        for (const myEvent of myBucketEvents) {
          const timeDelta = Math.abs(presence.timestamp - myEvent.timestamp);
          if (timeDelta <= 10 * 60_000) {
            // Within 10 minutes = crossed paths
            const existing = matchMap.get(presence.uid);
            if (!existing) {
              matchMap.set(presence.uid, {
                firstCrossed: myEvent.timestamp,
                lastCrossed: myEvent.timestamp,
                overlapCount: 1,
              });
            } else {
              matchMap.set(presence.uid, {
                firstCrossed: Math.min(existing.firstCrossed, myEvent.timestamp),
                lastCrossed: Math.max(existing.lastCrossed, myEvent.timestamp),
                overlapCount: existing.overlapCount + 1,
              });
            }
          }
        }
      });
    }
  }

  if (matchMap.size === 0) return [];

  // Fetch profiles
  const results: CrossedPathsMatch[] = [];
  const profilePromises = Array.from(matchMap.keys()).map(async (otherUid) => {
    const profileSnap = await getDocs(
      query(collection(db, COL.USERS), where('uid', '==', otherUid)),
    );
    if (profileSnap.empty) return;
    const profile = profileSnap.docs[0].data() as UserProfile;
    const stats = matchMap.get(otherUid)!;
    results.push({ uid: otherUid, profile, ...stats });
  });

  await Promise.all(profilePromises);
  results.sort((a, b) => b.lastCrossed - a.lastCrossed);
  return results;
}

// ─── Delete All History ───────────────────────────────────────────────────────

export async function deleteCrossedPathsHistory(uid: string): Promise<void> {
  const q = query(collection(db, COL.CROSSED_PATHS, uid, COL.EVENTS));
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}

// ─── Background Task Definition (must be module-level) ───────────────────────

let _bgUid: string | null = null;

export function setBgUid(uid: string | null) {
  _bgUid = uid;
}

// Define the task at module level so TaskManager can find it
TaskManager.defineTask(CROSSED_PATHS_TASK, async ({ data, error }: any) => {
  if (error) {
    console.error('[Crossed Paths BG]', error.message);
    return;
  }
  const uid = _bgUid;
  if (!uid) return;

  const locations: Location.LocationObject[] = data?.locations ?? [];
  for (const loc of locations) {
    const { latitude, longitude } = loc.coords;
    await recordCrossedPathsEvent(uid, latitude, longitude);
  }
});
