import { create } from 'zustand';
import { User } from 'firebase/auth';
import {
  UserProfile,
  NearbyUser,
  MatchDoc,
  AppSettings,
  CrossedPathsMatch,
} from '../types';
import {
  PROXIMITY_DEFAULT_METERS,
} from '../constants';

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setIsLoading: (loading: boolean) => void;
}

interface DiscoveryState {
  nearbyUsers: NearbyUser[];
  isRefreshing: boolean;
  setNearbyUsers: (users: NearbyUser[]) => void;
  setIsRefreshing: (refreshing: boolean) => void;
}

interface MatchesState {
  matches: MatchDoc[];
  setMatches: (matches: MatchDoc[]) => void;
}

interface SettingsState {
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
}

interface PremiumState {
  isPremium: boolean;
  setIsPremium: (premium: boolean) => void;
}

interface LocationState {
  hasLocationPermission: boolean;
  hasBackgroundPermission: boolean;
  currentGeohash: string | null;
  currentLat: number | null;
  currentLng: number | null;
  setLocationPermission: (granted: boolean) => void;
  setBackgroundPermission: (granted: boolean) => void;
  setCurrentLocation: (geohash: string, lat: number, lng: number) => void;
}

interface CrossedPathsState {
  crossedPaths: CrossedPathsMatch[];
  isLoading: boolean;
  setCrossedPaths: (paths: CrossedPathsMatch[]) => void;
  setIsLoading: (loading: boolean) => void;
}

type AppStore = AuthState &
  DiscoveryState &
  MatchesState &
  SettingsState &
  PremiumState &
  LocationState &
  CrossedPathsState;

export const useAppStore = create<AppStore>((set) => ({
  // Auth
  user: null,
  profile: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  setIsLoading: (isLoading) => set({ isLoading }),

  // Discovery
  nearbyUsers: [],
  isRefreshing: false,
  setNearbyUsers: (nearbyUsers) => set({ nearbyUsers }),
  setIsRefreshing: (isRefreshing) => set({ isRefreshing }),

  // Matches
  matches: [],
  setMatches: (matches) => set({ matches }),

  // Settings
  settings: {
    discoveryRadiusMeters: PROXIMITY_DEFAULT_METERS,
    showAge: true,
    notifications: {
      matches: true,
      messages: true,
      likes: true,
    },
  },
  updateSettings: (updates) =>
    set((state) => ({
      settings: { ...state.settings, ...updates },
    })),

  // Premium
  isPremium: false,
  setIsPremium: (isPremium) => set({ isPremium }),

  // Location
  hasLocationPermission: false,
  hasBackgroundPermission: false,
  currentGeohash: null,
  currentLat: null,
  currentLng: null,
  setLocationPermission: (granted) => set({ hasLocationPermission: granted }),
  setBackgroundPermission: (granted) => set({ hasBackgroundPermission: granted }),
  setCurrentLocation: (geohash, lat, lng) =>
    set({ currentGeohash: geohash, currentLat: lat, currentLng: lng }),

  // CrossedPaths
  crossedPaths: [],
  isLoading: false,
  setCrossedPaths: (crossedPaths) => set({ crossedPaths }),
  setIsLoading: (isLoading) => set({ isLoading }),
}));
