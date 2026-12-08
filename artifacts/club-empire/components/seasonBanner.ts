// Season-end banner (plan/17 A1, A2, A4; flag ui.seasonBanner, owner-approved 6.12.2026). Pure,
// no React Native: the selection runs in GameContext, the view model in components/ui.tsx.
// Display only. Nothing here changes events, their order, rewards, saves, ads or the banner timer.
//
// A1: the engine adds "Season N finished: <pos>" and then "<name> retired" (one per retiring
// senior, kind 'season' too). RC picks the NEWEST season event, so a retirement replaced
// PROMOTED/RELEGATED. With the flag ON the season-finished event wins; retirements are kept and
// shown as a secondary line. Flag OFF = the RC expression, unchanged.
// A2: first place in Division 1 ("Staying in Division 1.") gets its own CHAMPIONS variant.
// A4: a prize that is small next to the season's final matchday net is shown on a muted line
// (never hidden; it is always in the VoiceOver text too).

import type { GameEvent } from '../game/engine';

export type SeasonBannerKind = 'champions' | 'promoted' | 'relegated' | 'season';

export type SeasonPick = {
  /** The event the banner shows (RC: newest season event; ON: the season-finished event). */
  event: GameEvent;
  kind: SeasonBannerKind;
  /** "<name> retired" events of the same season end, oldest first ([] with the flag OFF). */
  retired: GameEvent[];
};

/** "Season 12 finished: 1st" (engine endSeason). Player names never contain " finished: ". */
const FINISHED = /^Season \d+ finished: (\d+)(?:st|nd|rd|th)$/;
export const isSeasonFinished = (e: GameEvent): boolean => e.kind === 'season' && FINISHED.test(e.title);

/** RC 1.2.0 kind of a season event (text prefix only). */
const rcKind = (e: GameEvent): SeasonBannerKind =>
  (e.text.startsWith('Promoted') ? 'promoted' : e.text.startsWith('Relegated') ? 'relegated' : 'season');

/** First place while staying in Division 1 = the Division 1 title. */
export function isChampions(e: GameEvent): boolean {
  const m = FINISHED.exec(e.title);
  return e.kind === 'season' && !!m && Number(m[1]) === 1 && /^Staying in Division 1\.$/.test(e.text);
}

/**
 * Season event for the banner from the fresh events (oldest first, as in game.events).
 * v2 = flag ui.seasonBanner. OFF: exactly RC (newest season event, kind by text prefix).
 */
export function pickSeasonEvent(fresh: readonly GameEvent[], v2: boolean): SeasonPick | null {
  const rev = [...fresh].reverse();
  const newest = rev.find(e => e.kind === 'season');
  if (!newest) return null;
  if (!v2) return { event: newest, kind: rcKind(newest), retired: [] };
  const finished = rev.find(isSeasonFinished);
  // No season-finished event in this batch (should not happen: both come from one endSeason call):
  // fall back to RC so nothing is lost.
  if (!finished) return { event: newest, kind: rcKind(newest), retired: [] };
  const retired = fresh.filter(e => e.kind === 'season' && e.id > finished.id && !isSeasonFinished(e));
  return { event: finished, kind: isChampions(finished) ? 'champions' : rcKind(finished), retired };
}

/** Haptic per banner kind. RC: promoted → success, relegated → warning, else light. ON adds champions → success. */
export function seasonHaptic(kind: SeasonBannerKind): 'success' | 'warning' | 'light' {
  return kind === 'promoted' || kind === 'champions' ? 'success' : kind === 'relegated' ? 'warning' : 'light';
}

/** A4: below this share of the final matchday net a prize is shown muted (plan/17: 1 %). */
export const SMALL_PRIZE_SHARE = 0.01;
export function prizeIsSmall(prize: number | undefined, lastMatchNet: number | undefined): boolean {
  if (!prize || prize <= 0 || lastMatchNet === undefined || !Number.isFinite(lastMatchNet) || lastMatchNet <= 0) return false;
  return prize < lastMatchNet * SMALL_PRIZE_SHARE;
}

/** Retirement summary for the secondary line: "Ann retired", "Ann and Bo retired", "3 players retired". */
export function retiredText(retired: readonly GameEvent[]): string | null {
  const names = retired.map(e => e.title.replace(/ retired$/, ''));
  if (names.length === 0) return null;
  if (names.length === 1) return `${names[0]} retired`;
  if (names.length === 2) return `${names[0]} and ${names[1]} retired`;
  return `${names.length} players retired`;
}

export type SeasonBannerView = {
  kicker: string;
  /** Large line. */
  headline: string;
  /** Normal secondary line: a normal prize first, then the title (and relegation encouragement). */
  detail: string;
  /** Muted line: a small prize first (A4), the last match (R5), retirements (A1); null when empty. */
  muted: string | null;
  /** Prize rendered on the muted line (A4) rather than on the detail line. */
  prizeMuted: boolean;
  icon: 'award' | 'trending-up' | 'trending-down' | 'flag';
  a11y: string;
};

/** Final match line (review R5): RC showed the score box; ON keeps it on the muted line. */
export const lastMatchText = (m: GameEvent | undefined): string | null => (m && m.kind === 'match' ? `Last match: ${m.title}` : null);

/**
 * View model of a season banner with the flag ON. `lastMatch` = banner.match (the season's final
 * Senior match; its amount is the matchday net for A4). `money` formats amounts (GameContext money()).
 * The prize always comes FIRST on whichever line carries it, so a line clamp can never cut it (review R1).
 */
export function seasonBannerView(
  pick: { event: GameEvent; kind: SeasonBannerKind; retired: readonly GameEvent[] },
  lastMatch: GameEvent | undefined,
  money: (n: number) => string,
): SeasonBannerView {
  const e = pick.event;
  const prize = e.amount ? `Prize ${money(e.amount)}` : null;
  const prizeMuted = !!prize && prizeIsSmall(e.amount, lastMatch?.amount);
  const kicker = pick.kind === 'champions' ? 'CHAMPIONS' : pick.kind === 'promoted' ? 'PROMOTED' : pick.kind === 'relegated' ? 'SEASON OVER' : 'SEASON COMPLETE';
  const headline = pick.kind === 'champions' ? 'Division 1 champions!' : e.text;
  const detail = [!prizeMuted ? prize : null, e.title, pick.kind === 'relegated' ? 'regroup and bounce back' : null].filter(Boolean).join(' · ');
  const retiredLine = retiredText(pick.retired);
  const matchLine = lastMatchText(lastMatch);
  const mutedParts = [prizeMuted ? prize : null, matchLine, retiredLine].filter(Boolean);
  const muted = mutedParts.length ? mutedParts.join(' · ') : null;
  const heading = pick.kind === 'champions' ? 'Champions' : pick.kind === 'promoted' ? 'Promoted' : pick.kind === 'relegated' ? 'Season over' : 'Season complete';
  const a11y = `${heading}. ${headline}. ${e.title}${prize ? `, prize ${money(e.amount!)}` : ''}.${matchLine ? ` ${matchLine}.` : ''}${retiredLine ? ` ${retiredLine}.` : ''}`;
  const icon = pick.kind === 'champions' ? 'award' : pick.kind === 'promoted' ? 'trending-up' : pick.kind === 'relegated' ? 'trending-down' : 'flag';
  return { kicker, headline, detail, muted, prizeMuted, icon, a11y };
}

/**
 * Entrance motion of the season banner with the flag ON. calm = the user's Reduce Motion setting
 * (honoured for this banner even while a11y.reduceMotion is OFF): a fade of at most 120 ms, no
 * spring, no bounce, no scale pop.
 */
export function seasonBannerMotion(calm: boolean, fadeMs: number): { entering: 'fade' | 'springUp'; pop: 'none' | 'spring'; fadeMs: number } {
  return calm ? { entering: 'fade', pop: 'none', fadeMs } : { entering: 'springUp', pop: 'spring', fadeMs };
}
