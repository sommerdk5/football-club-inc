// F2 (round 3, flag ui.matchdayBanner): the compact matchday result strip. Rendered by
// components/ui.tsx MatchBanner for result banners ('match' / 'matchday') with the flag ON; season
// banners keep their own view and win (GameContext never lets a result replace one that is showing).
// Pure rules in components/matchdayBanner.ts (game/matchday-banner.check.ts).
//
// Discreet and non-blocking: pointerEvents "none" (taps go through to the screen), one line plus a
// score chip, on screen for MATCHDAY_STRIP_VISIBLE_MS and never for a stale result (e.g. after
// the app was in the background). Reduce Motion (OS setting, as the season banner): fade only.
// The banner STATE and its timer are untouched (InterstitialPacer reads them); only the view hides earlier.
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown, useReducedMotion } from 'react-native-reanimated';
import { useColors } from '@/hooks/useColors';
import { money, type Banner } from '@/context/GameContext';
import { fs, numFont } from '@/components/typography';
import { HUD_MAX_FONT_SCALE, REDUCED_FADE_MS } from '@/components/a11yShell';
import { MATCHDAY_STRIP_VISIBLE_MS, matchdayStripMotion, matchdayStripView, stripVisible, type StripTone } from '@/components/matchdayBanner';

/** Fonts as components/ui.tsx F (not imported: ui.tsx imports this file). */
const F = { s: 'Inter_600SemiBold', b: 'Inter_700Bold' } as const;

/** Every mounted tab renders its own Screen: announce each result once, not once per tab. */
let lastAnnounced: number | null = null;

export function MatchdayStrip({ banner, bottom }: { banner: Banner; bottom: number }) {
  const c = useColors();
  const motion = matchdayStripMotion(useReducedMotion(), REDUCED_FADE_MS);
  const [now, setNow] = useState(() => Date.now());
  const v = matchdayStripView(banner, money);
  const visible = !!v && stripVisible(banner.at, now);

  // Hide on time, and re-check on return to the foreground (iOS pauses JS timers in the background,
  // so the stale check must not wait for one).
  useEffect(() => {
    setNow(Date.now());
    if (banner.at === undefined) return;
    const left = banner.at + MATCHDAY_STRIP_VISIBLE_MS - Date.now();
    const id = setTimeout(() => setNow(Date.now()), Math.max(0, left) + 20);
    const sub = AppState.addEventListener('change', () => setNow(Date.now()));
    return () => { clearTimeout(id); sub.remove(); };
  }, [banner.key, banner.at]);

  useEffect(() => {
    if (!visible || !v || lastAnnounced === banner.key) return;
    lastAnnounced = banner.key;
    AccessibilityInfo.announceForAccessibility(v.a11y);
  }, [visible, v, banner.key]);

  if (!visible || !v) return null;
  const tone: Record<StripTone, string> = { win: c.turfDark, draw: c.mutedForeground, loss: c.destructive };
  const cap = HUD_MAX_FONT_SCALE;
  return (
    <Animated.View key={banner.key} testID={`matchday-strip-${v.tone}`} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      entering={motion.kind === 'fade' ? FadeIn.duration(motion.ms) : FadeInDown.duration(motion.ms)}
      exiting={motion.kind === 'fade' ? FadeOut.duration(motion.ms) : FadeOutDown.duration(motion.ms)}
      style={{ position: 'absolute', left: 16, right: 16, bottom, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48,
        backgroundColor: c.secondary, borderRadius: 14, borderLeftWidth: 5, borderLeftColor: tone[v.tone], paddingVertical: 6, paddingLeft: 8, paddingRight: 12,
        shadowColor: '#14213D', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 }}>
      <View style={{ backgroundColor: tone[v.tone], borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, alignItems: 'center', minWidth: 58 }}>
        {v.score && <Text maxFontSizeMultiplier={cap} style={{ fontFamily: numFont(18, F.b), fontSize: 18, color: '#FFF8EC', fontVariant: ['tabular-nums'] }}>{v.score}</Text>}
        <Text maxFontSizeMultiplier={cap} style={{ fontFamily: F.b, fontSize: fs(v.score ? 10 : 12), letterSpacing: 1, color: '#FFF8EC' }}>{v.label}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text maxFontSizeMultiplier={cap} style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.2, color: c.accent }} numberOfLines={1}>{v.kicker}</Text>
        <Text maxFontSizeMultiplier={cap} style={{ fontFamily: F.s, fontSize: 13, color: c.secondaryForeground }} numberOfLines={1}>{v.line}</Text>
      </View>
      {v.income && (
        <Text maxFontSizeMultiplier={cap} style={{ fontFamily: numFont(16, F.b), fontSize: 16, color: v.incomeUp ? c.mint : c.rose }}>{v.income}</Text>
      )}
    </Animated.View>
  );
}
