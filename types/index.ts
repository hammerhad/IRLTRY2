// ─── User / Profile ──────────────────────────────────────────────────────────

export type Gender = 'man' | 'woman' | 'non-binary' | 'other' | 'prefer-not';
export type Preference = 'men' | 'women' | 'everyone' | 'non-binary';
export type SubscriptionTier = 'free' | 'premium';

export interface UserProfile {
  uid: string;
  displayName: string;
  age: number;
  bio: string;
  gender: Gender;
  preference: Preference;
  photos: string[]; // Storage URLs
  visible: boolean; // Opt-in/out of discovery
  incognito: boolean;
  createdAt: number; // epoch ms
  updatedAt: number;
  blockedUids: string[];
  pushToken?: string;
  subscriptionTier: SubscriptionTier;
  crossedPathsEnabled: boolean; // premium + opt-in
}

// ─── Presence / Location ─────────────────────────────────────────────────────

export interface PresenceDoc {
  uid: string;
  geohash: string; // precision-7 bucket (≈76m)
  geohash9: string; // precision-9 for finer checks (≈4.7m)
  timestamp: number; // epoch ms
  visible: boolean;
  incognito: boolean;
  // coarseLat/coarseLng intentionally omitted from public doc
}

export interface CrossedPathEvent {
  eventId: string;
  uid: string;
  bucket: string; // geohash precision-7
  timestamp: number;
  expiresAt: number; // +24h
}

// ─── Discovery ───────────────────────────────────────────────────────────────

export interface NearbyUser {
  profile: UserProfile;
  distanceMeters: number;
}

// ─── Likes ───────────────────────────────────────────────────────────────────

export type LikeStatus = 'pending' | 'sent' | 'expired' | 'cancelled';

export interface LikeDoc {
  likeId: string;
  fromUid: string;
  toUid: string;
  status: LikeStatus;
  scheduledAt?: number; // epoch ms; if set, delayed like
  sentAt?: number;
  createdAt: number;
}

// ─── Matches ─────────────────────────────────────────────────────────────────

export interface MatchDoc {
  matchId: string;
  uid1: string;
  uid2: string;
  createdAt: number;
  lastMessage?: string;
  lastMessageAt?: number;
  unreadCounts: Record<string, number>; // uid -> count
}

// ─── Chat ────────────────────────────────────────────────────────────────────

export type MessageType = 'text' | 'image' | 'system';

export interface Message {
  msgId: string;
  matchId: string;
  fromUid: string;
  type: MessageType;
  text?: string;
  imageUrl?: string;
  timestamp: number;
  read: boolean;
}

// ─── Reports ─────────────────────────────────────────────────────────────────

export type ReportReason =
  | 'inappropriate_photos'
  | 'harassment'
  | 'fake_profile'
  | 'spam'
  | 'other';

export interface ReportDoc {
  reportId: string;
  reporterUid: string;
  reportedUid: string;
  reason: ReportReason;
  details?: string;
  createdAt: number;
}

// ─── Settings ────────────────────────────────────────────────────────────────

export interface AppSettings {
  discoveryRadiusMeters: number; // 10–50 default 20
  showAge: boolean;
  notifications: {
    matches: boolean;
    messages: boolean;
    likes: boolean;
  };
}

// ─── Delayed Like ─────────────────────────────────────────────────────────────

export type DelayMinutes = 10 | 20 | 30;

// ─── Crossed Paths ───────────────────────────────────────────────────────────

export interface CrossedPathsMatch {
  uid: string;
  profile: UserProfile;
  firstCrossed: number;
  lastCrossed: number;
  overlapCount: number;
}

// ─── Navigation ──────────────────────────────────────────────────────────────

export type RootStackParamList = {
  '(auth)/welcome': undefined;
  '(auth)/login': undefined;
  '(auth)/onboarding/profile': undefined;
  '(auth)/onboarding/photos': undefined;
  '(auth)/onboarding/preferences': undefined;
  '(tabs)': undefined;
  'chat/[matchId]': { matchId: string };
  'user/[uid]': { uid: string };
};
