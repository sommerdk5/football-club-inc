// Segmented control for the round-3 flags (league.simplified, ui.nameFit): looks like the RC Seg
// (components/ui.tsx), but never clips a label (segFit.ts decides fill vs. sideways scroll) and
// takes separate accessibility labels, so a short visible label ("A · Div 3") is read in full.
import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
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
  // Scroll mode: keep the selected tab in view (e.g. "Senior" opened from a team page at 320 pt).
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const boxes = useRef(new Map<string, { x: number; w: number }>());
  const view = useRef({ x: 0, w: 0 });
  const reveal = () => {
    const b = boxes.current.get(String(value));
    const { x, w } = view.current;
    if (mode !== 'scroll' || !b || w <= 0) return;
    const pad = SEG.pad + SEG.gap;
    const to = b.x - pad < x ? b.x - pad : b.x + b.w + pad > x + w ? b.x + b.w + pad - w : null;
    if (to !== null) { view.current.x = Math.max(0, to); scroller.current?.scrollTo({ x: view.current.x, animated: false }); }
  };
  useEffect(reveal, [value, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const onTab = (o: T) => (e: LayoutChangeEvent) => {
    const { x, width: w } = e.nativeEvent.layout;
    boxes.current.set(String(o), { x, w });
    if (o === value) reveal();
  };
  const tabs = options.map((o, i) => (
    <Pressable key={String(o)} testID={testID ? `${testID}-${o}` : undefined} onLayout={mode === 'scroll' ? onTab(o) : undefined}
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
    <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={[track, { flexGrow: 0 }]}
      onLayout={(e) => { view.current.w = e.nativeEvent.layout.width; reveal(); }}
      onScroll={(e) => { view.current.x = e.nativeEvent.contentOffset.x; }} scrollEventThrottle={64}
      contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', gap: SEG.gap }}>
      {tabs}
    </ScrollView>
  );
}
