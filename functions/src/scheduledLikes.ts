import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

/**
 * Runs every minute to process delayed likes that are due.
 * Converts 'pending' likes with scheduledAt <= now into 'sent' likes
 * and checks for mutual likes.
 */
export const processScheduledLikes = functions.scheduler
  .onSchedule('every 1 minutes', async () => {
    const now = Date.now();

    // Find all pending likes that are due
    const dueLikesQuery = await db
      .collection('likes')
      .where('status', '==', 'pending')
      .where('scheduledAt', '<=', now)
      .limit(100)
      .get();

    if (dueLikesQuery.empty) return;

    console.log(`Processing ${dueLikesQuery.size} scheduled likes`);

    for (const likeDoc of dueLikesQuery.docs) {
      const like = likeDoc.data();
      const { fromUid, toUid } = like;

      const batch = db.batch();

      // Update like status to sent
      batch.update(likeDoc.ref, {
        status: 'sent',
        sentAt: now,
      });

      await batch.commit();

      // Check for mutual like
      const reverseLikeQuery = await db
        .collection('likes')
        .where('fromUid', '==', toUid)
        .where('toUid', '==', fromUid)
        .where('status', '==', 'sent')
        .limit(1)
        .get();

      if (!reverseLikeQuery.empty) {
        // Create match
        const matchId = [fromUid, toUid].sort().join('_');
        const matchRef = db.collection('matches').doc(matchId);
        const existingMatch = await matchRef.get();

        if (!existingMatch.exists) {
          const matchBatch = db.batch();
          matchBatch.set(matchRef, {
            matchId,
            uid1: fromUid,
            uid2: toUid,
            createdAt: now,
            lastMessage: null,
            lastMessageAt: null,
            unreadCounts: { [fromUid]: 0, [toUid]: 0 },
          });
          matchBatch.update(likeDoc.ref, { status: 'matched' });
          matchBatch.update(reverseLikeQuery.docs[0].ref, { status: 'matched' });
          await matchBatch.commit();

          // Send notifications
          await sendDelayedLikeNotification(fromUid, toUid, matchId);
        }
      } else {
        // Send notification to recipient about the like
        await sendLikeNotification(fromUid, toUid);
      }
    }
  });

async function sendDelayedLikeNotification(
  fromUid: string,
  toUid: string,
  matchId: string,
): Promise<void> {
  const [senderProfile, recipientProfile] = await Promise.all([
    db.collection('users').doc(fromUid).get(),
    db.collection('users').doc(toUid).get(),
  ]);

  const sender = senderProfile.data();
  const recipient = recipientProfile.data();

  const notifications: admin.messaging.Message[] = [];

  // Notify both about the match
  if (sender?.pushToken) {
    notifications.push({
      token: sender.pushToken,
      notification: {
        title: "It's a match! 🎉",
        body: `Your delayed like landed — ${recipient?.displayName ?? 'they'} liked you back!`,
      },
      data: { matchId, type: 'match' },
    });
  }

  if (recipient?.pushToken) {
    notifications.push({
      token: recipient.pushToken,
      notification: {
        title: "It's a match! 🎉",
        body: `${sender?.displayName ?? 'Someone nearby'} liked you!`,
      },
      data: { matchId, type: 'match' },
    });
  }

  await Promise.allSettled(
    notifications.map((n) => admin.messaging().send(n)),
  );
}

async function sendLikeNotification(
  fromUid: string,
  toUid: string,
): Promise<void> {
  const [senderProfile, recipientProfile] = await Promise.all([
    db.collection('users').doc(fromUid).get(),
    db.collection('users').doc(toUid).get(),
  ]);

  const sender = senderProfile.data();
  const recipient = recipientProfile.data();

  if (!recipient?.pushToken) return;

  await admin.messaging().send({
    token: recipient.pushToken,
    notification: {
      title: 'You have a new like! 💜',
      body: `${sender?.displayName ?? 'Someone nearby'} liked you.`,
    },
    data: { type: 'like', fromUid },
  });
}
