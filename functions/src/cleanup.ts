import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

const CROSSED_PATHS_TTL_MS = 24 * 60 * 60_000; // 24 hours
const PRESENCE_STALE_MS = 30 * 60_000; // 30 minutes

/**
 * Runs daily to clean up expired data:
 * 1. Expired Crossed Paths events (> 24h old)
 * 2. Stale presence documents
 * 3. Expired pending likes
 */
export const cleanupExpiredData = functions.scheduler.onSchedule(
  'every 24 hours',
  async () => {
    const now = Date.now();

    // 1. Clean up crossed paths events
    await cleanupCrossedPaths(now);

    // 2. Clean up stale presence documents
    await cleanupStalePresence(now);

    // 3. Clean up expired pending likes
    await cleanupExpiredLikes(now);

    console.log('[Cleanup] Completed successfully');
  },
);

async function cleanupCrossedPaths(now: number): Promise<void> {
  const cutoff = now - CROSSED_PATHS_TTL_MS;

  // Note: This requires querying subcollections. In production,
  // use a collectionGroup query if Firestore rules allow it,
  // or use a Cloud Firestore TTL policy (recommended).
  const expiredQuery = await db
    .collectionGroup('events')
    .where('timestamp', '<=', cutoff)
    .limit(500)
    .get();

  if (expiredQuery.empty) {
    console.log('[Cleanup] No expired crossed paths events');
    return;
  }

  const batches: FirebaseFirestore.WriteBatch[] = [];
  let currentBatch = db.batch();
  let opCount = 0;

  expiredQuery.docs.forEach((doc) => {
    currentBatch.delete(doc.ref);
    opCount++;
    if (opCount >= 499) {
      batches.push(currentBatch);
      currentBatch = db.batch();
      opCount = 0;
    }
  });

  if (opCount > 0) batches.push(currentBatch);

  await Promise.all(batches.map((b) => b.commit()));
  console.log(`[Cleanup] Deleted ${expiredQuery.size} crossed paths events`);
}

async function cleanupStalePresence(now: number): Promise<void> {
  const staleThreshold = now - PRESENCE_STALE_MS;

  const staleQuery = await db
    .collection('presence')
    .where('timestamp', '<=', staleThreshold)
    .limit(500)
    .get();

  if (staleQuery.empty) {
    console.log('[Cleanup] No stale presence documents');
    return;
  }

  const batch = db.batch();
  staleQuery.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
  console.log(`[Cleanup] Deleted ${staleQuery.size} stale presence docs`);
}

async function cleanupExpiredLikes(now: number): Promise<void> {
  // Expire pending likes that are more than 2 hours past their scheduledAt
  const expiryCutoff = now - 2 * 60 * 60_000;

  const expiredLikesQuery = await db
    .collection('likes')
    .where('status', '==', 'pending')
    .where('scheduledAt', '<=', expiryCutoff)
    .limit(500)
    .get();

  if (expiredLikesQuery.empty) {
    console.log('[Cleanup] No expired likes');
    return;
  }

  const batch = db.batch();
  expiredLikesQuery.docs.forEach((doc) =>
    batch.update(doc.ref, { status: 'expired' }),
  );
  await batch.commit();
  console.log(`[Cleanup] Expired ${expiredLikesQuery.size} pending likes`);
}
