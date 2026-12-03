/**
 * V0 Skia spike route – branch claude/visual-grounds only. Not linked from any tab or menu.
 * Reachable only in development (Expo Go / Metro, __DEV__) or in a build exported with EXPO_PUBLIC_GROUNDS_SPIKE=1
 * (used for the web screenshots). Production builds without the flag redirect to the home tab.
 */
import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { SpikeHost } from '@/components/grounds-v2/SpikeHost';

export default function GroundsSkiaSpikeRoute() {
  if (!__DEV__ && process.env.EXPO_PUBLIC_GROUNDS_SPIKE !== '1') return <Redirect href="/" />;
  return <>
    <Stack.Screen options={{ title: 'Grounds V0 · Skia spike', headerShown: true }} />
    <SpikeHost />
  </>;
}
