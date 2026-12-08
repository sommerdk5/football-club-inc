// Five-tier win chance (word + 5 pips), A-DS-30/31, WP06. Shown only with flag ui.winChanceTiers;
// callers keep the RC percentage when the flag is OFF.
import React from 'react';
import { Text, View } from 'react-native';
import { requireTuning } from '@/game/contracts/tuning';
import { useColors } from '@/hooks/useColors';
import { F } from '@/components/ui';
import { winChanceTier } from '@/components/winChanceTiers';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';

/** Tier word for an accessibility label built by the caller (e.g. a grouped row). */
export const winChanceTierText = (p: number): string => winChanceTier(p, requireTuning('ui.winChanceBands')).label;

/** `grouped`: the caller's container already speaks the tier, so this view is not a separate a11y element. */
export function WinChanceTier({ p, size = 'normal', grouped = false }: { p: number; size?: 'normal' | 'compact'; grouped?: boolean }) {
  const c = useColors();
  const t = winChanceTier(p, requireTuning('ui.winChanceBands'));
  // A-DS-41 (a11y.dynamicType): the tier word may wrap at large text sizes instead of being cut.
  const wrap = useFeatureFlag('a11y.dynamicType');
  const pip = size === 'compact' ? 6 : 8;
  return (
    <View accessible={!grouped} accessibilityLabel={grouped ? undefined : t.a11y} style={{ alignItems: 'flex-end', gap: 3 }}>
      <Text style={{ fontFamily: F.b, fontSize: size === 'compact' ? 13 : 15, color: c.turfDark, textAlign: 'right' }} numberOfLines={wrap ? undefined : 1}>{t.label}</Text>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {[0, 1, 2, 3, 4].map(i => (
          <View key={i} style={{ width: pip, height: pip, borderRadius: pip / 2, backgroundColor: i < t.pips ? c.turfDark : c.border }} />
        ))}
      </View>
    </View>
  );
}
