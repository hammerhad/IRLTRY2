import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  serverTimestamp,
  limit,
  startAfter,
  DocumentSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import { COL } from '../constants';
import { Message, MessageType } from '../types';

const MESSAGES_PAGE_SIZE = 40;

// ─── Subscribe to Messages ────────────────────────────────────────────────────

export function subscribeToMessages(
  matchId: string,
  callback: (messages: Message[]) => void,
): () => void {
  const q = query(
    collection(db, COL.CHATS, matchId, COL.MESSAGES),
    orderBy('timestamp', 'asc'),
    limit(MESSAGES_PAGE_SIZE),
  );

  return onSnapshot(q, (snap) => {
    const messages = snap.docs.map((d) => d.data() as Message);
    callback(messages);
  });
}

// ─── Send Message ─────────────────────────────────────────────────────────────

export async function sendMessage(
  matchId: string,
  fromUid: string,
  text: string,
  type: MessageType = 'text',
): Promise<void> {
  const msgRef = doc(collection(db, COL.CHATS, matchId, COL.MESSAGES));
  const message: Message = {
    msgId: msgRef.id,
    matchId,
    fromUid,
    type,
    text,
    timestamp: Date.now(),
    read: false,
  };

  await addDoc(collection(db, COL.CHATS, matchId, COL.MESSAGES), message);

  // Update last message on match doc
  await updateDoc(doc(db, COL.MATCHES, matchId), {
    lastMessage: text,
    lastMessageAt: Date.now(),
  });
}

// ─── Mark Messages Read ───────────────────────────────────────────────────────

export async function markMessagesRead(
  matchId: string,
  uid: string,
): Promise<void> {
  await updateDoc(doc(db, COL.MATCHES, matchId), {
    [`unreadCounts.${uid}`]: 0,
  });
}
