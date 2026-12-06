// Navigation shell decisions (WP06; MASTER-del-A §5.1). Pure data and functions, no React Native
// imports, so game/wp06-nav.check.ts can test them headlessly. Every Part A change is selected by
// a WP04 flag; with the flag OFF the RC 1.2.0 value is returned unchanged.

export type TabDef = {
  readonly name: 'index' | 'squad' | 'league' | 'business' | 'more';
  readonly title: string;
  /** SF Symbol (iOS), default and selected. */
  readonly sf: string;
  readonly sfOn: string;
  /** Feather icon (Android/web fallback). */
  readonly feather: string;
};

/** RC 1.2.0 tab bar, unchanged (app/(tabs)/_layout.tsx at 390eac2). */
export const RC_TABS: readonly TabDef[] = Object.freeze([
  { name: 'index', title: 'Club', sf: 'sportscourt', sfOn: 'sportscourt.fill', feather: 'home' },
  { name: 'squad', title: 'Squad', sf: 'person.3', sfOn: 'person.3.fill', feather: 'users' },
  { name: 'league', title: 'League', sf: 'trophy', sfOn: 'trophy.fill', feather: 'award' },
  { name: 'business', title: 'Business', sf: 'building.2', sfOn: 'building.2.fill', feather: 'briefcase' },
  { name: 'more', title: 'More', sf: 'ellipsis.circle', sfOn: 'ellipsis.circle.fill', feather: 'more-horizontal' },
].map(t => Object.freeze(t)) as TabDef[]);

/**
 * Part A tab bar (A-NAV-01/02): Club · Squad · League · Business · History.
 * - League uses a table icon (list.number), not a trophy; trophies move to History.
 * - History takes the fifth slot. It reuses the `more` route so no route file is added and the
 *   flag-OFF tab bar stays exactly RC; the More content moves to /settings behind the gear (A-NAV-04).
 */
export const PART_A_TABS: readonly TabDef[] = Object.freeze(RC_TABS.map(t =>
  t.name === 'league' ? Object.freeze({ ...t, sf: 'list.number', sfOn: 'list.number', feather: 'list' })
  : t.name === 'more' ? Object.freeze({ ...t, title: 'History', sf: 'clock', sfOn: 'clock.fill', feather: 'clock' })
  : t));

/** Tabs for the current flag state (`nav.tabsV2`). */
export const tabsFor = (tabsV2: boolean): readonly TabDef[] => (tabsV2 ? PART_A_TABS : RC_TABS);

/** Settings route behind the gear (A-NAV-04). Only reachable while `nav.tabsV2` is ON. */
export const SETTINGS_ROUTE = '/settings' as const;

/** Shop target for "Shop from balance" (A-NAV-10): the existing Club shop tab in Business (A-NAV-13). */
export const SHOP_ROUTE = Object.freeze({ pathname: '/business', params: Object.freeze({ tab: 'shop' }) } as const);

/**
 * Exact dollar amount with thousands separators, for amounts the HUD abbreviates (A-DS-15).
 * Grouping is done by hand (no Intl dependency on Hermes). Returns null when nothing is abbreviated
 * (below $10,000 formatMoney already shows the whole value) or the value is not a safe integer.
 */
export function exactMoneyText(n: number): string | null {
  if (!Number.isFinite(n) || Math.abs(n) < 1e4) return null;
  const whole = Math.round(Math.abs(n));
  if (!Number.isSafeInteger(whole)) return null;
  return `${n < 0 ? '-' : ''}$${String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

/**
 * VoiceOver label for the tappable balance (A-NAV-10: the balance must read as an entry point).
 * A-DS-15 interaction form chosen in WP06: the exact amount is spoken by VoiceOver after the short form.
 */
export const shopFromBalanceLabel = (cashText: string, exact: string | null = null): string =>
  `Cash ${cashText}${exact ? `, exactly ${exact}` : ''}. Opens the Shop`;

/**
 * What the More / History slot shows (A-NAV-04/05, §15 nr. 8 approved: Milestones in History).
 * - tabsV2 OFF: RC More screen, unchanged (plus the privacy link when `settings.privacyPolicy` is ON,
 *   the TF1 entry point accepted by the coordinator, R5 alternative).
 * - tabsV2 ON: History (Milestones today; WP14's hub fills the rest behind `history.hub`);
 *   everything else from More is in Settings.
 */
export type MoreSlot = 'rcMore' | 'history';
export const moreSlotFor = (tabsV2: boolean): MoreSlot => (tabsV2 ? 'history' : 'rcMore');

/**
 * WP14a hub (kontrakter/wp14a-entry.md): with `history.hub` ON the History slot shows WP14a's
 * HistoryScreen. It stays in the `more` route (no app/(tabs)/history.tsx): a new file in (tabs)
 * would add a sixth tab to the classic tab bar with the flags OFF.
 */
export const historySlotShowsHub = (tabsV2: boolean, historyHub: boolean): boolean => tabsV2 && historyHub;
/** WP14a's stack route; reachable from More while `nav.tabsV2` is OFF. */
export const HISTORY_ROUTE = '/history' as const;
/** League segments (A-NAV-03): with `history.hub` ON, Trophies lives in History only. */
export const leagueViewsFor = (historyHub: boolean): readonly ('matchday' | 'trophies')[] =>
  historyHub ? ['matchday'] : ['matchday', 'trophies'];

/** Sections of the RC More screen and where each one lives (table 5.1.1). */
export const MORE_SECTIONS = Object.freeze(['identity', 'milestones', 'historyLink', 'developer', 'testSave', 'privacy', 'danger'] as const);
export type MoreSection = typeof MORE_SECTIONS[number];
export function sectionsFor(screen: 'rcMore' | 'settings' | 'history', flags: { privacyPolicy: boolean; historyHub?: boolean }): MoreSection[] {
  const privacy = flags.privacyPolicy ? (['privacy'] as const) : [];
  // history.hub ON: Milestones are claimed in the hub's Trophy Room; More links there instead (no duplicate).
  const milestones = flags.historyHub ? 'historyLink' : 'milestones';
  if (screen === 'history') return ['milestones'];
  if (screen === 'settings') return ['identity', 'developer', 'testSave', ...privacy, 'danger'];
  return ['identity', milestones, 'developer', 'testSave', ...privacy, 'danger'];
}
