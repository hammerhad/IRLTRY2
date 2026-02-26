import '../global.css';
import '../services/crossedPaths'; // Register background task at module level

import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthInit } from '../hooks/useAuth';
import { useLocationHeartbeat } from '../hooks/useLocation';
import { useAppStore } from '../store';
import { subscribeToNotifications } from '../services/notifications';
import { useRouter } from 'expo-router';

SplashScreen.preventAutoHideAsync();

function RootLayoutInner() {
  const { isLoading, user, profile } = useAppStore();
  const router = useRouter();

  useAuthInit();
  useLocationHeartbeat();

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  // Handle push notification taps
  useEffect(() => {
    const unsub = subscribeToNotifications(
      () => {}, // foreground receive
      (response) => {
        const data = response.notification.request.content.data;
        if (data?.matchId) {
          router.push(`/chat/${data.matchId}`);
        }
      },
    );
    return unsub;
  }, []);

  if (isLoading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="chat/[matchId]"
        options={{ headerShown: false, presentation: 'card' }}
      />
      <Stack.Screen
        name="paywall"
        options={{ presentation: 'modal', headerShown: false }}
      />
      <Stack.Screen
        name="privacy"
        options={{ presentation: 'modal', headerShown: false }}
      />
      <Stack.Screen
        name="guidelines"
        options={{ presentation: 'modal', headerShown: false }}
      />
      <Stack.Screen
        name="user/[uid]"
        options={{ presentation: 'modal', headerShown: false }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <RootLayoutInner />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
