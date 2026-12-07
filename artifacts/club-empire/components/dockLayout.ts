// Club dock and match banner (A-DS-03, WP15b). Pure, no React Native, so game/club-dock.check.ts can test
// it. Screen (components/ui.tsx) uses it only when a screen passes a dock; today only the Club screen V2
// (club.stadiumCard) does, so every other screen and the flag-OFF Club screen keep the RC layout.

/** Gap between the dock's top edge and the banner's bottom edge (A-DS-03: at most 72 pt above it). */
export const DOCK_BANNER_GAP = 8;
export const DOCK_BANNER_MAX_GAP = 72;

/**
 * Banner `bottom` offset. Without a dock: the RC value (just above the tab bar). With a dock of measured
 * total height (it already includes the tab-bar clearance): above the dock's top edge, so the banner
 * never covers the dock's buttons. Before the dock has been measured the banner waits above the RC spot
 * plus a conservative dock estimate.
 */
export function bannerBottom(screenBottom: number, dockHeight: number | null | undefined, hasDock: boolean): number {
  if (!hasDock) return screenBottom;
  const h = typeof dockHeight === 'number' && Number.isFinite(dockHeight) && dockHeight > 0 ? dockHeight : screenBottom + DOCK_ESTIMATE;
  return Math.max(screenBottom, h) + DOCK_BANNER_GAP;
}
/** Dock content estimate (two 44 pt button rows with padding) used until onLayout reports. */
export const DOCK_ESTIMATE = 72;
/** Toasts sit above the banner area as in RC (RC: +96 when a banner shows). */
export const toastBottom = (base: number, banner: boolean): number => (banner ? base + 96 : base);

// --- Delta review N1 (ui.hudUnified): the dock subtitle is one line, but its price is never cut --------
/** Splits "+ Coaches $11.00 · 10/10" into the price ("$11.00", rendered first and never truncated) and the
 *  rest ("+ Coaches · 10/10", may end in "…"). Null when the text holds no price (then RC one line). */
const PRICE = /-?\$[0-9][0-9.,]*(?:Qa|[KMBT])?/;
export function priceFirst(text: string): { price: string; rest: string } | null {
  const m = PRICE.exec(text);
  if (!m) return null;
  const rest = (text.slice(0, m.index) + text.slice(m.index + m[0].length))
    .replace(/\s+/g, ' ').replace(/\s+·/g, ' ·').replace(/^\s*·\s*|\s*·\s*$/g, '').trim();
  return { price: m[0], rest };
}
/** Text width of the left dock button (flex 1.3 of 2.3, row gap 10, screen padding 2×14, Btn padding 2×16). */
export const dockSignTextWidth = (screenWidth: number): number => ((screenWidth - 28 - 10) * 1.3) / 2.3 - 32;

// --- Round 3 TF-A-04 / TF-A-05 (flag ui.hudUnified): one bottom-space rule for every Screen --------
/**
 * Which tab bar sits over the screen: 'native' = iOS 26 NativeTabs (liquid glass), 'classic' = JS
 * bottom tabs (iOS < 26, Android, web), 'none' = a stack screen above the tabs (History route,
 * Settings, team pages). app/(tabs)/_layout.tsx provides it; anything outside the tabs reads 'none'.
 */
export type TabBarKind = 'native' | 'classic' | 'none';
/** UIKit tab bar content height on iPhone (without the home indicator). */
export const TAB_BAR_CONTENT = 49;
/** Web: the classic tab bar is styled 84 pt high (app/(tabs)/_layout.tsx). */
export const WEB_TAB_BAR = 84;
/** Breathing room under the last scroll item, above the tab bar. */
export const SCROLL_TAIL = 24;
/** Gap between the dock buttons and the tab bar's top edge. */
export const DOCK_TAB_GAP = 8;
/** Banner/toast base above the tab bar (as RC: 12 pt above it). */
export const BANNER_TAB_GAP = 12;

export type BottomInput = {
  kind: TabBarKind;
  web: boolean;
  /** useSafeAreaInsets().bottom where the Screen renders. Inside NativeTabs this comes from the tab's own
   *  SafeAreaProvider and can already include the tab bar; elsewhere it is the home indicator (0 or 34). */
  insetBottom: number;
  /** The window's home-indicator inset (initialWindowMetrics); falls back to insetBottom. */
  homeIndicator?: number | null;
  /** BottomTabBarHeightContext (classic tabs measure their bar, home indicator included). */
  measured?: number | null;
};
const finite = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Distance from the screen's bottom edge to the top edge of whatever covers it (tab bar or home indicator). */
export function tabBarClearance(i: BottomInput): number {
  const inset = finite(i.insetBottom) ? i.insetBottom : 0;
  const home = finite(i.homeIndicator) ? i.homeIndicator : inset;
  if (i.kind === 'none') return i.web ? 0 : inset;
  if (i.kind === 'classic') return finite(i.measured) && i.measured > 0 ? i.measured : i.web ? WEB_TAB_BAR : home + TAB_BAR_CONTENT;
  // Native tabs: never less than a full UIKit bar over the home indicator, whichever inset UIKit reports.
  return Math.max(inset, home + TAB_BAR_CONTENT);
}

export type BottomSpace = {
  /** `bottom` in Screen: banner and toast base (RC: (web ? 84 : inset + 56) + 12). */
  base: number;
  /** ScrollView paddingBottom without a dock. */
  scroll: number;
  /** ScrollView paddingBottom with a dock (the dock is in flow and clears the tab bar itself). */
  scrollDocked: number;
  /** Dock paddingBottom. */
  dock: number;
};
/** RC numbers (flag OFF): one constant for every screen, tab or not. */
export function rcBottomSpace(web: boolean, insetBottom: number): BottomSpace {
  const base = (web ? 84 : insetBottom + 56) + 12;
  return { base, scroll: base + 40, scrollDocked: 24, dock: base };
}
/** ui.hudUnified: from the real tab bar (measured on classic tabs, UIKit rule on native tabs). */
export function bottomSpace(unified: boolean, i: BottomInput): BottomSpace {
  if (!unified) return rcBottomSpace(i.web, i.insetBottom);
  const clear = tabBarClearance(i);
  return { base: clear + BANNER_TAB_GAP, scroll: clear + SCROLL_TAIL, scrollDocked: 24, dock: clear + DOCK_TAB_GAP };
}
