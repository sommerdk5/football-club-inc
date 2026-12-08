// F4 (round 3, flag league.simplified): plain wording for League, Squad and team screens. Pure, no
// React Native: game/league-squad-r3.check.ts tests the texts and label widths headlessly. The league
// data (game/league/views.ts) is unchanged; these helpers only re-word what is shown.
import { ordinal } from '@/game/engine';
import type { ClubMoments, ResultRow, WalkoverRisk } from '@/game/league/views';

/** "Ladder Playoff" in plain words: one match for a place in the league. */
export const PLAYOFF_TITLE = 'League spot playoff';

/** Re-words league texts from views.ts for display ("Ladder Playoff" → "League spot playoff",
 *  "ladder place" → "league spot", "W/O" → "walkover"). Facts, names and numbers stay as they are. */
export function plainLeague(text: string): string {
  return text
    .replace(/Ladder Playoff/g, PLAYOFF_TITLE)
    .replace(/ladder Playoff/g, PLAYOFF_TITLE.toLowerCase())
    .replace(/the ladder place/g, 'the league spot')
    .replace(/a ladder place/g, 'a league spot')
    .replace(/ladder place/g, 'league spot')
    .replace(/\bW\/O\b/g, 'walkover');
}

export type HeroLines = { headline: string | null; goal: string | null; highlight: string | null; risk: string | null };

/**
 * League hero with the flag ON: a short status headline (never a record sentence), the next goal,
 * then the latest club first or record as one highlight line and the first walkover risk. Same
 * facts as the RC hero (leader, position, firsts/records, walkover risk), one short line each.
 */
export function heroLines(i: { results: readonly ResultRow[]; moments: ClubMoments; risks: readonly WalkoverRisk[]; goal: string | null }): HeroLines {
  const leader = i.results.find((r) => !r.friendly && r.pos === 1 && r.news !== 'final');
  const first = i.results[0];
  const headline = leader ? `${leader.name} ${leader.senior ? 'lead' : 'top'} Division ${leader.div}`
    : !first ? null
    : first.friendly ? `${first.name} plays friendlies until next season starts`
    : first.pos ? `${first.name} ${first.news === 'final' ? 'finished' : 'sit'} ${ordinal(first.pos)} in Division ${first.div}` : first.name;
  const highlight = i.moments.firsts[0] ? `Club first: ${i.moments.firsts[0]}`
    : i.moments.records[0] ? i.moments.records[0].replace(/^.*? record: /, 'New record: ') : null;
  const r = i.risks[0];
  const n = r ? r.need - r.have : 0;
  const risk = r ? `${r.name} needs ${n} more ${n === 1 ? 'player' : 'players'} to avoid a walkover` : null;
  return { headline, goal: i.goal ? plainLeague(i.goal) : null, highlight, risk };
}

/** One-line explanations behind the info tap. */
export const INFO = Object.freeze({
  matchday: (minutes: number) => `All your teams play on the same matchday, every ${minutes} active minutes. Matches never play while you are away.`,
  youthCash: 'Youth matches earn no cash: they bring titles, history and promotions.',
  playoff: 'At season end the best extra team (Development League group winner) plays your lowest league team once, on neutral ground. The winner has the league spot next season.',
  playoffWait: (seasons: number) => `A team that loses its league spot waits ${seasons} seasons before it can try again.`,
  dev: 'Teams beyond A, B and C play matched opponents in the Development League: no promotion, but results and history count.',
  walkover: 'Walkover: a team without enough players loses 0–3. No fine, the result just counts.',
});

/** Playoff block labels: on their own line above the text (no fixed-width column, so they never
 *  break inside a word, e.g. the RC "COOLDOW / N"). */
export const PLAYOFF_LABELS = Object.freeze({ fixture: 'IF THE SEASON ENDED NOW', last: 'LAST RESULT', wait: 'WAITING' });

/** Cooldown text from views ("Can challenge again in 2 seasons") with the team name. */
export const waitText = (name: string, text: string) => `${name} can play the playoff again in ${text.replace(/^Can challenge again in /, '')}`;

/** Trophy of a B or C team (RC: "(reserve)"). */
export const RESERVE_TAG = '(B/C team)';
export const RESERVE_A11Y = 'won by a B or C team';

/**
 * Fixed-width or narrow labels shown with the flag ON: text, Inter weight (estimate uses Bold),
 * size in pt, letter spacing and the room they get at a given window width. Checked headlessly:
 * every word fits its room at 320 and 390 pt and font scale 1–1.3, so no label breaks mid-word.
 * Segmented-control labels are covered by squadView/segFit.ts (fill or scroll, never clipped).
 */
export type LabelSpec = { where: string; texts: readonly string[]; size: number; letterSpacing: number; room: (width: number) => number; maxLines: number };

/** Screen (14) + card (14 + 1 border) padding on each side. */
export const cardInner = (width: number) => width - 2 * 14 - 2 * 15;

export const LABEL_SPECS: readonly LabelSpec[] = Object.freeze([
  { where: 'playoff labels (stacked)', texts: [...Object.values(PLAYOFF_LABELS), 'LAST RESULT · YOUTH SEASON 120', 'LAST RESULT · SEASON 999'], size: 12, letterSpacing: 1, room: cardInner, maxLines: 2 },
  { where: 'season column (team history/honours)', texts: ['S9', 'S99', 'S120', 'Y120', 'S999'], size: 14, letterSpacing: 0, room: () => SEASON_COL, maxLines: 1 },
  { where: 'hero kicker', texts: ['MATCHDAY 999 · SEASON 999', 'MATCHDAY 9999'], size: 12, letterSpacing: 1.6, room: (w) => cardInner(w) - 84 - 14, maxLines: 2 },
  { where: 'result row status', texts: ['Lost by walkover', 'Won by walkover'], size: 12, letterSpacing: 0, room: (w) => cardInner(w) - 4 - 10 - 28 - 10 - 38 - 10 - 12 - 36 - 10, maxLines: 2 },
  { where: 'next match right label', texts: ['Walkover risk'], size: 13, letterSpacing: 0, room: () => 96, maxLines: 2 },
]);

/** Width of the season column on the team page with the flag ON (RC 34 pt clips "S120"); text capped at 1.3×. */
export const SEASON_COL = 54;
