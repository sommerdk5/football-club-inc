import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent, type TextStyle, type ViewStyle } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming, Easing } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { useColors } from '@/hooks/useColors';
import { bannerBottom, bottomSpace, priceFirst, toastBottom, type TabBarKind } from '@/components/dockLayout';
import { economy, suggestions } from '@/game/engine';
import { headerKickerCached, hudMatchday } from '@/game/league/views';
import { clock, money, useGameActions, useGameSelector, useGameSnapshot, useGameUi, type Banner } from '@/context/GameContext';
import { affordable } from '@/game/gameViews';
import { shallowEqual } from '@/game/gameStore';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { exactMoneyText, SETTINGS_ROUTE, SHOP_ROUTE, shopFromBalanceLabel } from '@/components/navShell';
import { Feather } from '@expo/vector-icons';
import { usePathname } from 'expo-router';
import { fs, numFont, sig4Text, typographyOn } from '@/components/typography';
import { cashRoom, hudRows, hudVariantFor, quickChipLimit, ringOffset } from '@/components/hudShell';
import { cashColumnEstimate, fullKicker, headerFit } from '@/components/headerFit';
import { digitCell, fitScale, splitDigits } from '@/components/tabularDigits';
import { HUD_MAX_FONT_SCALE, REDUCED_FADE_MS, ringTextScale } from '@/components/a11yShell';
import { TEXT_FLOOR } from '@/constants/tokens';
import { useHudFontScale, useReduceMotion } from '@/hooks/useA11y';
import { seasonBannerMotion, seasonBannerView, type SeasonBannerKind } from '@/components/seasonBanner';
import { chipTitleFit } from '@/components/nameFit';
import { isResultBanner } from '@/components/matchdayBanner';
import { MatchdayStrip } from '@/components/MatchdayStrip';

export const F = {
  r: 'Inter_400Regular',
  m: 'Inter_500Medium',
  s: 'Inter_600SemiBold',
  b: 'Inter_700Bold',
};

// Every mounted tab renders its own Screen (toast + banner), so remember what was last read
// per channel and announce each toast/banner once instead of once per mounted tab.
const lastAnnounced: Record<'toast' | 'banner', string | null> = { toast: null, banner: null };
/** Reads transient feedback (toasts, incl. why a button is disabled, and match results) aloud for VoiceOver/TalkBack. */
function useAnnounce(channel: 'toast' | 'banner', text: string | null | undefined, id: string | null | undefined = text) {
  useEffect(() => {
    if (!text || !id) { lastAnnounced[channel] = null; return; }
    if (id === lastAnnounced[channel]) return;
    lastAnnounced[channel] = id;
    AccessibilityInfo.announceForAccessibility(text);
  }, [channel, text, id]);
}

/** Expands small touch targets towards 44pt without changing their visual size. */
const SLOP = { top: 6, bottom: 6, left: 0, right: 0 };

/**
 * A-DS-11 (ui.typographyV2): HUD money with at most 4 significant digits; OFF = RC money(). Same path as
 * button captions (sig4Text over the RC text), so one amount reads the same in the HUD and on a button.
 */
const hudMoney = (n: number): string => (typographyOn() ? sig4Text(money(n), true) : money(n));
/** VoiceOver text for a HUD amount: with ui.typographyV2 the rounded amount plus ", exactly $1,234,567". */
const moneyA11y = (n: number): string => {
  const exact = typographyOn() ? exactMoneyText(n) : null;
  return exact ? `${hudMoney(n)}, exactly ${exact}` : hudMoney(n);
};

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

export function Crest({ crest, primary, secondary, label, size = 44 }: { crest: string; primary: string; secondary: string; label: string; size?: number }) {
  const shape =
    crest === 'round' ? <Circle cx={50} cy={50} r={44} fill={primary} stroke={secondary} strokeWidth={8} /> :
    crest === 'diamond' ? <Path d="M50 4 L96 50 L50 96 L4 50 Z" fill={primary} stroke={secondary} strokeWidth={8} strokeLinejoin="round" /> :
    <Path d="M10 8 H90 V48 C90 74 70 88 50 96 C30 88 10 74 10 48 Z" fill={primary} stroke={secondary} strokeWidth={8} strokeLinejoin="round" />;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        {shape}
        <Rect x={22} y={44} width={56} height={6} fill={secondary} opacity={0.5} />
      </Svg>
      <Text style={{ color: secondary, fontFamily: F.b, fontSize: size * 0.24 }} numberOfLines={1}>{label.slice(0, 3)}</Text>
    </View>
  );
}

/**
 * Ticking number with fixed-width digit cells (A-DS-10, ui.typographyV2): every digit sits in a cell as
 * wide as the font's widest digit, so the amount does not jump. Separators and suffixes are plain text.
 * With `label` the whole number is one VoiceOver element; without, the parent element speaks for it.
 */
function TabNum({ text, font, size, style, label, testID, maxScale, fit, fitText }: {
  text: string; font: string; size: number; style: TextStyle | TextStyle[]; label?: string; testID?: string;
  /** WP18 HUD cap: cells and text grow at most this much. Digit cells exist only with ui.typographyV2,
   *  and then the 1.3× HUD cap applies even with a11y.dynamicType OFF (undefined = HUD_MAX_FONT_SCALE). */
  maxScale?: number;
  /** Width in pt the digits must fit in (the 44 pt ring); cells and text shrink if needed. */
  fit?: number;
  /** Width in pt the whole text must fit in (HUD cash on one line); every character counted as a cell.
   *  Never below the 12 pt text floor: below that the title gives up the width instead. */
  fitText?: number;
}) {
  const { fontScale } = useWindowDimensions();
  const cap = maxScale ?? HUD_MAX_FONT_SCALE;
  const scaled = Math.min(fontScale, cap);
  const raw = digitCell(font, size, scaled);
  const segs = splitDigits(text);
  const floor = Math.min(1, TEXT_FLOOR / (size * scaled));
  const k = raw === null ? 1 : Math.min(
    fit === undefined ? 1 : fitScale(raw, segs.filter(x => x.digit).length, fit),
    fitText === undefined ? 1 : Math.max(floor, fitScale(raw, [...text].length, fitText)));
  const cell = raw === null ? null : raw * k;
  const shrink = k < 1 ? { fontSize: size * k } : null;
  const a11y = label !== undefined
    ? { accessible: true, accessibilityLabel: label }
    : { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
  if (cell === null) return <Text testID={testID} maxFontSizeMultiplier={cap} style={style} {...(label !== undefined ? { accessibilityLabel: label } : {})}>{text}</Text>;
  return (
    <View testID={testID} {...a11y} style={{ flexDirection: 'row', alignItems: 'center' }}>
      {segs.map((seg, i) => seg.digit
        ? <View key={i} style={{ width: cell, alignItems: 'center' }}><Text maxFontSizeMultiplier={cap} style={[style, shrink]}>{seg.ch}</Text></View>
        : <Text key={i} maxFontSizeMultiplier={cap} style={[style, shrink]}>{seg.text}</Text>)}
    </View>
  );
}

/**
 * HUD cash width (ui.typographyV2 digit cells): Screen measures the title block, CashTicker its own
 * width; `room` is what the cash may use so it stays on one line. Empty (RC) with the flag OFF.
 */
const CashFit = React.createContext<{ room?: number; onCash?: (width: number) => void; onLine?: (width: number) => void }>({});

/** Cash readout that does a little bounce when a big payout lands. */
function CashTicker({ cash }: { cash: number }) {
  const c = useColors();
  const fit = React.useContext(CashFit);
  const scale = useHudFontScale();
  const reduce = useReduceMotion();
  const prev = useRef(cash);
  const sc = useSharedValue(1);
  const flash = useSharedValue(0);
  useEffect(() => {
    const d = cash - prev.current;
    if (reduce && (d > Math.max(1, Math.abs(prev.current) * 0.02) || d < -0.5)) {
      // A-DS-40 (a11y.reduceMotion + system Reduce Motion): one short fade, no bounce.
      flash.value = 0.6;
      flash.value = withTiming(0, { duration: REDUCED_FADE_MS });
    } else if (d > Math.max(1, Math.abs(prev.current) * 0.02) || d < -0.5) {
      sc.value = withSequence(withTiming(d > 0 ? 1.12 : 0.94, { duration: 120 }), withSpring(1, { damping: 8 }));
      flash.value = withSequence(withTiming(1, { duration: 100 }), withTiming(0, { duration: 700 }));
    }
    prev.current = cash;
  }, [cash, sc, flash, reduce]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  const glow = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <Animated.View style={[st, { alignItems: 'flex-end' }]} onLayout={fit.onCash && ((e) => fit.onCash?.(e.nativeEvent.layout.width))}>
      <Animated.View style={[StyleSheet.absoluteFill, glow, { backgroundColor: c.accent, borderRadius: 8, margin: -3 }]} />
      {typographyOn()
        ? <TabNum testID="cash" text={hudMoney(cash)} font={s.cash.fontFamily as string} size={24} style={[s.cash, { color: c.secondaryForeground }]} maxScale={scale} fitText={fit.room}
            label={`Cash ${moneyA11y(cash)}`} />
        : <Text maxFontSizeMultiplier={scale} numberOfLines={scale !== undefined ? 1 : undefined} adjustsFontSizeToFit={scale !== undefined} minimumFontScale={scale !== undefined ? 0.6 : undefined}
            style={[s.cash, { color: c.secondaryForeground }]} testID="cash" accessibilityLabel={`Cash ${money(cash)}`}>{money(cash)}</Text>}
    </Animated.View>
  );
}

/** Cash readout for the header: the only header part that follows the tick. */
function HeaderCash() {
  const cash = useGameSelector((g) => g.cash);
  // A-NAV-10 (WP06), flag nav.shopFromBalance: the balance opens the Shop. OFF = RC readout.
  const shopFromBalance = useFeatureFlag('nav.shopFromBalance');
  if (!shopFromBalance) return <CashTicker cash={cash} />;
  return <ShopFromBalance cash={cash} />;
}

/** Gear in the header opening Settings (A-NAV-04, nav.tabsV2). */
function SettingsGear() {
  const c = useColors();
  return (
    <Pressable testID="hud-settings" onPress={() => { tap(); router.push(SETTINGS_ROUTE); }} accessibilityRole="button" accessibilityLabel="Settings" accessibilityHint="Opens club settings"
      style={({ pressed }) => [s.gear, { opacity: pressed ? 0.7 : 1 }]}>
      <Feather name="settings" size={22} color={c.secondaryForeground} />
    </Pressable>
  );
}

/** Tappable balance with a visible "+" so it reads as the Shop entry (A-NAV-10). Navigation only. */
function ShopFromBalance({ cash }: { cash: number }) {
  const c = useColors();
  const fit = React.useContext(CashFit);
  return (
    <Pressable testID="hud-shop" onPress={() => { tap(); router.push(SHOP_ROUTE); }} accessibilityRole="button"
      accessibilityLabel={shopFromBalanceLabel(hudMoney(cash), exactMoneyText(cash))} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={({ pressed }) => [s.row, { gap: 6, opacity: pressed ? 0.8 : 1 }]} onLayout={fit.onLine && ((e) => fit.onLine?.(e.nativeEvent.layout.width))}>
      <CashTicker cash={cash} />
      <View style={[s.shopPlus, { backgroundColor: c.accent }]}>
        <Text style={[s.shopPlusText, { color: c.secondary }]}>+</Text>
      </View>
    </Pressable>
  );
}

/** Matchday pill (U5): "MATCHDAY n · m:ss" for the shared calendar; no Senior lock state.
 *  Follows the tick on its own; only primitives are selected, so it re-renders once a second. */
function MatchdayPill() {
  const c = useColors();
  const { label, value, frac, warn, waiting, a11y } = useGameSelector(hudMatchday, shallowEqual);
  const scale = useHudFontScale();
  return (
    <Pressable testID="hud-league" onPress={() => { tap(); router.push('/league'); }} accessibilityRole="button" hitSlop={{ top: 7, bottom: 7 }}
      accessibilityLabel={a11y} accessibilityHint="Opens the matchday results"
      style={({ pressed }) => [s.hudPill, { backgroundColor: c.navySoft, flex: 1, opacity: pressed ? 0.8 : 1 }]}>
      {warn && <Text maxFontSizeMultiplier={scale} style={[s.hudLabel, { color: c.rose }]}>⚠</Text>}
      <Text maxFontSizeMultiplier={scale} style={[s.hudLabel, { color: waiting ? '#FFF8ECB8' : c.accent }]} numberOfLines={1}>{label}</Text>
      {typographyOn()
        ? <TabNum text={value} font={F.b} size={13} style={[s.hudVal, { color: c.secondaryForeground }]} maxScale={scale} />
        : <Text maxFontSizeMultiplier={scale} style={[s.hudVal, { color: c.secondaryForeground }]}>{value}</Text>}
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: '#FFF8EC22', overflow: 'hidden' }}>
        <View style={{ width: `${frac * 100}%`, height: 6, backgroundColor: waiting ? c.accent : c.primary, borderRadius: 3 }} />
      </View>
    </Pressable>
  );
}

/** Per-second HUD (net, matchday clock, quick actions). Deliberately follows the tick. */
function Hud() {
  const c = useColors();
  const net = useGameSelector((g) => economy(g).net);
  const scale = useHudFontScale();
  return (
    <View style={{ gap: 8, marginTop: 10 }}>
      <View style={s.row}>
        <View style={[s.hudPill, { backgroundColor: c.navySoft }]} accessible accessibilityLabel={`Net income ${moneyA11y(net)} per minute`}>
          <Text maxFontSizeMultiplier={scale} style={[s.hudLabel, { color: c.accent }]}>NET</Text>
          {typographyOn()
            ? <TabNum text={`${net >= 0 ? '+' : ''}${hudMoney(net)}/min`} font={F.b} size={13} style={[s.hudVal, { color: net >= 0 ? c.mint : c.rose }]} maxScale={scale} />
            : <Text maxFontSizeMultiplier={scale} style={[s.hudVal, { color: net >= 0 ? c.mint : c.rose }]}>{net >= 0 ? '+' : ''}{hudMoney(net)}/min</Text>}
        </View>
        <MatchdayPill />
      </View>
      <QuickChips />
    </View>
  );
}

/** Quick-action chips (RC Hud; with ui.hudUnified the Club-only third row). Follows the tick (cash). */
function QuickChips({ style, max }: { style?: ViewStyle; max?: number }) {
  const c = useColors();
  const { dispatch } = useGameActions();
  const game = useGameSelector((g) => g);
  const all = suggestions(game);
  const sug = max === undefined ? all : all.slice(0, max);
  const scale = useHudFontScale();
  // A-DS-23 (ui.designTokensV2): chip prices at full opacity; the RC 0.85 cream on turf is 4.15:1.
  const chipPriceOpacity = useFeatureFlag('ui.designTokensV2') ? 1 : undefined;
  // TF-A-06 (ui.nameFit, round 3 track A2): "Train V. Thomsen" or two lines, never "Train Valdemar Tho…".
  const nameFit = useFeatureFlag('ui.nameFit');
  const { fontScale } = useWindowDimensions();
  // Visual check I-4: with a chip limit (narrow screens) the chips share one fixed row (flex), so none is cut
  // at the screen edge; otherwise the RC horizontal scroller.
  const Row: React.ComponentType<React.ComponentProps<typeof ScrollView>> = max === undefined ? ScrollView : View;
  const rowProps = max === undefined
    ? { horizontal: true, showsHorizontalScrollIndicator: false, style, contentContainerStyle: { gap: 6 } }
    : { style: [style, { flexDirection: 'row' as const, gap: 6 }] };
  return (
    <>
      {sug.length > 0 && (
        <Row testID="hud-quick" {...rowProps}>
          {sug.map((q) => {
            const can = game.cash >= q.cost;
            const a = q.action;
            const fit = nameFit ? chipTitleFit(q.label, a.type === 'upgrade' ? game.players.find((p) => p.id === a.ids[0]) ?? null : null, Math.min(fontScale, scale ?? fontScale)) : null;
            return (
              <Pressable key={q.id} testID={`quick-${q.id}`} accessibilityRole="button" accessibilityLabel={`${q.label}, ${q.cost ? moneyA11y(q.cost) : q.sub}`}
                onPress={() => { tap(); dispatch(q.action); }}
                style={({ pressed }) => [s.chip, { backgroundColor: q.cost === 0 ? c.accent : can ? c.primary : '#FFF8EC24', transform: [{ scale: pressed ? 0.94 : 1 }] }, max !== undefined && { flex: 1, minWidth: 0 }]}>
                <Text maxFontSizeMultiplier={scale} style={[s.chipT, { color: q.cost === 0 ? c.secondary : c.secondaryForeground }]} numberOfLines={fit ? fit.lines : 1}>{fit ? fit.text : q.label}</Text>
                <Text maxFontSizeMultiplier={scale} style={[s.chipS, { color: q.cost === 0 ? c.secondary : c.secondaryForeground }, chipPriceOpacity !== undefined && { opacity: chipPriceOpacity }]}>{q.cost ? hudMoney(q.cost) : q.sub}</Text>
              </Pressable>
            );
          })}
        </Row>
      )}
    </>
  );
}

/** Compact HUD parts (A-DS-01, ui.hudV2): net/min under the cash and a matchday ring. */
function NetLine() {
  const c = useColors();
  const net = useGameSelector((g) => economy(g).net);
  const scale = useHudFontScale();
  if (typographyOn()) {
    return <TabNum testID="hud-net" label={`Net income ${moneyA11y(net)} per minute`} text={`${net >= 0 ? '+' : ''}${hudMoney(net)}/min`} font={F.b} size={fs(11)} maxScale={scale}
      style={{ fontFamily: F.b, fontSize: fs(11), color: net >= 0 ? c.mint : c.rose }} />;
  }
  return (
    <Text maxFontSizeMultiplier={scale} testID="hud-net" accessibilityLabel={`Net income ${moneyA11y(net)} per minute`}
      style={{ fontFamily: F.b, fontSize: fs(11), color: net >= 0 ? c.mint : c.rose, fontVariant: ['tabular-nums'] }}>
      {net >= 0 ? '+' : ''}{hudMoney(net)}/min
    </Text>
  );
}

/** Digits of the ring clock must fit inside the 44 pt ring (the colon takes the rest). */
const RING_DIGITS_FIT = 36;

function MatchdayRingHud() {
  const c = useColors();
  const { value, frac, warn, waiting, a11y } = useGameSelector(hudMatchday, shallowEqual);
  const R = 18;
  const scale = useHudFontScale();
  return (
    <Pressable testID="hud-league" onPress={() => { tap(); router.push('/league'); }} accessibilityRole="button"
      accessibilityLabel={a11y} accessibilityHint="Opens the matchday results"
      style={({ pressed }) => [s.ring, { opacity: pressed ? 0.8 : 1 }]}>
      <Svg width={44} height={44} viewBox="0 0 44 44" style={StyleSheet.absoluteFill}>
        <Circle cx={22} cy={22} r={R} stroke="#FFF8EC22" strokeWidth={4} fill="none" />
        <Circle cx={22} cy={22} r={R} stroke={warn ? c.rose : waiting ? c.accent : c.primary} strokeWidth={4} fill="none"
          strokeDasharray={`${2 * Math.PI * R}`} strokeDashoffset={ringOffset(frac, R)} strokeLinecap="round" transform="rotate(-90 22 22)" />
      </Svg>
      {typographyOn()
        ? <TabNum text={value} font={F.b} size={fs(10)} style={{ fontFamily: F.b, fontSize: fs(10), color: c.secondaryForeground }} maxScale={ringTextScale(scale ?? HUD_MAX_FONT_SCALE)} fit={RING_DIGITS_FIT} />
        : <Text maxFontSizeMultiplier={ringTextScale(scale)} adjustsFontSizeToFit={scale !== undefined} minimumFontScale={scale !== undefined ? 0.7 : undefined}
            style={{ fontFamily: F.b, fontSize: fs(10), color: c.secondaryForeground, fontVariant: ['tabular-nums'] }} numberOfLines={1}>{value}</Text>}
    </Pressable>
  );
}

export function MatchBanner({ banner, bottom }: { banner: Banner; bottom: number }) {
  const seasonV2 = useFeatureFlag('ui.seasonBanner');
  // F2 (round 3, ui.matchdayBanner, track B): results as a compact non-blocking strip. OFF: unchanged.
  const strip = useFeatureFlag('ui.matchdayBanner');
  if (strip && isResultBanner(banner.kind)) return <MatchdayStrip banner={banner} bottom={bottom} />;
  if (banner.kind === 'matchday' && banner.summary) return <MatchdayBanner banner={banner} bottom={bottom} />;
  if (seasonV2 && banner.kind !== 'match') return <SeasonBanner banner={banner} bottom={bottom} />;
  return <SingleBanner banner={banner} bottom={bottom} />;
}

/**
 * Season-end banner with ui.seasonBanner ON (plan/17 A1, A2, A4; components/seasonBanner.ts).
 * CHAMPIONS / PROMOTED get a bigger, gold-led treatment with a trophy or arrow motif; retirements
 * and a small prize sit on a muted line (never hidden; always in the VoiceOver text). With the
 * user's Reduce Motion setting: a 120 ms fade only, no spring, no pop. Same dismiss and timer as RC.
 */
function SeasonBanner({ banner, bottom }: { banner: Banner; bottom: number }) {
  const c = useColors();
  const { dismissBanner } = useGameActions();
  const motion = seasonBannerMotion(useReducedMotion(), REDUCED_FADE_MS);
  const kind = banner.kind as SeasonBannerKind;
  const v = seasonBannerView({ event: banner.event, kind, retired: banner.retired ?? [] }, banner.match, money);
  // Review R1: Dynamic Type capped at 1.3× (as WP06b's HUD), so the prize line is never clamped away.
  const textCap = HUD_MAX_FONT_SCALE;
  const champ = kind === 'champions', promo = kind === 'promoted', releg = kind === 'relegated';
  const big = champ || promo;
  const bg = promo ? c.accent : releg ? c.chalk : c.secondary;
  const fg = promo || releg ? c.secondary : c.secondaryForeground;
  const kickerColor = champ ? c.accent : promo ? c.secondary : releg ? c.mutedForeground : c.accent;
  const iconBg = champ ? c.accent : promo ? c.primary : releg ? c.navySoft : c.navySoft;
  const iconFg = champ ? c.secondary : c.primaryForeground;
  const pop = useSharedValue(motion.pop === 'spring' ? 0.6 : 1);
  useEffect(() => { if (motion.pop === 'none') { pop.value = 1; return; } pop.value = 0.6; pop.value = withSpring(1, { damping: 9, stiffness: 160 }); }, [banner.key, pop, motion.pop]);
  const popSt = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  useAnnounce('banner', v.a11y, String(banner.key));
  return (
    <Animated.View key={banner.key} testID={`banner-season-${kind}`}
      entering={motion.entering === 'fade' ? FadeIn.duration(motion.fadeMs) : FadeInDown.springify().damping(14)}
      exiting={motion.entering === 'fade' ? FadeOut.duration(motion.fadeMs) : FadeOutDown.duration(220)}
      style={[s.banner, { bottom, backgroundColor: bg, borderColor: champ ? c.accent : promo ? c.primary : c.navySoft }, big && { borderWidth: 3, borderBottomWidth: 6 }]}>
      <Pressable testID="banner-dismiss" onPress={dismissBanner} accessibilityRole="button" accessibilityLabel={v.a11y} accessibilityHint="Dismisses this result" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Animated.View style={[popSt, { width: big ? 56 : 46, height: big ? 56 : 46, borderRadius: big ? 28 : 23, alignItems: 'center', justifyContent: 'center', backgroundColor: iconBg }]}>
          <Feather name={v.icon} size={big ? 30 : 22} color={iconFg} />
        </Animated.View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text maxFontSizeMultiplier={textCap} style={{ fontFamily: F.b, fontSize: fs(big ? 13 : 11), letterSpacing: big ? 2 : 1.4, color: kickerColor }}>{v.kicker}</Text>
          <Text maxFontSizeMultiplier={textCap} style={{ fontFamily: F.b, fontSize: big ? 21 : 18, color: champ ? c.accent : fg }} numberOfLines={2}>{v.headline}</Text>
          <Text maxFontSizeMultiplier={textCap} style={{ fontFamily: F.m, fontSize: fs(12), color: fg, opacity: 0.85 }} numberOfLines={3}>{v.detail}</Text>
          {v.muted && <Text testID="banner-season-muted" maxFontSizeMultiplier={textCap} style={{ fontFamily: F.r, fontSize: fs(12), color: fg, opacity: 0.7 }} numberOfLines={3}>{v.muted}</Text>}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** One banner per shared matchday (U2/U7): W/D/L counts, one headline, one consequence line,
 *  Senior income only. Tap opens League › Matchday; swipe/timeout dismisses. */
function MatchdayBanner({ banner, bottom }: { banner: Banner; bottom: number }) {
  const c = useColors();
  const reduce = useReduceMotion();
  const { dismissBanner } = useGameActions();
  const m = banner.summary!;
  const pop = useSharedValue(0.6);
  // A-DS-40: no pop with reduced motion (fade only).
  useEffect(() => { if (reduce) { pop.value = 1; return; } pop.value = 0.6; pop.value = withSpring(1, { damping: 7, stiffness: 160 }); }, [banner.key, pop, reduce]);
  const popSt = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  useAnnounce('banner', m.a11y, String(banner.key));
  const open = () => { tap(); dismissBanner(); router.push({ pathname: '/league', params: { view: 'matchday', md: String(m.md) } }); };
  const single = m.single;
  return (
    <Animated.View key={banner.key} entering={reduce ? FadeIn.duration(REDUCED_FADE_MS) : FadeInDown.springify().damping(14)} exiting={reduce ? FadeOut.duration(REDUCED_FADE_MS) : FadeOutDown.duration(220)}
      style={[s.banner, { bottom, backgroundColor: c.secondary, borderColor: c.navySoft }]}>
      <Pressable testID="banner-matchday" onPress={open} accessibilityRole="button" accessibilityLabel={m.a11y} accessibilityHint="Opens all results"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Animated.View style={[popSt, s.scoreBox, { backgroundColor: single ? (single.res === 'W' ? c.turfDark : single.res === 'L' ? c.destructive : c.navySoft) : c.navySoft }]}>
          {single ? (<>
            <Text style={s.score}>{single.gf}<Text style={{ opacity: 0.6 }}>–</Text>{single.ga}</Text>
            <Text style={s.scoreSub}>{single.res === 'W' ? 'WIN' : single.res === 'L' ? 'LOSS' : 'DRAW'}</Text>
          </>) : (<>
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {([['W', m.w, c.turfDark], ['D', m.d, c.mutedForeground], ['L', m.l, c.destructive]] as const).map(([k, n, bg]) => (
                <View key={k} style={{ minWidth: 26, alignItems: 'center', backgroundColor: bg, borderRadius: 7, paddingHorizontal: 4, paddingVertical: 2 }}>
                  <Text style={{ fontFamily: F.b, fontSize: 16, color: '#FFF8EC', fontVariant: ['tabular-nums'] }}>{n}</Text>
                </View>
              ))}
            </View>
            <Text style={s.scoreSub}>W · D · L</Text>
          </>)}
        </Animated.View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.4, color: c.accent }}>MATCHDAY {m.md}</Text>
          <Text style={{ fontFamily: F.b, fontSize: 15, color: c.secondaryForeground }} numberOfLines={2}>{m.headline}</Text>
          {m.consequence && <Text style={{ fontFamily: F.m, fontSize: 12, color: c.secondaryForeground, opacity: 0.85 }} numberOfLines={2}>{m.consequence}</Text>}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          {m.seniorAmount !== null && (
            <Text style={{ fontFamily: numFont(17, F.b), fontSize: 17, color: m.seniorAmount >= 0 ? c.mint : c.rose }}>{m.seniorAmount >= 0 ? '+' : ''}{money(m.seniorAmount)}</Text>
          )}
          <Text style={{ fontFamily: F.s, fontSize: fs(11), color: c.accent }}>All results ›</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function SingleBanner({ banner, bottom }: { banner: Banner; bottom: number }) {
  const c = useColors();
  const reduce = useReduceMotion();
  const { dismissBanner } = useGameActions();
  const e = banner.event;
  const big = banner.kind !== 'match';
  const m = (banner.match ?? (banner.kind === 'match' ? e : undefined));
  const score = m?.title.match(/(\d+)–(\d+)/);
  const result = m?.title.split(' ')[0] ?? '';
  const bg = banner.kind === 'promoted' ? c.accent : banner.kind === 'relegated' ? c.chalk : c.secondary;
  const fg = banner.kind === 'match' ? c.secondaryForeground : c.secondary;
  const pop = useSharedValue(0.6);
  // A-DS-40: no pop with reduced motion (fade only).
  useEffect(() => { if (reduce) { pop.value = 1; return; } pop.value = 0.6; pop.value = withSpring(1, { damping: 7, stiffness: 160 }); }, [banner.key, pop, reduce]);
  const popSt = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const heading = banner.kind === 'promoted' ? 'Promoted' : banner.kind === 'relegated' ? 'Season over' : big ? 'Season complete' : 'Full time';
  const a11y = big
    ? `${heading}. ${e.text}. ${e.title}${e.amount ? `, prize ${money(e.amount)}` : ''}`
    : `${heading}. ${m?.title ?? ''}${m?.amount !== undefined ? `, ${m.amount >= 0 ? '+' : ''}${money(m.amount)}` : ''}`;
  useAnnounce('banner', a11y, String(banner.key));
  return (
    <Animated.View key={banner.key} entering={reduce ? FadeIn.duration(REDUCED_FADE_MS) : FadeInDown.springify().damping(14)} exiting={reduce ? FadeOut.duration(REDUCED_FADE_MS) : FadeOutDown.duration(220)}
      style={[s.banner, { bottom, backgroundColor: bg, borderColor: banner.kind === 'promoted' ? c.primary : c.navySoft }]}>
      <Pressable testID="banner-dismiss" onPress={dismissBanner} accessibilityRole="button" accessibilityLabel={a11y} accessibilityHint="Dismisses this result" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {score && (
          <Animated.View style={[popSt, s.scoreBox, { backgroundColor: result === 'Win' ? c.turfDark : result === 'Loss' ? c.destructive : c.navySoft }]}>
            <Text style={s.score}>{score[1]}<Text style={{ opacity: 0.6 }}>–</Text>{score[2]}</Text>
            <Text style={s.scoreSub}>{result.toUpperCase()}</Text>
          </Animated.View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.4, color: banner.kind === 'match' ? c.accent : c.primary }}>
            {banner.kind === 'promoted' ? 'PROMOTED' : banner.kind === 'relegated' ? 'SEASON OVER' : big ? 'SEASON COMPLETE' : 'FULL TIME'}
          </Text>
          <Text style={{ fontFamily: F.b, fontSize: big ? 18 : 15, color: fg }} numberOfLines={2}>
            {big ? e.text : m?.title.replace(/^(Win|Draw|Loss) \d+–\d+ /, '')}
          </Text>
          <Text style={{ fontFamily: F.m, fontSize: 12, color: fg, opacity: 0.8 }} numberOfLines={2}>
            {big ? `${e.title}${e.amount ? ` · prize ${money(e.amount)}` : ''}${banner.kind === 'relegated' ? ' · regroup and bounce back' : ''}` : m?.text.split(' · ')[0]}
          </Text>
        </View>
        {m?.amount !== undefined && !big && (
          <Text style={{ fontFamily: numFont(18, F.b), fontSize: 18, color: m.amount >= 0 ? c.mint : c.rose }}>{m.amount >= 0 ? '+' : ''}{money(m.amount)}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** D1: crest + title block as one group that can take a full line (stacked). OFF: no wrapper (RC tree). */
function IdentityGroup({ on, stacked, children }: { on: boolean; stacked: boolean; children: React.ReactNode }) {
  if (!on) return <>{children}</>;
  return <View style={[s.row, stacked ? s.identityStacked : s.identity]}>{children}</View>;
}

/** Visual check I-3 (ui.hudUnified): button subtitles in the Club dock stay on one line (full text in VoiceOver). */
const DockLine = React.createContext(false);

/** Round 3 (ui.hudUnified): which tab bar covers the screens below; app/(tabs)/_layout.tsx provides it. */
export const TabBarKindContext = React.createContext<TabBarKind>('none');

/**
 * `dock` (A-DS-03, WP15b): fixed action row under the content, above the tab bar; the match banner and
 * toasts move above its top edge. Only the Club screen V2 passes one; without it the layout is RC.
 * Round 3 (ui.hudUnified): every bottom distance comes from one rule (components/dockLayout.ts
 * bottomSpace: the real tab bar, measured on classic tabs); OFF = the RC constants.
 */
export function Screen({ title, children, scroll = true, scrollEnabled = true, dock }: { title: string; children: React.ReactNode; scroll?: boolean; scrollEnabled?: boolean; dock?: React.ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { message, banner } = useGameUi();
  const club = useGameSelector((g) => g.club);
  // U6: Senior's division if Senior exists, else the best-placed team (memoised on refs).
  const kicker = useGameSelector(headerKickerCached);
  const top = Platform.OS === 'web' ? 67 : insets.top;
  const unified = useFeatureFlag('ui.hudUnified');
  const space = bottomSpace(unified, {
    kind: React.useContext(TabBarKindContext), web: Platform.OS === 'web', insetBottom: insets.bottom,
    homeIndicator: initialWindowMetrics?.insets.bottom, measured: React.useContext(BottomTabBarHeightContext),
  });
  const bottom = space.base;
  useAnnounce('toast', message);
  const [dockHeight, setDockHeight] = React.useState<number | null>(null);
  const bannerAt = bannerBottom(bottom, dockHeight, dock !== undefined);
  // HUD cash on one line with digit cells (ui.typographyV2): title block and cash widths from onLayout.
  const cashFitOn = typographyOn();
  const [titleW, setTitleW] = React.useState<number | null>(null);
  const [cashW, setCashW] = React.useState<number | null>(null);
  const [lineW, setLineW] = React.useState<number | null>(null);
  const [columnW, setColumnW] = React.useState<number | null>(null);
  const settle = (set: React.Dispatch<React.SetStateAction<number | null>>) => (w: number) => set((old) => (old !== null && Math.abs(old - w) < 1 ? old : w));
  const cashFit = React.useMemo(() => (cashFitOn
    ? {
      room: titleW !== null && cashW !== null ? cashRoom({ title: titleW, cash: cashW, line: lineW ?? undefined, column: columnW ?? undefined }) : undefined,
      onCash: settle(setCashW), onLine: settle(setLineW),
    }
    : {}), [cashFitOn, titleW, cashW, lineW, columnW]);
  const onColumn = cashFitOn ? (e: LayoutChangeEvent) => settle(setColumnW)(e.nativeEvent.layout.width) : undefined;
  const onTitle = cashFitOn ? (e: LayoutChangeEvent) => settle(setTitleW)(e.nativeEvent.layout.width) : undefined;
  const tabsV2 = useFeatureFlag('nav.tabsV2');
  const scale = useHudFontScale();
  // A-DS-01 (ui.hudV2): Club keeps the full HUD; every other screen gets the compact one. OFF = RC.
  // Round 3 F3 (ui.hudUnified): one structure everywhere, Club adds quick actions below (hudRows).
  const pathname = usePathname();
  const variant = hudVariantFor(useFeatureFlag('ui.hudV2'), pathname);
  const { width: winW, height: winH, fontScale } = useWindowDimensions();
  const rows = hudRows(variant, unified, pathname, winH);
  // Review 2.0.0 D1: with any Part A header flag ON, the club name is not cut (components/headerFit.ts):
  // short kicker, shrink/wrap to 2 lines at >= 12 pt, or the identity on its own row. All OFF = RC.
  const shopPlus = useFeatureFlag('nav.shopFromBalance');
  const fitOn = variant !== 'rc' || unified || tabsV2 || shopPlus || cashFitOn;
  const cashChars = useGameSelector((g) => (fitOn ? [...hudMoney(g.cash)].length : 0));
  const netText = useGameSelector((g) => {
    if (!fitOn || !rows.netUnderCash) return '';
    const net = economy(g).net;
    return `${net >= 0 ? '+' : ''}${hudMoney(net)}/min`;
  });
  const fit = React.useMemo(() => {
    if (!fitOn) return null;
    const textScale = Math.min(fontScale, scale ?? fontScale);
    const cashScale = Math.min(fontScale, scale ?? (cashFitOn ? HUD_MAX_FONT_SCALE : fontScale));
    const column = cashColumnEstimate({
      cashChars, cashCell: digitCell(cashFitOn ? s.cash.fontFamily as string : F.b, 24, cashScale) ?? 24 * cashScale, plus: shopPlus ? 28 : 0,
      ...(rows.netUnderCash ? { net: netText, netSize: fs(11) * textScale } : {}),
    });
    return headerFit({ width: winW, variant: rows.shell === 'rc' ? 'club' : rows.shell, gear: tabsV2, column, scale: textScale, kickerSize: fs(11), title, kicker, name: club.name, shortKicker: unified });
  }, [fitOn, fontScale, scale, cashFitOn, cashChars, shopPlus, rows.netUnderCash, rows.shell, netText, winW, tabsV2, title, kicker, club.name, unified]);
  const stacked = fit?.stacked === true;
  // Stacked: the identity is a full-width first line; the spacer before the controls measures the
  // title room for the cash fit instead (same cashRoom rule as beside the identity).
  const onIdentity = stacked ? undefined : onTitle;
  const kickerText = fit ? fit.kicker : fullKicker(title, kicker);
  const header = rows.shell !== 'rc' ? (
    <View testID={rows.shell === 'unified' ? 'hud-unified' : 'hud-compact'} style={[s.header, { paddingTop: top + 6, backgroundColor: c.secondary }]}>
      <View style={stacked ? [s.row, s.rowStacked] : s.row}>
        <IdentityGroup on={fitOn} stacked={stacked}>
        <Crest crest={club.crest} primary={club.primary} secondary={club.secondary} label={club.shortName} size={32} />
        <View style={{ flex: 1, marginLeft: 4, minWidth: 0 }} onLayout={onIdentity}>
          <Text maxFontSizeMultiplier={scale} style={[s.kicker, { color: c.accent }]} numberOfLines={1}>{kickerText}</Text>
          <Text maxFontSizeMultiplier={scale} style={[s.clubCompact, { color: c.secondaryForeground }, fit && { fontSize: fit.nameSize }]} numberOfLines={fit ? fit.nameLines : 1}>{club.name}</Text>
        </View>
        </IdentityGroup>
        {stacked && <View style={{ flex: 1 }} onLayout={onTitle} />}
        {rows.ring && <MatchdayRingHud />}
        {tabsV2 && <SettingsGear />}
        <View style={{ alignItems: 'flex-end' }} onLayout={onColumn}>
          <HeaderCash />
          <NetLine />
        </View>
      </View>
      {rows.strip && <View style={[s.row, { marginTop: 8 }]}><MatchdayPill /></View>}
      {rows.quick && <QuickChips style={{ marginTop: 8 }} max={quickChipLimit(winW)} />}
    </View>
  ) : (
    <View style={[s.header, { paddingTop: top + 6, backgroundColor: c.secondary }]}>
      <View style={stacked ? [s.row, s.rowStacked] : s.row}>
        <IdentityGroup on={fitOn} stacked={stacked}>
        <Crest crest={club.crest} primary={club.primary} secondary={club.secondary} label={club.shortName} size={40} />
        <View style={{ flex: 1, marginLeft: 6 }} onLayout={onIdentity}>
          <Text maxFontSizeMultiplier={scale} style={[s.kicker, { color: c.accent }]} numberOfLines={1}>{kickerText}</Text>
          <Text maxFontSizeMultiplier={scale} style={[s.club, { color: c.secondaryForeground }, fit && { fontSize: fit.nameSize }]} numberOfLines={fit ? fit.nameLines : 1}>{club.name}</Text>
        </View>
        </IdentityGroup>
        {stacked && <View style={{ flex: 1 }} onLayout={onTitle} />}
        {tabsV2 && <SettingsGear />}
        <HeaderCash />
      </View>
      <Hud />
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <CashFit.Provider value={cashFit}>{header}</CashFit.Provider>
      {scroll ? (
        <ScrollView scrollEnabled={scrollEnabled} contentContainerStyle={{ padding: 14, paddingBottom: dock !== undefined ? space.scrollDocked : space.scroll, gap: 12 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : <View style={{ flex: 1 }}>{children}</View>}
      {dock !== undefined && (
        <View testID="screen-dock" onLayout={(e) => setDockHeight(e.nativeEvent.layout.height)}
          style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: space.dock, gap: 8, backgroundColor: c.background, borderTopWidth: 1, borderColor: c.border }}>
          <DockLine.Provider value={unified}>{dock}</DockLine.Provider>
        </View>
      )}
      {banner && <MatchBanner banner={banner} bottom={bannerAt} />}
      {message && (
        <View pointerEvents="none" style={[s.toast, { bottom: toastBottom(bannerAt, !!banner), backgroundColor: c.foreground }]}>
          <Text style={{ color: c.background, fontFamily: F.m, fontSize: 14 }}>{message}</Text>
        </View>
      )}
    </View>
  );
}

export function Card({ children, style, title, right, kicker }: { children?: React.ReactNode; style?: ViewStyle; title?: string; right?: React.ReactNode; kicker?: string }) {
  const c = useColors();
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: c.radius + 4, borderWidth: 1, borderColor: c.border, borderBottomWidth: 3, padding: 14, gap: 10 }, style]}>
      {(title || kicker) && (
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            {kicker && <Text style={[s.kicker, { color: c.primary }]}>{kicker.toUpperCase()}</Text>}
            {title && <Text accessibilityRole="header" style={[s.h, { color: (style?.backgroundColor === c.secondary ? c.secondaryForeground : c.foreground) }]}>{title}</Text>}
          </View>
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

type BtnProps = {
  /** A function is evaluated when needed (press / accessibility), so it can read live values such as cash. */
  label: string; sub?: string; onPress: () => void; disabled?: boolean; reason?: string | (() => string); kind?: 'primary' | 'dark' | 'ghost' | 'danger' | 'gold'; small?: boolean; testID?: string;
  /** The exact price; with ui.typographyV2 VoiceOver adds ", exactly $1,234,567" (the caption is rounded). */
  exact?: number;
  /** Show label/sub exactly as given (store prices and other text not from formatMoney): no A-DS-11 rounding. */
  raw?: boolean;
};

export function Btn({ label, sub, onPress, disabled, reason: reasonProp, kind = 'primary', small, testID, exact, raw }: BtnProps) {
  const c = useColors();
  const dockLine = React.useContext(DockLine);
  const { notify } = useGameActions();
  const reason = typeof reasonProp === 'function' ? reasonProp : () => reasonProp;
  // Unavailable actions are neutral grey (not faded red/green) so price and label stay readable.
  const bg = disabled ? c.unavailable : { primary: c.primary, dark: c.secondary, ghost: c.muted, danger: c.destructive, gold: c.accent }[kind];
  const edge = disabled ? c.unavailableEdge : { primary: c.primaryEdge, dark: '#0A1428', ghost: c.border, danger: '#7E1A14', gold: '#C99A12' }[kind];
  const fg = disabled ? c.unavailableForeground : kind === 'ghost' || kind === 'gold' ? c.foreground : c.primaryForeground;
  // VoiceOver reads the RC caption (not the 4-digit display) plus the exact price when known.
  const exactText = exact !== undefined && typographyOn() ? exactMoneyText(exact) : null;
  const shown = (t: string) => (raw ? t : sig4Text(t));
  const dockSub = dockLine && sub ? priceFirst(shown(sub)) : null;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={`${sub ? `${label}, ${sub}` : label}${exactText ? `, exactly ${exactText}` : ''}`}
      accessibilityHint={disabled ? reason() : undefined}
      hitSlop={small || !sub ? SLOP : undefined}
      onPress={() => { if (disabled) { const r = reason(); if (r) notify(r); return; } tap(); onPress(); }}
      style={({ pressed }) => [{
        backgroundColor: bg, borderRadius: 999, paddingVertical: small ? 7 : 11, paddingHorizontal: small ? 12 : 16,
        borderBottomWidth: pressed && !disabled ? 0 : 3, borderBottomColor: edge, marginTop: pressed && !disabled ? 3 : 0,
        alignItems: 'center', transform: [{ scale: pressed && !disabled ? 0.97 : 1 }],
      }]}
    >
      <Text style={{ color: fg, fontFamily: F.b, fontSize: small ? 13 : 15 }}>{shown(label)}</Text>
      {sub ? (dockLine && dockSub ? (
        // Delta review N1: in the dock the price comes first and is never truncated; only the rest may end in "…".
        <View testID={testID ? `${testID}-sub` : undefined} style={{ flexDirection: 'row', maxWidth: '100%' }}>
          <Text style={{ color: fg, fontFamily: F.m, fontSize: fs(11), opacity: disabled ? 1 : 0.85, flexShrink: 0 }}>{dockSub.price}</Text>
          {dockSub.rest ? <Text numberOfLines={1} style={{ color: fg, fontFamily: F.m, fontSize: fs(11), opacity: disabled ? 1 : 0.85, flexShrink: 1 }}>{` · ${dockSub.rest}`}</Text> : null}
        </View>
      ) : <Text numberOfLines={dockLine ? 1 : undefined} style={{ color: fg, fontFamily: F.m, fontSize: fs(11), opacity: disabled ? 1 : 0.85 }}>{shown(sub)}</Text>) : null}
    </Pressable>
  );
}

/**
 * A Btn whose only cash dependency is "can I afford `cost`?". It subscribes to
 * that boolean itself, so the screen around it does not need to follow cash
 * every second. `disabled`/`reason` cover the non-cash conditions and win;
 * `short` words the shortfall (exact live amount at press time).
 */
export function CostBtn({ cost, disabled, reason, short = (n) => `Need ${money(n)} more`, ...rest }: Omit<BtnProps, 'reason'> & {
  cost: number; reason?: string; short?: (shortfall: number) => string;
}) {
  const canAfford = useGameSelector((g) => affordable(g, cost));
  const live = useGameSnapshot();
  return <Btn exact={cost} {...rest} disabled={disabled || !canAfford}
    reason={disabled ? reason : () => short(cost - live().cash)} />;
}

export function Seg<T extends string | number>({ options, value, onChange, labels, testID }: { options: readonly T[]; value: T; onChange: (v: T) => void; labels?: string[]; testID?: string }) {
  const c = useColors();
  return (
    <View accessibilityRole="tablist" style={[s.row, { backgroundColor: c.muted, borderRadius: 999, padding: 3 }]}>
      {options.map((o, i) => (
        <Pressable key={String(o)} testID={testID ? `${testID}-${o}` : undefined}
          accessibilityRole="tab" accessibilityState={{ selected: o === value }} accessibilityLabel={labels?.[i] ?? String(o)}
          hitSlop={SLOP} onPress={() => { tap(); onChange(o); }} style={{ flex: 1, paddingVertical: 8, borderRadius: 999, backgroundColor: o === value ? c.secondary : 'transparent', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.s, fontSize: 12, color: o === value ? c.secondaryForeground : c.mutedForeground }} numberOfLines={1}>{labels?.[i] ?? String(o)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Progress bar that eases to its new value. */
export function Bar({ value, color, track, height = 8 }: { value: number; color: string; track?: string; height?: number }) {
  const c = useColors();
  const v = useSharedValue(0);
  useEffect(() => { v.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 600, easing: Easing.out(Easing.cubic) }); }, [value, v]);
  const st = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track ?? c.muted, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, st]} />
    </View>
  );
}

export function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, minWidth: 90 }}>
      <Text style={{ fontFamily: F.m, fontSize: fs(11), color: c.mutedForeground, letterSpacing: 0.6 }}>{label.toUpperCase()}</Text>
      <Text style={{ fontFamily: numFont(18, F.b), fontSize: 18, color: tone ?? c.foreground }}>{value}</Text>
    </View>
  );
}

export function Muted({ children }: { children: React.ReactNode }) {
  const c = useColors();
  return <Text style={{ fontFamily: F.r, fontSize: 13, color: c.mutedForeground, lineHeight: 19 }}>{children}</Text>;
}

// WP02 SEAM (not wired, see CLAUDE_REVIEW/impl/kontrakter/wp06-gamecontext-seam.md): when GameContext
// catches NewerSaveError (A-SAV-05) it must expose that through useGameUi(), and this Gate shows a
// "Save from a newer version" screen with "Try again" only: no "Start a new club" path.
export function Gate({ children }: { children: React.ReactNode }) {
  const c = useColors();
  const { status, error, canStartNewClub, recoveryNotice } = useGameUi();
  const { retry, startNewClub, dismissRecoveryNotice } = useGameActions();
  const [confirmNew, setConfirmNew] = React.useState(false);
  React.useEffect(() => { if (status !== 'error') setConfirmNew(false); }, [status]);
  if (status === 'ready' && !recoveryNotice) return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
      {status === 'loading' ? (
        <>
          <ActivityIndicator color={c.accent} />
          <Text style={{ color: c.secondaryForeground, fontFamily: F.s }}>Opening the gates</Text>
        </>
      ) : status === 'ready' ? (
        <>
          <Text style={{ color: c.secondaryForeground, fontFamily: F.b, fontSize: 20, textAlign: 'center' }}>Your club was recovered</Text>
          <Text style={{ color: c.secondaryForeground, opacity: 0.75, fontFamily: F.r, textAlign: 'center' }}>{recoveryNotice}</Text>
          <Btn label="Continue" onPress={dismissRecoveryNotice} kind="gold" testID="recovery-continue" />
        </>
      ) : (
        <>
          <Text style={{ color: c.secondaryForeground, fontFamily: F.b, fontSize: 20, textAlign: 'center' }}>Your save could not be read</Text>
          <Text style={{ color: c.secondaryForeground, opacity: 0.75, fontFamily: F.r, textAlign: 'center' }}>
            It has not been deleted or overwritten{canStartNewClub ? ' and a copy is kept on this device' : ''}. {error}
          </Text>
          <Btn label="Try again" onPress={retry} kind="gold" testID="retry-load" />
          {canStartNewClub && (confirmNew ? (
            <>
              <Text style={{ color: c.secondaryForeground, opacity: 0.75, fontFamily: F.r, textAlign: 'center' }}>
                You start again from the beginning. The unreadable save stays on this device so it can be recovered later; it is not deleted.
              </Text>
              <Btn label="Start a new club" onPress={startNewClub} kind="danger" testID="start-new-club-confirm" />
              <Btn label="Cancel" onPress={() => setConfirmNew(false)} kind="ghost" small testID="start-new-club-cancel" />
            </>
          ) : (
            <Btn label="Start a new club instead" onPress={() => setConfirmNew(true)} kind="ghost" small testID="start-new-club" />
          ))}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 14, paddingBottom: 12, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // D1: the identity group (crest + title block) shares the row, or takes a full line when stacked.
  identity: { flex: 1, minWidth: 0 },
  identityStacked: { flexBasis: '100%' },
  rowStacked: { flexWrap: 'wrap', rowGap: 6 },
  kicker: { fontFamily: F.b, fontSize: fs(11), letterSpacing: 1.6 },
  club: { fontFamily: F.b, fontSize: 19 },
  clubCompact: { fontFamily: F.b, fontSize: 15 },
  ring: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cash: { fontFamily: numFont(24, F.b), fontSize: 24, fontVariant: ['tabular-nums'] },
  gear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  shopPlus: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  shopPlusText: { fontFamily: F.b, fontSize: 16, lineHeight: 18 },
  h: { fontFamily: F.b, fontSize: 16 },
  hudPill: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  hudLabel: { fontFamily: F.b, fontSize: fs(10), letterSpacing: 1.2 },
  hudVal: { fontFamily: F.b, fontSize: 13, fontVariant: ['tabular-nums'] },
  chip: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, minWidth: 74, minHeight: 44, justifyContent: 'center' },
  chipT: { fontFamily: F.b, fontSize: 12, maxWidth: 130 },
  chipS: { fontFamily: F.m, fontSize: fs(11), opacity: 0.85 },
  toast: { position: 'absolute', alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, maxWidth: '90%' },
  banner: { position: 'absolute', left: 12, right: 12, borderRadius: 20, padding: 12, borderWidth: 2, borderBottomWidth: 5, shadowColor: '#14213D', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  scoreBox: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center' },
  score: { fontFamily: numFont(26, F.b), fontSize: 26, color: '#FFF8EC', fontVariant: ['tabular-nums'] },
  scoreSub: { fontFamily: F.b, fontSize: fs(9), letterSpacing: 1.4, color: '#FFF8EC' },
});
