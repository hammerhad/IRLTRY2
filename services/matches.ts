import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { COL } from '../constants';
import { MatchDoc, UserProfile } from '../types';

export interface MatchWithProfile {
  match: MatchDoc;
  otherProfile: UserProfile;
}

// ─── Subscribe to Matches ─────────────────────────────────────────────────────

export function subscribeToMatches(
  uid: string,
  callback: (matches: MatchDoc[]) => void,
): () => void {
  // Firestore doesn't support OR queries on different fields in one compound query,
  // so we listen to two separate queries and merge
  let matches1: MatchDoc[] = [];
  let matches2: MatchDoc[] = [];

  const merge = () => {
    const all = [...matches1, ...matches2];
    all.sort((a, b) => (b.lastMessageAt ?? b.createdAt) - (a.lastMessageAt ?? a.createdAt));
    callback(all);
  };

  const q1 = query(
    collection(db, COL.MATCHES),
    where('uid1', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  const q2 = query(
    collection(db, COL.MATCHES),
    where('uid2', '==', uid),
    orderBy('createdAt', 'desc'),
  );

  const unsub1 = onSnapshot(q1, (snap) => {
    matches1 = snap.docs.map((d) => d.data() as MatchDoc);
    merge();
  });
  const unsub2 = onSnapshot(q2, (snap) => {
    matches2 = snap.docs.map((d) => d.data() as MatchDoc);
    merge();
  });

  return () => {
    unsub1();
    unsub2();
  };
}

// ─── Get Match ────────────────────────────────────────────────────────────────

export async function getMatch(matchId: string): Promise<MatchDoc | null> {
  const snap = await getDoc(doc(db, COL.MATCHES, matchId));
  if (!snap.exists()) return null;
  return snap.data() as MatchDoc;
}

// ─── Get Other User in Match ──────────────────────────────────────────────────

export function getOtherUid(match: MatchDoc, myUid: string): string {
  return match.uid1 === myUid ? match.uid2 : match.uid1;
}

// ─── Mark Messages as Read ───────────────────────────────────────────────────

export async function markMatchRead(matchId: string, uid: string): Promise<void> {
  await updateDoc(doc(db, COL.MATCHES, matchId), {
    [`unreadCounts.${uid}`]: 0,
  });
}
