import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'IRL',
  slug: 'irltry',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'irltry',
  userInterfaceStyle: 'automatic',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#0a0a0a',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.irltry.app',
    buildNumber: '1',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'IRL uses your location to show you real people who are nearby right now — within meters, not miles. Your exact location is never shared with other users.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'IRL uses your background location only if you enable the optional "Crossed Paths" premium feature, which logs the places you visited so you can discover people you passed by today. You can disable this at any time.',
      NSLocationAlwaysUsageDescription:
        'IRL uses your background location only if you enable the optional "Crossed Paths" premium feature. You can disable this at any time.',
      NSCameraUsageDescription:
        'IRL needs camera access so you can take profile photos.',
      NSPhotoLibraryUsageDescription:
        'IRL needs photo library access so you can choose profile photos.',
      NSPhotoLibraryAddUsageDescription:
        'IRL needs permission to save photos.',
      UIBackgroundModes: ['location', 'fetch', 'remote-notification'],
    },
    googleServicesFile: './GoogleService-Info.plist',
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0a0a0a',
    },
    package: 'com.irltry.app',
    googleServicesFile: './google-services.json',
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'CAMERA',
      'READ_EXTERNAL_STORAGE',
      'WRITE_EXTERNAL_STORAGE',
    ],
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-notifications',
      {
        icon: './assets/notification-icon.png',
        color: '#6366f1',
        sounds: [],
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'IRL uses your background location only if you enable the optional "Crossed Paths" premium feature. You can disable this at any time.',
        locationWhenInUsePermission:
          'IRL uses your location to show you real people who are nearby right now — within meters, not miles.',
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'IRL needs photo library access so you can choose profile photos.',
        cameraPermission:
          'IRL needs camera access so you can take profile photos.',
      },
    ],
    [
      'expo-build-properties',
      {
        ios: {
          deploymentTarget: '16.0',
          useFrameworks: 'static',
        },
        android: {
          compileSdkVersion: 35,
          targetSdkVersion: 35,
          minSdkVersion: 24,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    eas: {
      projectId: process.env.EAS_PROJECT_ID ?? 'YOUR_EAS_PROJECT_ID',
    },
    firebaseApiKey: process.env.FIREBASE_API_KEY,
    firebaseAuthDomain: process.env.FIREBASE_AUTH_DOMAIN,
    firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
    firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    firebaseMessagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    firebaseAppId: process.env.FIREBASE_APP_ID,
    revenueCatApiKey: process.env.REVENUECAT_API_KEY,
  },
});
