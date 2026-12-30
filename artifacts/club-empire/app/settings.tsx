// Settings behind the gear (A-NAV-04, WP06). Holds everything from the RC More screen except
// Milestones, which move to History (table 5.1.1, §15 nr. 8). Only reachable with nav.tabsV2 ON;
// with the flag OFF the route sends the player back to the tabs (the RC More tab still exists).
// Round 3 F7 (settings.support): a Support card with "Contact support" and the version/build.
// 2.0.1 (settings.rateApp): "Rate Football Club Inc" in the same card opens the App Store review page.
import React, { useState } from 'react';
import { Linking, Text } from 'react-native';
import Constants from 'expo-constants';
import { Redirect, Stack } from 'expo-router';
import { PauseWhenBlurred } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { Btn, Card, F, Muted } from '@/components/ui';
import { readAdDiagnostics } from '@/components/adDiagnostics';
import { appVersionInfo, supportBodyLine } from '@/components/appVersion';
import { SUPPORT_EMAIL, SUPPORT_SUBJECT, supportMailto } from '@/supportContact';
import { APP_STORE_REVIEW_URL } from '@/components/reviewPrompt';
import { MoreScreen } from './(tabs)/more';

/**
 * Opens the mail app with the support address, the subject and one editable line with the app version and
 * build. The player sees and can change everything before sending; nothing is attached or sent by the app.
 */
function SupportCard() {
  const c = useColors();
  const [noMailApp, setNoMailApp] = useState(false);
  const [adDiagnostics, setAdDiagnostics] = useState<string | null>(null);
  const [noStore, setNoStore] = useState(false);
  const rateApp = useFeatureFlag('settings.rateApp');
  const version = appVersionInfo(Constants);
  return (
    <Card title="Support">
      <Muted>Questions, problems or ideas? Write to us. The mail starts with the app version, which you can edit or delete. Nothing from your club or device is added.</Muted>
      <Btn testID="contact-support" kind="ghost" label="Contact Support" onPress={() => {
        Linking.openURL(supportMailto(SUPPORT_EMAIL, SUPPORT_SUBJECT, supportBodyLine(version))).then(() => setNoMailApp(false), () => setNoMailApp(true));
      }} />
      {noMailApp && <Muted>No mail app could be opened. Write to {SUPPORT_EMAIL}.</Muted>}
      {rateApp && (
        <Btn testID="rate-app" kind="ghost" label="Rate Football Club Inc" onPress={() => {
          Linking.openURL(APP_STORE_REVIEW_URL).then(() => setNoStore(false), () => setNoStore(true));
        }} />
      )}
      {rateApp && noStore && <Muted>The App Store could not be opened. Search for Football Club Inc in the App Store.</Muted>}
      <Btn testID="ad-diagnostics" kind="ghost" label="Show or refresh ad diagnostics" onPress={() => setAdDiagnostics(readAdDiagnostics())} />
      {adDiagnostics !== null && <Text selectable style={{ color: c.mutedForeground }}>{adDiagnostics}</Text>}
      <Text testID="app-version" selectable maxFontSizeMultiplier={1.3} style={{ fontFamily: F.m, fontSize: 13, color: c.mutedForeground }}>
        {version.text}
      </Text>
    </Card>
  );
}

export default function SettingsRoute() {
  const c = useColors();
  const tabsV2 = useFeatureFlag('nav.tabsV2');
  const support = useFeatureFlag('settings.support');
  if (!tabsV2) return <Redirect href="/" />;
  return (
    <PauseWhenBlurred>
      <Stack.Screen options={{ title: 'Settings', headerStyle: { backgroundColor: c.secondary }, headerTintColor: c.secondaryForeground, headerTitleStyle: { fontFamily: F.b } }} />
      <MoreScreen screen="settings" beforeDanger={support ? <SupportCard /> : undefined} />
    </PauseWhenBlurred>
  );
}
