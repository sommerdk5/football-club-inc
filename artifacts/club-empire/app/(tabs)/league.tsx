import React from 'react';
import { Text, View } from 'react-native';
import { useGame } from '@/context/GameContext';
import { useColors } from '@/hooks/useColors';
import { Card, F, Muted, Screen } from '@/components/ui';

export default function LeagueScreen() {
  const c = useColors();
  const { game } = useGame();
  if (!game) return null;
  const cfg = game.config;
  return (
    <Screen title="League">
      <Card style={{ backgroundColor: c.secondary, borderColor: c.secondary }}>
        <Text style={{ fontFamily: F.b, fontSize: 12, letterSpacing: 1.6, color: c.accent }}>NEXT STAGE</Text>
        <Text style={{ fontFamily: F.b, fontSize: 26, color: c.secondaryForeground }}>League play is not open yet</Text>
        <Text style={{ fontFamily: F.r, fontSize: 14, color: c.secondaryForeground, opacity: 0.8, lineHeight: 20 }}>
          This build is about growing your club. No matches are simulated and there is no schedule running in the background.
        </Text>
      </Card>
      <Card title="What is planned">
        {[
          `${cfg.divisions} divisions to climb`,
          `${cfg.matchesPerSeason} matches per season`,
          `Roughly ${cfg.matchMinutes} minutes between matches`,
          'Your Senior department becomes the matchday squad',
        ].map((t) => (
          <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: c.primary, transform: [{ rotate: '45deg' }] }} />
            <Text style={{ fontFamily: F.m, fontSize: 14, color: c.foreground, flex: 1 }}>{t}</Text>
          </View>
        ))}
        <Muted>Planned values may change before release.</Muted>
      </Card>
      <Card title="Get ready">
        <Muted>Promote players up to Senior and level them up. A strong Senior squad will matter once fixtures begin.</Muted>
      </Card>
    </Screen>
  );
}
