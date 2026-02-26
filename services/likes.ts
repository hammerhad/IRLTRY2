import {
  collection,
  doc,
  setDoc,
  getDoc,
  query,
  where,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from './firebase';
import { COL, FREE_LIKES_PER_HOUR, PREMIUM_LIKES_PER_HOUR } from '../constants';
import { LikeDoc, LikeStatus } from '../types';

// ─── Send Like (immediate) ───────────────────────────────────────────────────

export async function sendLike(
  fromUid: string,
  toUid: string,
  isPremium: boolean,
): Promise<{ rateLimited: boolean; matchCreated: boolean }> {
  // Rate limiting check
  const allowed = await checkRateLimit(fromUid, isPremium);
  if (!allowed) return { rateLimited: true, matchCreated: false };

  const likeRef = doc(collection(db, COL.LIKES));
  const like: LikeDoc = {
    likeId: likeRef.id,
    fromUid,
    toUid,
    status: 'sent',
    sentAt: Date.now(),
    createdAt: Date.now(),
  };
  await setDoc(likeRef, like);

  // Check for mutual like → triggers Cloud Function to create match
  // The function handles this atomically; we just need to fire the like
  const checkMutual = httpsCallable(functions, 'checkMutualLike');
  const result = await checkMutual({ fromUid, toUid, likeId: likeRef.id });
  const data = result.data as { matchCreated: boolean };
  return { rateLimited: false, matchCreated: data.matchCreated ?? false };
}

// ─── Send Delayed Like (Premium) ─────────────────────────────────────────────

export async function sendDelayedLike(
  fromUid: string,
  toUid: string,
  delayMinutes: number,
): Promise<void> {
  const scheduledAt = Date.now() + delayMinutes * 60_000;

  const likeRef = doc(collection(db, COL.LIKES));
  const like: LikeDoc = {
    likeId: likeRef.id,
    fromUid,
    toUid,
    status: 'pending',
    scheduledAt,
    createdAt: Date.now(),
  };
  await setDoc(likeRef, like);
}

// ─── Check if Already Liked ───────────────────────────────────────────────────

export async function hasLiked(fromUid: string, toUid: string): Promise<boolean> {
  const q = query(
    collection(db, COL.LIKES),
    where('fromUid', '==', fromUid),
    where('toUid', '==', toUid),
    where('status', 'in', ['sent', 'pending']),
  );
  const snap = await getDocs(q);
  return !snap.empty;
}

// ─── Rate Limiting ────────────────────────────────────────────────────────────

async function checkRateLimit(uid: string, isPremium: boolean): Promise<boolean> {
  const oneHourAgo = Date.now() - 60 * 60_000;
  const maxLikes = isPremium ? PREMIUM_LIKES_PER_HOUR : FREE_LIKES_PER_HOUR;

  const q = query(
    collection(db, COL.LIKES),
    where('fromUid', '==', uid),
    where('sentAt', '>=', oneHourAgo),
  );
  const snap = await getDocs(q);
  return snap.size < maxLikes;
}
