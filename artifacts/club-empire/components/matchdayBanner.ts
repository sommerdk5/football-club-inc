// F2 (round 3, flag ui.matchdayBanner): matchday result banner. Pure, no React Native: the
// selection runs in GameContext, the strip view in components/MatchdayStrip.tsx.
//
// selectBanner() is GameContext's banner selection moved here unchanged (flag OFF and ON alike), so
// it can be tested headlessly (game/matchday-banner.check.ts compares it with a verbatim copy of
// the previous inline code). Everything else in this file is used only with the flag ON:
//  - the result strip is compact, short-lived and never takes taps (pointerEvents none);
//  - the season banner wins: a result never replaces a season banner that is still showing;
//  - no queue: one banner per update (the newest), and a result older than MAX_AGE is never shown
//    (e.g. after the app was in the background); offline settlement plays no matches at all;
//  - Reduce Motion: fade only.
// Display only. Events, their order, rewards, saves, the banner state timer (which
// InterstitialPacer reads) and ad pacing are unchanged: the strip hides itself earlier on screen.

import type { GameEvent } from '../game/engine';
import type { Game } from '../game/engine';
import { matchdayMoments, matchdayResults, matchdaySummary, type MatchdaySummary } from '../game/league/views';
import { pickSeasonEvent, seasonHaptic } from './seasonBanner';

export type BannerKind = 'match' | 'promoted' | 'relegated' | 'season' | 'champions' | 'matchday';
/** Same shape as GameContext's Banner (kept structural so this file stays free of React). */
export type BannerData = { key: number; event: GameEvent; match?: GameEvent; kind: BannerKind; summary?: MatchdaySummary; retired?: GameEvent[]; at?: number };

export type BannerSpec = {
  banner: BannerData;
  haptic: 'success' | 'warning' | 'light';
  /** How long the banner state stays set (RC timers: season 7 s, matchday 6 s, single match 4.8 s). */
  durationMs: number;
  /** A season banner (champions/promoted/relegated/season), which outranks results. */
  season: boolean;
};

/**
 * Banner for one update of the game (GameContext's matchday effect). `fresh` = events newer than the
 * last seen id (oldest first), `md` = the youth-league matchday counter, `newMatchday` = it moved.
 * Identical to the code it replaces in GameContext (flag OFF and ON).
 */
export function selectBanner(game: Game, fresh: readonly GameEvent[], md: number, newMatchday: boolean, seasonV2: boolean): BannerSpec | null {
  const rev = [...fresh].reverse();
  const pick = pickSeasonEvent(fresh, seasonV2);
  const season = pick?.event;
  const match = rev.find((e) => e.kind === 'match');
  // A finished Senior season keeps its own banner variants; otherwise a matchday with more
  // than the Senior match alone becomes the combined matchday banner.
  const summary = newMatchday && !season ? matchdaySummary(matchdayResults(game), md, matchdayMoments(game)) : null;
  const combined = summary && (summary.results > 1 || !match) ? summary : null;
  const main = season ?? match;
  if (!combined && !main) return null;
  const kind: BannerKind = combined ? 'matchday' : !pick ? 'match' : pick.kind;
  const event: GameEvent = combined ? (match ?? { id: -md, kind: 'match', title: combined.headline, text: combined.consequence ?? '' }) : main!;
  const banner: BannerData = { key: combined ? 1e9 + md : main!.id, event, match: season ? match : undefined, kind, summary: combined ?? undefined, ...(seasonV2 && pick?.retired.length ? { retired: pick.retired } : {}) };
  const won = combined ? combined.w > combined.l : match?.title.startsWith('Win');
  const seasonFeel = pick && !combined ? seasonHaptic(pick.kind) : null;
  const haptic = seasonFeel === 'success' || ((kind === 'match' || kind === 'matchday') && won) ? 'success' : seasonFeel === 'warning' ? 'warning' : 'light';
  return { banner, haptic, durationMs: season ? 7000 : combined ? 6000 : 4800, season: !!season };
}

/** A result banner (one Senior match or a whole shared matchday), as opposed to a season banner. */
export const isResultBanner = (kind: BannerKind): boolean => kind === 'match' || kind === 'matchday';

/** Season banner showing time (the RC season timer): a result never replaces it within this. */
export const SEASON_BANNER_MS = 7000;
/** How long the result strip stays on screen (shorter than the banner state's 4.8 / 6 s timer). */
export const MATCHDAY_STRIP_VISIBLE_MS = 3500;
/** A result older than this is never shown (no catch-up after the app was in the background). */
export const MATCHDAY_STRIP_MAX_AGE_MS = 8000;

/**
 * Flag ON only: may `next` replace the banner that is showing now? A season banner wins over a
 * result for as long as it is shown; anything else is replaced by the newest banner (no queue).
 */
export function mayReplace(current: { kind: BannerKind; at: number } | null, next: { kind: BannerKind }, now: number): boolean {
  if (!current) return true;
  const seasonShowing = !isResultBanner(current.kind) && now - current.at < SEASON_BANNER_MS;
  return !(seasonShowing && isResultBanner(next.kind));
}

/**
 * One banner update in GameContext. `show`: set the banner (and haptic). The state timer ALWAYS
 * restarts at now + durationMs, as in RC 1.2.0, also when a result is dropped behind a showing
 * season banner (flag ON), so InterstitialPacer sees exactly the RC banner timing (final review m1).
 */
export function bannerUpdate(
  current: { kind: BannerKind; at: number } | null, spec: Pick<BannerSpec, 'banner' | 'durationMs'>, now: number, strip: boolean,
): { show: boolean; timerMs: number; current: { kind: BannerKind; at: number } | null } {
  const show = !strip || mayReplace(current, spec.banner, now);
  return { show, timerMs: spec.durationMs, current: show ? { kind: spec.banner.kind, at: now } : current };
}

/** Flag ON only: should the strip be on screen at `now`? Never for a stale or unstamped result. */
export function stripVisible(at: number | undefined, now: number): boolean {
  if (at === undefined || !Number.isFinite(at)) return false;
  const age = now - at;
  return age >= 0 && age < Math.min(MATCHDAY_STRIP_VISIBLE_MS, MATCHDAY_STRIP_MAX_AGE_MS);
}

export type StripTone = 'win' | 'draw' | 'loss';
export type MatchdayStripView = {
  tone: StripTone;
  /** "2–1" for one result, null for several. */
  score: string | null;
  /** "WIN" / "DRAW" / "LOSS", or "2W 1D 0L" for several results. */
  label: string;
  /** One short line: opponent ("vs Rovers") or the matchday headline. */
  line: string;
  /** Senior matchday net (the engine's figure), signed; null when no Senior match played. */
  income: string | null;
  incomeUp: boolean;
  kicker: string;
  a11y: string;
};

const RES_LABEL = { W: 'WIN', D: 'DRAW', L: 'LOSS' } as const;
const RES_TONE = { W: 'win', D: 'draw', L: 'loss' } as const;
const signed = (n: number, money: (n: number) => string) => `${n >= 0 ? '+' : ''}${money(n)}`;

/** View model of the strip for a result banner; null for season banners (they keep their own view). */
export function matchdayStripView(b: BannerData, money: (n: number) => string): MatchdayStripView | null {
  if (!isResultBanner(b.kind)) return null;
  const s = b.summary;
  if (b.kind === 'matchday' && s) {
    const tone: StripTone = s.single ? RES_TONE[s.single.res] : s.w > s.l ? 'win' : s.l > s.w ? 'loss' : 'draw';
    const score = s.single ? `${s.single.gf}–${s.single.ga}` : null;
    const label = s.single ? RES_LABEL[s.single.res] : `${s.w}W ${s.d}D ${s.l}L`;
    const income = s.seniorAmount !== null ? signed(s.seniorAmount, money) : null;
    // The summary's own VoiceOver text already carries the W/D/L counts and the Senior amount.
    return { tone, score, label, line: s.headline, income, incomeUp: (s.seniorAmount ?? 0) >= 0, kicker: `MATCHDAY ${s.md}`, a11y: s.a11y };
  }
  // One Senior match: the engine's event "Win 2–1 vs Rovers", amount = matchday net.
  const e = b.event;
  const m = /^(Win|Draw|Loss) (\d+)–(\d+) (.*)$/.exec(e.title);
  const res = m ? (m[1] === 'Win' ? 'W' : m[1] === 'Draw' ? 'D' : 'L') : 'D';
  const score = m ? `${m[2]}–${m[3]}` : null;
  const income = e.amount !== undefined && Number.isFinite(e.amount) ? signed(e.amount, money) : null;
  const line = m ? m[4] : e.title;
  const a11y = `Full time. ${e.title}${income ? `. Matchday income ${income}` : ''}.`;
  return { tone: RES_TONE[res], score, label: RES_LABEL[res], line, income, incomeUp: (e.amount ?? 0) >= 0, kicker: 'FULL TIME', a11y };
}

/** Entrance/exit of the strip: Reduce Motion = a short fade only; otherwise a short slide-fade. */
export function matchdayStripMotion(reduce: boolean, fadeMs: number): { kind: 'fade' | 'slide'; ms: number } {
  return reduce ? { kind: 'fade', ms: fadeMs } : { kind: 'slide', ms: 220 };
}
