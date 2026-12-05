// Settings behind the gear (A-NAV-04, WP06). Holds everything from the RC More screen except
// Milestones, which move to History (table 5.1.1, §15 nr. 8). Only reachable with nav.tabsV2 ON;
// with the flag OFF the route sends the player back to the tabs (the RC More tab still exists).
import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { PauseWhenBlurred } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { F } from '@/components/ui';
import { MoreScreen } from './(tabs)/more';

export default function SettingsRoute() {
  const c = useColors();
  const tabsV2 = useFeatureFlag('nav.tabsV2');
  if (!tabsV2) return <Redirect href="/" />;
  return (
    <PauseWhenBlurred>
      <Stack.Screen options={{ title: 'Settings', headerStyle: { backgroundColor: c.secondary }, headerTintColor: c.secondaryForeground, headerTitleStyle: { fontFamily: F.b } }} />
      <MoreScreen screen="settings" />
    </PauseWhenBlurred>
  );
}
