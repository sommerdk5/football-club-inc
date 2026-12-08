// `clk` rev 1: club calendar / counter section (A-SAV-06, owner decision §15 nr. 7).
//
// WP02 provides the frame `{ rev: 1 }` (created by the RC 1.2.0 -> TF1 step and by newClub).
// WP05 fills it the first time a build with `calendar.clubCalendar` or `fix.matchCounters` on
// advances the game (fillClk = the one-time backfill) and keeps it up to date on every played
// matchday (clkAfterStep). A bare `{ rev: 1 }` frame stays valid forever (A-SAV rule: a value a
// build has written must stay valid); the content fields are optional, but when present they must
// be well-formed. Pure: no engine import, inputs are never mutated. Bounded (A-SAV-32, < 1 KB):
// at most CLK_MAX_CHECKPOINTS checkpoints, three integers and one watermark.
//
// Fields (all written together by fillClk):
//   cp  A-FIX-05 checkpoints [md, seniorSeason, seniorRound, active] - one whenever the youth
//       matchday clock stops following the senior clock as predicted (a change of the senior
//       league's active status, or play in a build that does not keep `clk`). For active = 1 the
//       senior match (season, round 0-based) was played right before youth matchday md, and each
//       later youth matchday follows the next senior match. For active = 0 youth matchdays run on
//       their own timer and (season, round) is the NEXT senior match (round 0 of season 1 = the
//       senior league has not started: pre-season). Before the first checkpoint the clocks are
//       extrapolated backwards in step (the backfill: exact unless the senior league was paused
//       before this build first saw the save).
//   ym  A-FIX-11 permanent count of youth league matches PLAYED by club teams (walkovers are
//       results, not played matches, A-FIX-12). Never decreases, also when pruneDissolved drops
//       old teams. Backfill = sum over today's teams (teams pruned earlier cannot be recovered).
//   yb  sum of played matches over today's teams at the watermark: when a build that does not
//       keep `clk` (RC 1.2.0, or these flags off) played on, ym grows by the difference (exact
//       unless teams were pruned in between; never negative).
//   hs  A-FIX-13 the old "Club history" value (youth seasons, ls.arc.seasons) at the backfill:
//       a badge tier reached under the old rule is kept; nothing is paid for badges.
//   hm  (review R3) the old "Matchday regular" value (RC count: youth results incl. walkovers +
//       history.length x matchesPerSeason + round) at the backfill: a tier reached before
//       walkovers stopped counting is kept. Optional: added by the next catch-up when missing.
//   wm  A-SAV-07 watermark of the last update (./watermark.ts).
import { compareWatermark, currentWatermark, validWatermark, type Watermark } from './watermark';

export type ClkCheckpoint = [md: number, season: number, round: number, active: 0 | 1];
export type ClkV1 = { rev: 1; cp?: ClkCheckpoint[]; ym?: number; yb?: number; hs?: number; hm?: number; wm?: Watermark } & Record<string, unknown>;
export type ClkFilled = ClkV1 & { cp: ClkCheckpoint[]; ym: number; yb: number; hs: number; wm: Watermark };

export const CLK_MAX_CHECKPOINTS = 32;

const plainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
const int = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v);
const nat = (v: unknown): v is number => int(v) && v >= 0;

const validCheckpoint = (c: unknown) => Array.isArray(c) && c.length === 4 && int(c[0]) && c[0] >= -1
  && int(c[1]) && c[1] >= 1 && nat(c[2]) && (c[3] === 0 || c[3] === 1);

function validClk(value: unknown): value is ClkV1 {
  if (!plainObject(value) || value.rev !== 1) return false;
  if (value.cp !== undefined && !(Array.isArray(value.cp) && value.cp.length <= CLK_MAX_CHECKPOINTS && value.cp.every(validCheckpoint))) return false;
  for (const k of ['ym', 'yb', 'hs', 'hm'] as const) if (value[k] !== undefined && !nat(value[k])) return false;
  if (value.wm !== undefined && !validWatermark(value.wm)) return false;
  return true;
}

export const CLK_SECTION = Object.freeze({
  name: 'clk',
  rev: 1,
  create: (): ClkV1 => ({ rev: 1 }),
  valid: (value: unknown): boolean => validClk(value),
});

/** True when every WP05 field is present (a bare WP02 frame is not filled yet). */
export const clkFilled = (value: unknown): value is ClkFilled =>
  validClk(value) && value.cp !== undefined && value.ym !== undefined && value.yb !== undefined && value.hs !== undefined && value.wm !== undefined;

// ---------------------------------------------------------------------------
// Raw save reading (any shape; a frozen newer `ls` is never read)
// ---------------------------------------------------------------------------
/** Same value as league/types LS_REV (kept literal so the save framework never imports the league). */
export const CLK_LS_REV = 1;
type RawTeam = { tot?: unknown; fo?: unknown };
type RawLs = { rev?: unknown; cal?: { md?: unknown }; teams?: unknown; arc?: { seasons?: unknown } };

export function usableLs(save: unknown): RawLs | null {
  const ls = plainObject(save) ? save.ls : undefined;
  return plainObject(ls) && ls.rev === CLK_LS_REV ? ls as RawLs : null;
}

const num = (a: unknown, i: number) => (Array.isArray(a) && nat(a[i]) ? a[i] : 0);
/** League matches a club team PLAYED: results minus walkovers (received or conceded). */
export const teamPlayed = (t: RawTeam) => Math.max(0, num(t.tot, 0) + num(t.tot, 1) + num(t.tot, 2) - num(t.fo, 0) - num(t.fo, 1));

export function youthPlayedTotal(ls: RawLs | null): number {
  if (!ls || !Array.isArray(ls.teams)) return 0;
  let n = 0;
  for (const t of ls.teams) if (plainObject(t)) n += teamPlayed(t);
  return n;
}

/** Played matches added between two league states (exact: only teams that exist afterwards can
 *  have played, and a dropped team's count is simply no longer compared). */
export function youthPlayedDelta(prev: RawLs | null, next: RawLs | null): number {
  if (!next || !Array.isArray(next.teams)) return 0;
  const before = new Map<number, number>();
  if (prev && Array.isArray(prev.teams)) for (const t of prev.teams) if (plainObject(t) && int(t.id)) before.set(t.id, teamPlayed(t));
  let n = 0;
  for (const t of next.teams) if (plainObject(t) && int(t.id)) n += Math.max(0, teamPlayed(t) - (before.get(t.id) ?? 0));
  return n;
}

/** The RC 1.2.0 "matches" figure (trophy cabinet): youth results incl. walkovers over today's
 *  teams + history.length x matchesPerSeason + round. Used only to keep badge tiers (R3). */
export function rcMatchesTotal(save: unknown): number {
  const ls = usableLs(save);
  let youth = 0;
  if (ls && Array.isArray(ls.teams)) for (const t of ls.teams) if (plainObject(t)) youth += num(t.tot, 0) + num(t.tot, 1) + num(t.tot, 2);
  const L = plainObject(save) && plainObject(save.league) ? save.league : {};
  const history = Array.isArray(L.history) ? L.history.length : 0;
  return youth + history * matchesPerSeasonOf(save) + (nat(L.round) ? L.round : 0);
}

export function matchesPerSeasonOf(save: unknown): number {
  const c = plainObject(save) && plainObject(save.config) ? save.config.matchesPerSeason : undefined;
  return nat(c) && c > 0 ? c : 12;
}

/** 0-based index of a senior match: (season - 1) * matchesPerSeason + round. */
export const seniorIndex = (season: number, round: number, mps: number) => (Math.max(1, season) - 1) * mps + Math.max(0, round);
const checkpointOf = (md: number, idx: number, mps: number, active: 0 | 1): ClkCheckpoint => [md, Math.floor(idx / mps) + 1, idx % mps, active];

/** Senior match index and mode the checkpoints give for youth matchday m (null: no checkpoint). */
export function predictAt(cp: readonly ClkCheckpoint[], m: number, mps: number): { idx: number; active: 0 | 1 } | null {
  if (cp.length === 0) return null;
  let at: ClkCheckpoint | null = null;
  for (const c of cp) if (c[0] <= m) at = c; else break;
  if (!at) {
    const first = cp[0];
    return { idx: seniorIndex(first[1], first[2], mps) - (first[0] - m), active: 1 };
  }
  const idx = seniorIndex(at[1], at[2], mps);
  return at[3] === 1 ? { idx: idx + (m - at[0]), active: 1 } : { idx, active: 0 };
}

/** The one-time backfill: one checkpoint at the current position, extrapolated backwards. */
export function fillClk(save: unknown, frame?: ClkV1): ClkFilled {
  const ls = usableLs(save), wm = currentWatermark(save), mps = matchesPerSeasonOf(save);
  const idx = seniorIndex(wm.season, wm.round, mps);
  const md = ls && int(ls.cal?.md) ? ls.cal!.md as number : -1;
  const total = youthPlayedTotal(ls);
  const seasons = ls && plainObject(ls.arc) && nat(ls.arc.seasons) ? ls.arc.seasons : 0;
  return {
    ...(frame ?? {}), rev: 1,
    cp: md >= 0 ? [checkpointOf(md, idx, mps, idx > 0 ? 1 : 0)] : [],
    ym: total, yb: total, hs: seasons, hm: rcMatchesTotal(save), wm,
  };
}

/**
 * Catch-up when the save was played on by a build that did not keep `clk` (or the flags were
 * off): the youth counter grows by what today's teams played since (never shrinks). Same object
 * when nothing changed. A bare frame is filled.
 */
export function clkCatchUp(frame: ClkV1, save: unknown): ClkFilled {
  if (!clkFilled(frame)) return fillClk(save, frame);
  const clk: ClkFilled = frame.hm === undefined ? { ...frame, hm: rcMatchesTotal(save) } : frame;
  const now = currentWatermark(save);
  const cmp = compareWatermark(clk.wm, now);
  if (cmp === 'same') return clk;
  const total = youthPlayedTotal(usableLs(save));
  const ym = cmp === 'ahead' ? clk.ym + Math.max(0, total - clk.yb) : clk.ym;
  return { ...clk, ym, yb: total, wm: now };
}

/**
 * After one engine step that played a senior and/or youth matchday. `prevLs` is the league state
 * before the step, `seniorActive` whether youth matchdays of this step followed senior matches.
 */
export function clkAfterStep(clk: ClkFilled, prevLs: unknown, save: unknown, seniorActive: boolean): ClkFilled {
  const prev = plainObject(prevLs) && prevLs.rev === CLK_LS_REV ? prevLs as RawLs : null;
  const next = usableLs(save);
  const now = currentWatermark(save), mps = matchesPerSeasonOf(save);
  let cp = clk.cp;
  const prevMd = prev && int(prev.cal?.md) ? prev.cal!.md as number : null;
  if (prevMd !== null && now.md > prevMd) {
    const cur = seniorIndex(now.season, now.round, mps);
    const idx = seniorActive ? Math.max(0, cur - 1) : cur;
    const mode: 0 | 1 = seniorActive ? 1 : 0;
    const pred = predictAt(cp, prevMd, mps);
    if (!pred || pred.idx !== idx || pred.active !== mode) {
      cp = [...cp, checkpointOf(prevMd, idx, mps, mode)];
      if (cp.length > CLK_MAX_CHECKPOINTS) cp = cp.slice(cp.length - CLK_MAX_CHECKPOINTS);
    }
  }
  const delta = prev && next && next !== prev ? youthPlayedDelta(prev, next) : 0;
  return { ...clk, cp, ym: clk.ym + delta, yb: youthPlayedTotal(next), wm: now };
}
