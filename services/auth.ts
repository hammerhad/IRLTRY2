import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  User,
  updateProfile,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile } from '../types';
import { COL } from '../constants';

// ─── Auth Listeners ───────────────────────────────────────────────────────────

export function subscribeToAuthState(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// ─── Sign Up ──────────────────────────────────────────────────────────────────

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  return cred.user;
}

// ─── Sign In ──────────────────────────────────────────────────────────────────

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

// ─── Sign Out ─────────────────────────────────────────────────────────────────

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

// ─── Password Reset ───────────────────────────────────────────────────────────

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

// ─── Profile ──────────────────────────────────────────────────────────────────

export async function createUserProfile(
  uid: string,
  profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const now = Date.now();
  const profileDoc: UserProfile = {
    ...profile,
    uid,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, COL.USERS, uid), profileDoc);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, COL.USERS, uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<UserProfile>,
): Promise<void> {
  await setDoc(
    doc(db, COL.USERS, uid),
    { ...updates, updatedAt: Date.now() },
    { merge: true },
  );
}

// ─── Account Deletion ─────────────────────────────────────────────────────────

export async function deleteAccount(password: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('No authenticated user');

  // Re-authenticate before deletion
  const cred = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, cred);

  const uid = user.uid;
  const batch = writeBatch(db);

  // Delete user profile
  batch.delete(doc(db, COL.USERS, uid));
  // Delete presence
  batch.delete(doc(db, COL.PRESENCE, uid));

  await batch.commit();

  // Delete crossed paths subcollection events
  // (Cloud Function cleanup handles the rest)
  await deleteUser(user);
}

// ─── Block / Report ───────────────────────────────────────────────────────────

export async function blockUser(
  myUid: string,
  targetUid: string,
): Promise<void> {
  const myRef = doc(db, COL.USERS, myUid);
  const mySnap = await getDoc(myRef);
  if (!mySnap.exists()) return;
  const current = (mySnap.data() as UserProfile).blockedUids ?? [];
  if (!current.includes(targetUid)) {
    await setDoc(
      myRef,
      { blockedUids: [...current, targetUid], updatedAt: Date.now() },
      { merge: true },
    );
  }
}

export async function reportUser(
  reporterUid: string,
  reportedUid: string,
  reason: string,
  details?: string,
): Promise<void> {
  const reportRef = doc(collection(db, COL.REPORTS));
  await setDoc(reportRef, {
    reportId: reportRef.id,
    reporterUid,
    reportedUid,
    reason,
    details: details ?? '',
    createdAt: Date.now(),
  });
}
