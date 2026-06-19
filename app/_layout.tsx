/**
 * Root layout — font loading, DB init, notification setup, auto-lock.
 */
import { useEffect, useCallback } from 'react';
import { AppState, StatusBar, type AppStateStatus } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import {
  Syne_600SemiBold,
  Syne_700Bold,
  Syne_800ExtraBold,
} from '@expo-google-fonts/syne';
import { getDb } from '../lib/db/schema';
import { requestNotificationPermission } from '../lib/reminders';
import { useAuthStore } from '../stores/authStore';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isUnlocked, autoLockSeconds, lastActivity, lock } = useAuthStore();

  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    Syne_600SemiBold,
    Syne_700Bold,
    Syne_800ExtraBold,
  });

  // Init DB and permissions
  useEffect(() => {
    (async () => {
      try {
        await getDb();
        await requestNotificationPermission();
      } catch (e) {
        console.error('Init error:', e);
      }
    })();
  }, []);

  // Auto-lock on background / idle
  useEffect(() => {
    const handleAppState = (next: AppStateStatus) => {
      if (next === 'background' || next === 'inactive') {
        // Immediately lock when backgrounded
        if (isUnlocked) lock();
      }
    };
    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [isUnlocked, lock]);

  // Idle timeout
  useEffect(() => {
    if (!isUnlocked) return;
    const interval = setInterval(() => {
      const idleMs = Date.now() - lastActivity;
      if (idleMs > autoLockSeconds * 1000) {
        lock();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [isUnlocked, lastActivity, autoLockSeconds, lock]);

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded || fontError) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="#0D0F14" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0D0F14' } }}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="document/[id]"
            options={{
              headerShown: false,
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
