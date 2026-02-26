import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  startAt,
  endAt,
  doc,
  getDoc,
} from 'firebase/firestore';
import { geohashQueryBounds } from 'geofire-common';
import { db } from './firebase';
import {
  COL,
  GEOHASH_QUERY_PRECISION,
  PRESENCE_STALE_MS,
} from '../constants';
import { PresenceDoc, UserProfile, NearbyUser } from '../types';
import { decodeGeohash, haversineDistance } from './location';

/**
 * Query nearby users from Firestore using geohash range queries.
 * Returns profiles within radiusMeters, excluding blocked UIDs.
 *
 * PRIVACY: Only presence docs (geohash buckets) are queried, never raw coords.
 * Approximate center of each geohash cell is used for distance computation.
 */
export async function fetchNearbyUsers(
  myUid: string,
  myLat: number,
  myLng: number,
  radiusMeters: number,
  blockedUids: string[],
  preference: string,
): Promise<NearbyUser[]> {
  // Widen the query radius slightly to account for geohash cell center offset
  const queryRadiusM = Math.max(radiusMeters + 100, 150);

  const bounds = geohashQueryBounds([myLat, myLng], queryRadiusM);
  const staleThreshold = Date.now() - PRESENCE_STALE_MS;

  const presenceResults: PresenceDoc[] = [];

  for (const [start, end] of bounds) {
    const q = query(
      collection(db, COL.PRESENCE),
      where('visible', '==', true),
      where('incognito', '==', false),
      orderBy('geohash'),
      startAt(start),
      endAt(end),
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const data = d.data() as PresenceDoc;
      if (data.uid !== myUid && data.timestamp >= staleThreshold) {
        presenceResults.push(data);
      }
    });
  }

  // Filter by blocked users and compute distances
  const filtered = presenceResults.filter(
    (p) => !blockedUids.includes(p.uid),
  );

  // Fetch profiles in parallel (batch)
  const profilePromises = filtered.map((p) =>
    getDoc(doc(db, COL.USERS, p.uid)),
  );
  const profileSnaps = await Promise.all(profilePromises);

  const results: NearbyUser[] = [];

  for (let i = 0; i < filtered.length; i++) {
    const presence = filtered[i];
    const profileSnap = profileSnaps[i];
    if (!profileSnap.exists()) continue;

    const profile = profileSnap.data() as UserProfile;

    // Apply preference filter
    if (!matchesPreference(profile.gender, preference)) continue;

    // Compute approximate distance using geohash cell center
    const center = decodeGeohash(presence.geohash9);
    const distanceMeters = haversineDistance(
      myLat, myLng,
      center.lat, center.lng,
    );

    // Apply tight radius filter
    if (distanceMeters > radiusMeters) continue;

    results.push({ profile, distanceMeters });
  }

  // Sort by distance ascending
  results.sort((a, b) => a.distanceMeters - b.distanceMeters);

  return results;
}

function matchesPreference(gender: string, preference: string): boolean {
  if (preference === 'everyone') return true;
  if (preference === 'men' && gender === 'man') return true;
  if (preference === 'women' && gender === 'woman') return true;
  if (preference === 'non-binary' && gender === 'non-binary') return true;
  return false;
}
