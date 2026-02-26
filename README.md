# IRL — Proximity Dating App

> "I saw someone at the gym — open the app later and see if they were there."

IRL is an iOS-first Tinder-like app for **very close proximity** matching (10–50m). Built with Expo (React Native), Firebase, NativeWind, RevenueCat, and EAS Build.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 52, React Native 0.76, TypeScript |
| Navigation | expo-router (file-based) |
| Styling | NativeWind 4 (Tailwind for RN) |
| Auth & DB | Firebase Auth + Firestore |
| Backend Logic | Firebase Cloud Functions (TypeScript) |
| Location | expo-location + expo-task-manager |
| Proximity | Geohash (geofire-common) + Haversine distance |
| Push Notifications | Expo Notifications + FCM |
| In-App Purchases | RevenueCat (react-native-purchases) |
| Build & Deploy | EAS Build + EAS Submit |
| State | Zustand |

---

## Folder Structure

```
irltry/
├── app/                          # expo-router screens
│   ├── _layout.tsx               # Root layout (gesture handler, safe area)
│   ├── index.tsx                 # Auth gate → redirect
│   ├── (auth)/                   # Auth + onboarding flow
│   │   ├── welcome.tsx
│   │   ├── login.tsx
│   │   └── onboarding/
│   │       ├── profile.tsx
│   │       ├── photos.tsx
│   │       └── preferences.tsx
│   ├── (tabs)/                   # Main tab bar
│   │   ├── index.tsx             # Nearby (Home)
│   │   ├── crossed-paths.tsx     # Crossed Paths (Premium)
│   │   ├── matches.tsx           # Matches + Chat list
│   │   └── profile.tsx           # Profile + Settings
│   ├── chat/[matchId].tsx        # Chat screen
│   ├── paywall.tsx               # Premium subscription
│   ├── privacy.tsx               # Privacy & Data info
│   └── guidelines.tsx            # Community Guidelines
├── components/                   # Shared UI components
├── services/                     # Firebase + feature services
├── hooks/                        # Custom React hooks
├── store/                        # Zustand global state
├── types/                        # TypeScript types
├── constants/                    # App constants
├── utils/                        # Utility functions
├── functions/                    # Firebase Cloud Functions
│   └── src/
│       ├── index.ts
│       ├── matches.ts            # Mutual like → match (atomic)
│       ├── scheduledLikes.ts     # Delayed likes scheduler
│       ├── cleanup.ts            # TTL / expiry cleanup
│       └── users.ts              # Auth user deletion cleanup
├── firestore.rules               # Firestore security rules
├── firestore.indexes.json        # Required composite indexes
├── firebase.json                 # Firebase project config
├── app.config.ts                 # Expo app config (with env vars)
├── eas.json                      # EAS Build configuration
├── tailwind.config.js            # NativeWind / Tailwind config
└── metro.config.js               # Metro bundler (NativeWind)
```

---

## Quick Start (Expo Go — Core Features)

> **Note:** Foreground location, discovery, likes, matches, and chat work in Expo Go. Push notifications, background location (Crossed Paths), and in-app purchases require a **dev build** via EAS.

### 1. Clone & Install

```bash
git clone <repo>
cd irltry
npm install
```

### 2. Configure Firebase

1. Create a project at [Firebase Console](https://console.firebase.google.com)
2. Enable **Authentication** → Email/Password
3. Enable **Firestore** (production mode)
4. Enable **Cloud Messaging** (FCM)
5. Copy `.env.example` → `.env` and fill in your values:

```env
FIREBASE_API_KEY=...
FIREBASE_AUTH_DOMAIN=...
FIREBASE_PROJECT_ID=...
FIREBASE_STORAGE_BUCKET=...
FIREBASE_MESSAGING_SENDER_ID=...
FIREBASE_APP_ID=...
```

6. For iOS, download `GoogleService-Info.plist` and place it in the project root.
7. For Android, download `google-services.json` and place it in the project root.

> These files are in `.gitignore` and must never be committed.

### 3. Deploy Firestore Rules & Indexes

```bash
npm install -g firebase-tools
firebase login
firebase use --add  # select your project

# Deploy rules
firebase deploy --only firestore:rules

# Deploy indexes (required for geohash queries)
firebase deploy --only firestore:indexes
```

### 4. Run in Expo Go

```bash
npx expo start
```

Scan the QR code with **Expo Go** on your iOS device.

> Location features require a **physical device**. Simulator will not provide real GPS.

---

## Firebase Cloud Functions

### Setup

```bash
cd functions
npm install
```

### Local Emulator

```bash
firebase emulators:start
```

### Deploy Functions

```bash
cd functions
npm run deploy

# Or from root:
npm run functions:deploy
```

### Functions Overview

| Function | Trigger | Purpose |
|---|---|---|
| `checkMutualLike` | HTTPS Callable | Atomically creates match when both users like each other |
| `processScheduledLikes` | Scheduler (every 1 min) | Sends delayed likes at scheduled time |
| `cleanupExpiredData` | Scheduler (daily) | Deletes expired Crossed Paths events, stale presence docs |
| `onUserDeleted` | Auth trigger | Cleans up all user data when account is deleted |

---

## EAS Build

### 1. Install EAS CLI

```bash
npm install -g eas-cli
eas login
```

### 2. Configure Project

```bash
eas build:configure
```

Update `eas.json` with your Apple Team ID and App Store Connect App ID.

### 3. Build for iOS (Dev Build — supports all features)

```bash
npm run build:ios
# Equivalent to: eas build --platform ios --profile development
```

### 4. Build Production

```bash
eas build --platform ios --profile production
```

### 5. Submit to App Store

```bash
npm run submit:ios
# Equivalent to: eas submit --platform ios
```

---

## RevenueCat (In-App Purchases)

1. Create an account at [RevenueCat](https://www.revenuecat.com)
2. Create an **iOS App** in RevenueCat dashboard
3. Add your products in App Store Connect:
   - `irltry_premium_monthly` — Monthly subscription
   - `irltry_premium_annual` — Annual subscription
4. Configure the products in RevenueCat (Entitlement: `premium`)
5. Add your RevenueCat API key to `.env`:
   ```env
   REVENUECAT_API_KEY=appl_xxxxxxxx
   ```

---

## Premium Features

| Feature | Free | Premium |
|---|---|---|
| Nearby discovery (10–50m) | ✅ | ✅ |
| Like / Pass | ✅ (20/hr) | ✅ (200/hr) |
| Matches & Chat | ✅ | ✅ |
| Crossed Paths | ❌ | ✅ (opt-in) |
| Delayed Likes | ❌ | ✅ |
| Priority in discovery | ❌ | ✅ |

---

## Location & Privacy Architecture

### Foreground (Free)

- `expo-location` foreground tracking
- Publishes a **geohash bucket** (precision 7 ≈ 76m cells) to `presence/{uid}`
- **No raw lat/lng stored** in public documents
- Heartbeat every 30 seconds while app is active
- Presence docs older than 3 minutes are ignored for discovery

### Anti-Spoof

- Detects `mocked` flag on Android `LocationObject`
- iOS heuristic: accuracy < 0.5m is rejected
- Stale heartbeat check: users inactive > 3 min are excluded

### Background (Premium + Opt-In Only)

- `expo-task-manager` + `expo-location` `startLocationUpdatesAsync`
- User must explicitly enable "Crossed Paths" AND grant "Always On" permission
- Battery-friendly: updates every 60s or 50m distance
- Only coarse geohash (precision 7) is stored
- Events auto-expire after 24 hours (Cloud Function cleanup + Firestore TTL)

### Geohash Query Flow

```
1. Get current location (lat/lng)
2. Compute geohash at precision 7
3. Call geohashQueryBounds(center, radius + 100m buffer)
4. Firestore range queries for each bound
5. Fetch profiles for each matching presence doc
6. Locally compute haversine distance
7. Filter to slider radius (10–50m)
8. Apply preference filter
9. Sort by distance
```

---

## Apple App Store Review Notes

### Background Location

The app uses background location **only** for the "Crossed Paths" Premium feature. This is:
- **Opt-in only**: users must toggle it in Settings
- **Premium-gated**: requires active subscription
- **Explicitly disclosed**: a full explanation screen is shown before requesting permission
- **Minimal data**: only coarse geohash (≈76m), not exact GPS
- **Auto-expires**: events deleted after 24 hours

**App Store usage strings** (set in `app.config.ts`):
- `NSLocationWhenInUseUsageDescription`: foreground for discovery
- `NSLocationAlwaysAndWhenInUseUsageDescription`: background for Crossed Paths (opt-in)

### Required Before Submission

- [ ] Replace `PRIVACY_POLICY_URL` in `constants/index.ts` with your real hosted URL
- [ ] Replace `TERMS_URL` with your real terms of service URL
- [ ] Replace `SUPPORT_EMAIL` with your real support email
- [ ] Update `eas.json` with your Apple ID, ASC App ID, and Team ID
- [ ] Ensure `GoogleService-Info.plist` is available during EAS build (set as EAS secret)
- [ ] Set all `.env` vars as EAS secrets: `eas secret:create`
- [ ] Complete App Store Connect metadata (screenshots, description, privacy nutrition labels)
- [ ] Set age rating to 17+ (dating app category)

### Setting EAS Secrets

```bash
eas secret:create --scope project --name FIREBASE_API_KEY --value "your_key"
eas secret:create --scope project --name FIREBASE_PROJECT_ID --value "your_project_id"
# ... repeat for all env vars
```

---

## Development Notes

### Expo Go Limitations

These features require a **dev build** (not Expo Go):
- Background location (Crossed Paths)
- In-app purchases (RevenueCat)
- Push notifications (full functionality)
- `react-native-purchases` native module

### Dev Build (Recommended for Full Testing)

```bash
eas build --profile development --platform ios
```

Install the resulting IPA via TestFlight or direct install, then start the dev server:

```bash
npx expo start --dev-client
```

### Firebase Emulator Suite

For local development without a real Firebase project:

```bash
firebase emulators:start
```

Update `services/firebase.ts` to connect to local emulators during development.

---

## Data Model (Firestore)

```
users/{uid}
  displayName, age, bio, gender, preference, photos[], visible,
  incognito, blockedUids[], subscriptionTier, crossedPathsEnabled,
  pushToken, createdAt, updatedAt

presence/{uid}
  uid, geohash (precision-7), geohash9 (precision-9),
  timestamp, visible, incognito
  ↑ No raw lat/lng — privacy by design

likes/{likeId}
  fromUid, toUid, status (pending|sent|matched|expired|cancelled),
  scheduledAt?, sentAt?, createdAt

matches/{matchId}  [matchId = sorted(uid1,uid2).join('_')]
  matchId, uid1, uid2, createdAt, lastMessage?, lastMessageAt?,
  unreadCounts: {uid: count}

chats/{matchId}/messages/{msgId}
  msgId, matchId, fromUid, type, text?, imageUrl?, timestamp, read

crossedPaths/{uid}/events/{eventId}  [premium + opt-in]
  eventId, uid, bucket (geohash-7), timestamp, expiresAt

reports/{reportId}
  reportId, reporterUid, reportedUid, reason, details?, createdAt
```

---

## Contributing

1. Fork the repo
2. Create a feature branch
3. Make your changes
4. Run `npm run typecheck && npm run lint`
5. Open a PR

---

## License

MIT
