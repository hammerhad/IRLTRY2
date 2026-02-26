import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

/**
 * Triggered when a user deletes their Firebase Auth account.
 * Cleans up all associated Firestore data.
 */
export const onUserDeleted = functions.auth.user().onDelete(async (user) => {
  const uid = user.uid;
  console.log(`[Users] Cleaning up data for deleted user: ${uid}`);

  const batch = db.batch();

  // Delete profile
  batch.delete(db.collection('users').doc(uid));

  // Delete presence
  batch.delete(db.collection('presence').doc(uid));

  await batch.commit();

  // Delete crossed paths events (subcollection — must be done separately)
  await deleteCrossedPathsEvents(uid);

  // Optionally: mark likes from this user as cancelled
  await markLikesCancelled(uid);

  console.log(`[Users] Cleanup complete for ${uid}`);
});

async function deleteCrossedPathsEvents(uid: string): Promise<void> {
  const eventsRef = db.collection('crossedPaths').doc(uid).collection('events');
  const snap = await eventsRef.limit(500).get();

  if (snap.empty) return;

  const batch = db.batch();
  snap.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();

  // If there are more, they'll be cleaned by the cleanup function
}

async function markLikesCancelled(uid: string): Promise<void> {
  const sentLikesQuery = await db
    .collection('likes')
    .where('fromUid', '==', uid)
    .where('status', 'in', ['pending', 'sent'])
    .limit(200)
    .get();

  if (sentLikesQuery.empty) return;

  const batch = db.batch();
  sentLikesQuery.docs.forEach((doc) =>
    batch.update(doc.ref, { status: 'cancelled' }),
  );
  await batch.commit();
}
