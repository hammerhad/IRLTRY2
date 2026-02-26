import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

interface CheckMutualLikeData {
  fromUid: string;
  toUid: string;
  likeId: string;
}

/**
 * Called when a user sends a like.
 * Checks if there's a mutual like and atomically creates a match if so.
 */
export const checkMutualLike = functions.https.onCall(
  async (request): Promise<{ matchCreated: boolean; matchId?: string }> => {
    // Authenticate caller
    if (!request.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Must be authenticated');
    }

    const data = request.data as CheckMutualLikeData;
    const { fromUid, toUid, likeId } = data;

    if (!fromUid || !toUid || !likeId) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
    }

    // Verify caller is the sender
    if (request.auth.uid !== fromUid) {
      throw new functions.https.HttpsError('permission-denied', 'Unauthorized');
    }

    // Check for reverse like (toUid → fromUid)
    const reverseLikeQuery = await db
      .collection('likes')
      .where('fromUid', '==', toUid)
      .where('toUid', '==', fromUid)
      .where('status', '==', 'sent')
      .limit(1)
      .get();

    if (reverseLikeQuery.empty) {
      return { matchCreated: false };
    }

    // Mutual like found — create match atomically
    const matchId = [fromUid, toUid].sort().join('_');
    const matchRef = db.collection('matches').doc(matchId);

    // Check if match already exists
    const existingMatch = await matchRef.get();
    if (existingMatch.exists) {
      return { matchCreated: true, matchId };
    }

    const batch = db.batch();

    // Create match document
    batch.set(matchRef, {
      matchId,
      uid1: fromUid,
      uid2: toUid,
      createdAt: Date.now(),
      lastMessage: null,
      lastMessageAt: null,
      unreadCounts: { [fromUid]: 0, [toUid]: 0 },
    });

    // Update both likes to 'matched' status
    batch.update(db.collection('likes').doc(likeId), { status: 'matched' });
    batch.update(reverseLikeQuery.docs[0].ref, { status: 'matched' });

    await batch.commit();

    // Send push notifications to both users
    await sendMatchNotifications(fromUid, toUid, matchId);

    return { matchCreated: true, matchId };
  }
);

async function sendMatchNotifications(
  uid1: string,
  uid2: string,
  matchId: string,
): Promise<void> {
  const [profile1, profile2] = await Promise.all([
    db.collection('users').doc(uid1).get(),
    db.collection('users').doc(uid2).get(),
  ]);

  const p1 = profile1.data();
  const p2 = profile2.data();

  const notifications: admin.messaging.Message[] = [];

  if (p1?.pushToken) {
    notifications.push({
      token: p1.pushToken,
      notification: {
        title: "It's a match! 🎉",
        body: `You and ${p2?.displayName ?? 'someone nearby'} liked each other.`,
      },
      data: { matchId, type: 'match' },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
          },
        },
      },
    });
  }

  if (p2?.pushToken) {
    notifications.push({
      token: p2.pushToken,
      notification: {
        title: "It's a match! 🎉",
        body: `You and ${p1?.displayName ?? 'someone nearby'} liked each other.`,
      },
      data: { matchId, type: 'match' },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
          },
        },
      },
    });
  }

  if (notifications.length > 0) {
    await Promise.allSettled(
      notifications.map((n) => admin.messaging().send(n)),
    );
  }
}
