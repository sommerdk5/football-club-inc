// WP15: compact stage indicator (A-UX-40): six steps, stage 6 shown as a later update.
import React from 'react';
import { Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { F } from '@/components/ui';
import { STAGE_COUNT, type StadiumStageView } from './stadiumStage';
import { fs } from '@/components/typography';

export function StageBadge({ view }: { view: StadiumStageView }) {
  const c = useColors();
  return (
    <View testID="stadium-stage" accessible accessibilityLabel={`Stadium stage ${view.stage} of ${STAGE_COUNT}: ${view.name}`} style={{ gap: 4 }}>
      <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.2, color: c.primary }}>STAGE {view.stage}/{STAGE_COUNT} · {view.name.toUpperCase()}</Text>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: STAGE_COUNT }, (_, i) => i + 1).map(n => (
          <View key={n} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: n <= view.stage ? c.turf : n > view.reachable ? c.unavailable : c.muted }} />
        ))}
      </View>
    </View>
  );
}
