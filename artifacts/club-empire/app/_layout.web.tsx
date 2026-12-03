import React from 'react';
import { Slot, usePathname } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { MobileLanding } from '@/components/MobileLanding';

// A separate web root avoids loading native providers, fonts, saves or shops.
// All browser routes deliberately remain a non-playable holding page.
// Branch claude/visual-grounds only: an export built with EXPO_PUBLIC_GROUNDS_SPIKE=1 renders /dev/* bare so the
// V0 Skia spike (/dev/grounds-skia) can be screenshotted. Without the flag nothing changes.
export default function WebLayout() {
  const path = usePathname();
  if (process.env.EXPO_PUBLIC_GROUNDS_SPIKE === '1' && path.startsWith('/dev/')) return <GestureHandlerRootView style={{ flex: 1 }}><Slot /></GestureHandlerRootView>;
  return <MobileLanding />;
}
