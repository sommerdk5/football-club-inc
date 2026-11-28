import React from 'react';
import { Text } from 'react-native';

// Native AdMob code must never enter the web/server render dependency graph.
// This is an explicit unsupported-platform message, not a simulated ad.
export function RewardedAdOffer({ session: _session }: { session: unknown }) {
  return <Text>Rewarded ads are available only in the native iOS test app.</Text>;
}
