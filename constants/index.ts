// ─── Proximity ────────────────────────────────────────────────────────────────

export const PROXIMITY_MIN_METERS = 10;
export const PROXIMITY_MAX_METERS = 50;
export const PROXIMITY_DEFAULT_METERS = 20;
export const PROXIMITY_STEP_METERS = 5;

// Geohash precision used for bucket queries (≈76m cells)
export const GEOHASH_QUERY_PRECISION = 7;
// Geohash precision stored for fine-grained checks (≈4.7m cells)
export const GEOHASH_STORE_PRECISION = 9;

// ─── Presence / Heartbeat ─────────────────────────────────────────────────────

/** How often (ms) to publish a foreground heartbeat */
export const HEARTBEAT_INTERVAL_MS = 30_000; // 30s
/** A presence doc older than this is considered stale */
export const PRESENCE_STALE_MS = 3 * 60_000; // 3 min

// ─── Crossed Paths ────────────────────────────────────────────────────────────

/** Background task name for Crossed Paths */
export const CROSSED_PATHS_TASK = 'CROSSED_PATHS_BG_TASK';
/** Background location interval (ms) — battery-friendly */
export const BG_LOCATION_INTERVAL_MS = 60_000; // 1 min
/** Distance threshold to record a new bucket event (meters) */
export const BG_LOCATION_DISTANCE_M = 50;
/** Crossed Paths events TTL (ms) */
export const CROSSED_PATHS_TTL_MS = 24 * 60 * 60_000; // 24h

// ─── Rate Limiting ────────────────────────────────────────────────────────────

/** Max likes per hour (free) */
export const FREE_LIKES_PER_HOUR = 20;
/** Max likes per hour (premium) */
export const PREMIUM_LIKES_PER_HOUR = 200;

// ─── Premium ──────────────────────────────────────────────────────────────────

export const REVENUECAT_OFFERING = 'default';
export const PREMIUM_PRODUCT_ID = 'irltry_premium_monthly';
export const PREMIUM_ANNUAL_PRODUCT_ID = 'irltry_premium_annual';

// ─── Delayed Like ─────────────────────────────────────────────────────────────

export const DELAYED_LIKE_OPTIONS_MINUTES = [10, 20, 30] as const;

// ─── Firebase Collections ─────────────────────────────────────────────────────

export const COL = {
  USERS: 'users',
  PRESENCE: 'presence',
  LIKES: 'likes',
  MATCHES: 'matches',
  CHATS: 'chats',
  MESSAGES: 'messages',
  CROSSED_PATHS: 'crossedPaths',
  EVENTS: 'events',
  REPORTS: 'reports',
  SETTINGS: 'settings',
} as const;

// ─── Privacy ──────────────────────────────────────────────────────────────────

// TODO: Replace with your hosted privacy policy URL before App Store review
export const PRIVACY_POLICY_URL = 'https://irltry.app/privacy';
export const TERMS_URL = 'https://irltry.app/terms';
export const SUPPORT_EMAIL = 'support@irltry.app';

// ─── UI ───────────────────────────────────────────────────────────────────────

export const CARD_ASPECT_RATIO = 3 / 4;
export const MAX_PROFILE_PHOTOS = 6;
export const MIN_AGE = 18;
export const MAX_AGE = 80;
export const MAX_BIO_LENGTH = 300;
