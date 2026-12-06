// React side of components/seasonKicker.ts (round 3 D5 review R2): measures the kicker's own width
// (onLayout) and picks the full or the short season label. Before the first layout the window width
// minus `inset` is used. The accessibility label is always the full text.
import { useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { pickSeasonKicker, seasonKickerA11y, type SeasonLabels } from '@/components/seasonKicker';

export function useSeasonKicker(size: number, inset: number) {
  const { width, fontScale } = useWindowDimensions();
  const [room, setRoom] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== room) setRoom(w);
  };
  const available = room > 0 ? room : Math.max(0, width - inset);
  return {
    onLayout,
    text: (prefix: string, labels: SeasonLabels, fallbackPrefixes: readonly string[] = []) => pickSeasonKicker(prefix, labels, available, size * (fontScale || 1), undefined, fallbackPrefixes),
    a11y: seasonKickerA11y,
  };
}
