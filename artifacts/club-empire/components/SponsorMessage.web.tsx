import React from 'react';
import { Text } from 'react-native';

// Native AdMob code must never enter the web dependency graph.
export function SponsorMessage(_props: { adFree?: boolean }) {
  return <Text>Sponsor messages are available only in the native iOS app.</Text>;
}
