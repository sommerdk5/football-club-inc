// Segmented control for the round-3 flags (league.simplified, ui.nameFit): looks like the RC Seg
// (components/ui.tsx), but never clips a label (segFit.ts decides fill vs. sideways scroll) and
// takes separate accessibility labels, so a short visible label ("A · Div 3") is read in full.
import React from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { F, tap } from '@/components/ui';
import { SEG, SEG_MAX_SCALE, segLayout } from '@/components/squadView/segFit';

const SLOP = { top: 6, bottom: 6, left: 0, right: 0 };

export function FitSeg<T extends string | number>({ options, value, onChange, labels, a11yLabels, inset, testID }: {
  options: readonly T[]; value: T; onChange: (v: T) => void; labels: readonly string[];
  a11yLabels?: readonly string[];
  /** Horizontal space around the control in pt (screen padding, card padding). */
  inset: number; testID?: string;
}) {
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const mode = segLayout(labels, width - inset, fontScale);
  const tabs = options.map((o, i) => (
    <Pressable key={String(o)} testID={testID ? `${testID}-${o}` : undefined}
      accessibilityRole="tab" accessibilityState={{ selected: o === value }} accessibilityLabel={a11yLabels?.[i] ?? labels[i]}
      hitSlop={SLOP} onPress={() => { tap(); onChange(o); }}
      style={[{ paddingVertical: 8, borderRadius: 999, backgroundColor: o === value ? c.secondary : 'transparent', alignItems: 'center' },
        mode === 'fill' ? { flex: 1 } : { minWidth: SEG.minTab, paddingHorizontal: SEG.tabPadX }]}>
      <Text maxFontSizeMultiplier={SEG_MAX_SCALE} numberOfLines={1}
        style={{ fontFamily: F.s, fontSize: SEG.size, color: o === value ? c.secondaryForeground : c.mutedForeground }}>{labels[i]}</Text>
    </Pressable>
  ));
  const track = { backgroundColor: c.muted, borderRadius: 999, padding: SEG.pad };
  if (mode === 'fill') return <View accessibilityRole="tablist" style={[track, { flexDirection: 'row', alignItems: 'center', gap: SEG.gap }]}>{tabs}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={[track, { flexGrow: 0 }]}
      contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', gap: SEG.gap }}>
      {tabs}
    </ScrollView>
  );
}
