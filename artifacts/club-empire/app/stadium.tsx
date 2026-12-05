// WP15: the grounds full screen (A-UX-35), opened from the Club stadium card. Only reachable
// while `club.stadiumCard` is on; with the flag off the route goes straight back to Club.
import React, { useState } from 'react';
import { View } from 'react-native';
import { Redirect, router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PauseWhenBlurred, useGameSelector } from '@/context/GameContext';
import { sameIgnoringTick } from '@/game/gameViews';
import { useColors } from '@/hooks/useColors';
import { F, Muted } from '@/components/ui';
import { GroundUpgrade, type UpgradeTarget } from '@/components/GroundUpgrade';
import { ClubGroundsMap } from '@/components/club/ClubScreenV2';
import { StageBadge } from '@/components/club/StageBadge';
import { useClubFlags } from '@/components/club/useClubFlags';
import { useStadiumStage } from '@/components/club/useStadiumStage';

export default function StadiumRoute() {
  const flags = useClubFlags();
  if (!flags.card) return <Redirect href="/" />;
  return <PauseWhenBlurred><StadiumScreen stages={flags.stages} /></PauseWhenBlurred>;
}

function StadiumScreen({ stages }: { stages: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const game = useGameSelector((g) => g, sameIgnoringTick);
  const stage = useStadiumStage(game, stages);
  const [upgrade, setUpgrade] = useState<UpgradeTarget | null>(null);
  return (
    <View style={{ flex: 1, backgroundColor: c.sky, paddingBottom: insets.bottom + 8, gap: 8 }}>
      <Stack.Screen options={{ title: 'Grounds', headerStyle: { backgroundColor: c.secondary }, headerTintColor: c.secondaryForeground, headerTitleStyle: { fontFamily: F.b } }} />
      <View style={{ paddingHorizontal: 14, paddingTop: 10, backgroundColor: c.card, paddingBottom: 10 }}>
        {stage.view ? <StageBadge view={stage.view} /> : <Muted>Drag to pan, pinch to zoom, tap a building to see or buy it.</Muted>}
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ClubGroundsMap
          onPitch={() => setUpgrade({ kind: 'facility', key: 'pitch' })}
          onBuilding={key => setUpgrade({ kind: 'facility', key })}
          onOffice={key => setUpgrade({ kind: 'office', key })}
          onStadium={key => setUpgrade({ kind: 'stadium', key: key ?? 'north' })}
          onBuildStadium={() => setUpgrade({ kind: 'build-stadium' })}
          onAcademy={() => router.push({ pathname: '/squad', params: { department: '3' } })} />
      </View>
      <GroundUpgrade target={upgrade} onClose={() => setUpgrade(null)} />
    </View>
  );
}
