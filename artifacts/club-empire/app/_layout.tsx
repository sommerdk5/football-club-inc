import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setAuthTokenGetter, setBaseUrl } from '@workspace/api-client-react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { GameProvider } from '@/context/GameContext';
import { Gate } from '@/components/ui';
import { InterstitialPacer } from '@/components/InterstitialPacer';
import { getShopSession } from '@/components/shopApi';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack, router, useRootNavigationState } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();
const apiDomain = process.env.EXPO_PUBLIC_DOMAIN?.replace(/^https?:\/\//, '').replace(/\/+$/, '');
setBaseUrl(apiDomain ? `https://${apiDomain}` : null);
setAuthTokenGetter(async () => {
  try {
    return (await getShopSession()).token;
  } catch {
    return null;
  }
});

// Branch claude/visual-grounds only (iPhone test in Expo Go, see CLAUDE_REVIEW/visual-grounds/IPHONE-TEST.md):
// a development session started with EXPO_PUBLIC_GROUNDS_SPIKE=1 opens the V0 Skia spike instead of the club.
// Release builds (TestFlight/App Store) have __DEV__ === false, so this is never active there.
const OPEN_GROUNDS_SPIKE = __DEV__ && process.env.EXPO_PUBLIC_GROUNDS_SPIKE === '1';
let groundsSpikeOpened = false;

function OpenGroundsSpike() {
  const navigationKey = useRootNavigationState()?.key;
  useEffect(() => {
    if (!navigationKey || groundsSpikeOpened) return;
    groundsSpikeOpened = true;
    router.replace('/dev/grounds-skia');
  }, [navigationKey]);
  return null;
}

function RootLayoutNav() {
  return (
    <>
      <Stack screenOptions={{ headerBackTitle: 'Back' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      {OPEN_GROUNDS_SPIKE && <OpenGroundsSpike />}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView>
            <KeyboardProvider>
              <GameProvider>
                <InterstitialPacer />
                <Gate>
                  <RootLayoutNav />
                </Gate>
              </GameProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
