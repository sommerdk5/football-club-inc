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
