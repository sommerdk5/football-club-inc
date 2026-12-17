import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setAuthTokenGetter, setBaseUrl } from '@workspace/api-client-react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { GameProvider } from '@/context/GameContext';
import { Gate } from '@/components/ui';
import { SurfaceStatusBar } from '@/components/SurfaceStatusBar';
import { InterstitialPacer } from '@/components/InterstitialPacer';
import { ReviewPrompter } from '@/components/ReviewPrompter';
import { ShopSync } from '@/components/ShopSync';
import { getShopSession } from '@/components/shopApi';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { DISPLAY_FONT, typographyOn } from '@/components/typography';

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

// WP06b (A-DS-10): Big Shoulders Bold, bundled (SIL OFL 1.1, assets/fonts/BigShoulders-OFL.txt), is
// only loaded with ui.typographyV2; flag OFF loads exactly the RC fonts. No network at runtime.
const FONTS = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  ...(typographyOn() ? { [DISPLAY_FONT]: require('../assets/fonts/BigShoulders-Bold.ttf') } : {}),
};

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerBackTitle: 'Back' }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONTS);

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
          {/* Round 3 TF-A-03 (ui.statusBarLight): light text over the navy headers and pages. Inside the
              ErrorBoundary, so the cream ErrorFallback sets its own (dark) style. OFF: renders nothing. */}
          <SurfaceStatusBar surface="navyHeader" />
          <GestureHandlerRootView>
            <KeyboardProvider>
              <GameProvider>
                <InterstitialPacer />
                <ReviewPrompter />
                <ShopSync />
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
