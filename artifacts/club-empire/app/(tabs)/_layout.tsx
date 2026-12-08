import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { tabsFor } from '@/components/navShell';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { TabBarKindContext } from '@/components/ui';

// Tab bar definitions live in components/navShell.ts: RC_TABS (flag OFF, unchanged RC 1.2.0) and
// PART_A_TABS (nav.tabsV2 ON: League table icon, History in the fifth slot; A-NAV-01/02, WP06).
type Tab = { name: string; title: string; sf: SFSymbol; sfOn: SFSymbol; feather: keyof typeof Feather.glyphMap };
const useTabs = () => tabsFor(useFeatureFlag('nav.tabsV2')) as readonly Tab[];

function NativeTabLayout() {
  const TABS = useTabs();
  return (
    <NativeTabs>
      {TABS.map((t) => (
        <NativeTabs.Trigger key={t.name} name={t.name}>
          <NativeTabs.Trigger.Icon sf={{ default: t.sf, selected: t.sfOn }} />
          <NativeTabs.Trigger.Label>{t.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}

function ClassicTabLayout() {
  const TABS = useTabs();
  const colors = useColors();
  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        headerShown: false,
        tabBarLabelStyle: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: isIOS ? 'transparent' : colors.card,
          borderTopWidth: isWeb ? 1 : 0,
          borderTopColor: colors.border,
          elevation: 0,
          ...(isWeb ? { height: 84 } : {}),
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView intensity={100} tint="light" style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card }]} />
          ),
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: t.title,
          tabBarIcon: ({ color }) => isIOS
            ? <SymbolView name={t.sf} tintColor={String(color)} size={24} />
            : <Feather name={t.feather} size={22} color={String(color)} />,
        }} />
      ))}
    </Tabs>
  );
}

// Round 3 (ui.hudUnified): Screen reads which tab bar covers it to size its bottom space
// (components/dockLayout.ts). The provider renders nothing; with the flag OFF nothing reads it.
export default function TabLayout() {
  if (isLiquidGlassAvailable()) return <TabBarKindContext.Provider value="native"><NativeTabLayout /></TabBarKindContext.Provider>;
  return <TabBarKindContext.Provider value="classic"><ClassicTabLayout /></TabBarKindContext.Provider>;
}
