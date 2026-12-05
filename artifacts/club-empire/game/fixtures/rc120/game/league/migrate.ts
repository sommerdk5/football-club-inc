// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/league/migrate.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
// Loading `ls`: versioned migration, validation, field-level repair, quarantine (T1, T3).
// The order and the guarantees are documented in
// CLAUDE_REVIEW/league-system/09-migrationssikkerhed.md. In short, on every load:
//
//   1. absent            -> create (pre-league save: additive, nothing else changes)
//   2. ls.rev > LS_REV   -> FROZEN: written by a newer build. Kept byte-identical, never
//                           validated, repaired, migrated down or played (refuse to downgrade)
//   3. ls.rev < LS_REV   -> forward migrations rev by rev (LS_MIGRATIONS)
//   4. validate          -> no errors: keep
//   5. errors            -> field-level repair on a copy, validate again
//   6. still invalid     -> QUARANTINE the defective value (g.lsq + a storage key written by
//                           the loader), then re-initialise; milestones are salvaged
//   7. sync              -> team slots, Senior mirror, calendar deadline
//
// Only g.ls and g.lsq are ever written. Club, cash, players, purchases (shopReceiptIds,
// cash-shop history), claimed rewards, offices and g.league are never touched, and the save
// is never rejected because of league data.

import type { Game } from '../engine';
import { RECORD_KEYS } from './archive';
import { CURRENT_POOL_VERSION, NAME_BLOCKS, poolSize } from './clubs';
import { LEAGUE_CONFIG, YOUTH_DEPTS, divisionCap, rounds, type LeagueConfig } from './config';
import { createLeague, leagueSeed, syncSenior, syncTeams } from './core';
import { LS_REV, PLAYOFF_HOW, type ClubTeam, type DivState, type LeagueQuarantine, type LeagueState } from './types';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const nat = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
const fin = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const natTuple = (v: unknown, len: number) => Array.isArray(v) && v.length === len && v.every(nat);
const MAX_MILESTONES = 500;

// ---------------------------------------------------------------------------
// Forward migrations (T1). One entry per revision step; each must be pure, deterministic
// and idempotent for its input revision. Revision 1 is the first published revision, so
// the list is empty. Example for a future rev 2:
//   { from: 1, to: 2, up: ls => ({ ...ls, newField: [] }) }
// ---------------------------------------------------------------------------
export type LsMigration = { from: number; to: number; up: (ls: Obj, g: Game) => Obj };
export const LS_MIGRATIONS: readonly LsMigration[] = [];

export function migrateRevision(raw: Obj, g: Game, target = LS_REV, migrations: readonly LsMigration[] = LS_MIGRATIONS): Obj {
  let ls = raw;
  for (let guard = 0; (ls.rev as number) < target; guard++) {
    const step = migrations.find(m => m.from === ls.rev);
    if (!step || step.to !== (ls.rev as number) + 1 || guard > 1000) throw new Error(`no league migration from rev ${String(ls.rev)}`);
    ls = { ...step.up(JSON.parse(JSON.stringify(ls)) as Obj, g), rev: step.to };
  }
  return ls;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
function teamProblem(t: unknown, cfg: LeagueConfig): string | null {
  if (!isObj(t)) return 'not an object';
  if (!nat(t.id) || t.id < 1) return 'id';
  if (!nat(t.d) || t.d > 4) return 'department';
  if (!nat(t.s)) return 'slot';
  if (!nat(t.c) || typeof t.cm !== 'number' || !Number.isSafeInteger(t.cm) || t.cm < -1) return 'created';
  if (t.x !== undefined && !nat(t.x)) return 'dissolved';
  if (t.t !== undefined && (t.t !== 1 || t.d >= YOUTH_DEPTS)) return 'tier';
  if (t.t === 1 ? t.div !== 0 : !nat(t.div) || t.div < 1 || (t.d < YOUTH_DEPTS && t.div > cfg.divisions[t.d])) return 'division';
  if (t.dw !== undefined && !nat(t.dw)) return 'group wins';
  if (t.cd !== undefined && (!nat(t.cd) || t.d >= YOUTH_DEPTS)) return 'playoff cooldown';
  if (!nat(t.best) || t.best < 1) return 'best';
  if (typeof t.form !== 'string' || t.form.length > cfg.form || !/^[WDLFX]*$/.test(t.form)) return 'form';
  if (!natTuple(t.tot, 5) || !natTuple(t.fo, 2) || !natTuple(t.stk, 4) || !natTuple(t.ttl, 3) || !natTuple(t.fr, 4)) return 'counters';
  if (!Array.isArray(t.hist) || t.hist.length > cfg.histSeasons || !t.hist.every(s => natTuple(s, 9))) return 'history';
  if (t.hist.filter(s => s[1] === 0).length > cfg.devHistSeasons) return 'development history';
  if (!Array.isArray(t.top) || t.top.length > cfg.topSeasons || !t.top.every(s => natTuple(s, 9))) return 'top seasons';
  return null;
}

function divProblem(D: unknown, ls: Obj, teams: Map<number, ClubTeam>, cfg: LeagueConfig): string | null {
  if (!isObj(D)) return 'not an object';
  if (!nat(D.d) || D.d >= YOUTH_DEPTS) return 'department';
  if (!nat(D.div) || D.div > cfg.divisions[D.d]) return 'division';
  if (D.div === 0 ? !nat(D.ref) || D.ref < 1 : D.ref !== undefined) return 'reference strength';
  if (!nat(D.grp)) return 'group';
  const n = cfg.teamsPerGroup;
  if (!Array.isArray(D.m) || D.m.length !== n || !D.m.every(x => typeof x === 'number' && Number.isSafeInteger(x) && x !== 0)) return 'members';
  if (new Set(D.m).size !== n) return 'duplicate member';
  const club = D.m.filter((x: number) => x > 0);
  if (club.length !== 1) return 'club teams per group';
  const t = teams.get(club[0]);
  if (!t || t.x !== undefined || t.d !== D.d || t.div !== D.div) return 'club team';
  const total = poolSize(nat(ls.pv) ? ls.pv : 0);
  if (D.m.some((x: number) => x < 0 && -x - 1 >= total)) return 'pool club';
  if (!Array.isArray(D.r) || D.r.length !== n * 5 || !D.r.every(nat)) return 'rows';
  return null;
}

function recordsProblem(r: unknown): boolean {
  return !isObj(r) || !RECORD_KEYS.every(k => recordOk(r[k])) || (r.scorer !== undefined && !recordOk(r.scorer));
}
const recordOk = (x: unknown) => Array.isArray(x) && (x.length === 0 || (x.length === 5 && x.every(fin)));
const recentOk = (x: unknown) => Array.isArray(x) && x.length === 6 && nat(x[0]) && nat(x[1]) && nat(x[2]) && nat(x[3]) && Number.isSafeInteger(x[4]) && nat(x[5]);
const trophyOk = (x: unknown) => natTuple(x, 7);
const devSummaryOk = (x: unknown) => (natTuple(x, 6) || natTuple(x, 8)) && (x as number[])[1] < YOUTH_DEPTS;
const playoffOk = (x: unknown) => natTuple(x, 8) && (x as number[])[1] < YOUTH_DEPTS && (x as number[])[6] <= PLAYOFF_HOW.noShow;
const str = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const MAX_CAREERS = 20_000;
const careerOk = (c: unknown, cfg: LeagueConfig) => isObj(c) && nat(c.id) && c.id >= 1 && str(c.n, 80) && str(c.na, 8) && nat(c.k) && c.k <= 4
  && (c.o === undefined || c.o === 1) && nat(c.pk) && Array.isArray(c.st) && c.st.length >= 1 && c.st.length <= cfg.maxStints
  && c.st.every(x => natTuple(x, 5) && (x as number[])[0] <= 4) && natTuple(c.cs, 3);
const alumnusOk = (a: unknown) => Array.isArray(a) && a.length === 13 && str(a[1], 80) && str(a[2], 8) && a.every((x, i) => i === 1 || i === 2 || nat(x));
const topScorerOk = (a: unknown) => Array.isArray(a) && a.length === 7 && str(a[6], 80) && a.slice(0, 6).every(nat) && (a[1] as number) <= 4;
const seasonEventOk = (a: unknown) => natTuple(a, 6);
function careersProblem(ls: Obj, cfg: LeagueConfig): string | null {
  if (ls.car !== undefined) {
    if (!Array.isArray(ls.car) || ls.car.length > MAX_CAREERS || !ls.car.every(c => careerOk(c, cfg))) return 'careers';
    if (new Set(ls.car.map(c => (c as { id: number }).id)).size !== ls.car.length) return 'duplicate careers';
  }
  if (ls.alu !== undefined && (!Array.isArray(ls.alu) || ls.alu.length > cfg.alumniKeep || !ls.alu.every(alumnusOk))) return 'alumni';
  if (ls.alg !== undefined && !natTuple(ls.alg, 3)) return 'alumni counters';
  if (ls.tsc !== undefined && (!Array.isArray(ls.tsc) || ls.tsc.length > cfg.topScorerSeasons || !ls.tsc.every(topScorerOk))) return 'top scorers';
  if (ls.sev !== undefined && (!Array.isArray(ls.sev) || ls.sev.length > cfg.seasonEvents || !ls.sev.every(seasonEventOk))) return 'season events';
  if (ls.po !== undefined && (!Array.isArray(ls.po) || ls.po.length > cfg.playoffs || !ls.po.every(playoffOk))) return 'playoffs';
  if (ls.dr !== undefined && (!Array.isArray(ls.dr) || ls.dr.length > cfg.devResults || !ls.dr.every(recentOk))) return 'development results';
  return null;
}
const bestOk = (x: unknown) => (Array.isArray(x) && x.length === 0) || natTuple(x, 4);
const msOk = (k: string, v: unknown) => k.length > 0 && k.length <= 64 && nat(v);

/** Problems of a current-revision `ls`; [] = valid. Never throws. */
export function validateLeague(raw: unknown, g: Game, cfg: LeagueConfig = LEAGUE_CONFIG): string[] {
  const e: string[] = [];
  if (!isObj(raw)) return ['ls: not an object'];
  const ls = raw;
  if (!nat(ls.rev) || ls.rev < 1) return ['rev'];
  if (ls.rev !== LS_REV) return [`rev ${ls.rev} is not ${LS_REV}`];
  if (!nat(ls.seed) || ls.seed > 0xffffffff) e.push('seed');
  if (!nat(ls.pv) || ls.pv < 1 || ls.pv > NAME_BLOCKS.length) e.push('pool version');
  const cal = ls.cal;
  if (!isObj(cal) || !nat(cal.season) || cal.season < 1 || !nat(cal.round) || cal.round >= rounds(cfg) || !nat(cal.md) || !fin(cal.next) || cal.next < 0) e.push('calendar');
  if (!nat(ls.nextTeamId) || ls.nextTeamId < 1) e.push('nextTeamId');
  if (!Array.isArray(ls.teams)) return [...e, 'teams'];
  const teams = new Map<number, ClubTeam>();
  for (const t of ls.teams) {
    const p = teamProblem(t, cfg);
    if (p) { e.push(`team ${isObj(t) ? String(t.id) : '?'}: ${p}`); continue; }
    const team = t as ClubTeam;
    if (teams.has(team.id)) e.push(`team ${team.id}: duplicate id`);
    if (nat(ls.nextTeamId) && team.id >= ls.nextTeamId) e.push(`team ${team.id}: id >= nextTeamId`);
    teams.set(team.id, team);
  }
  const slots = new Set<string>();
  for (const t of teams.values()) {
    if (t.x !== undefined) continue;
    const k = `${t.d}/${t.s}`;
    if (slots.has(k)) e.push(`duplicate active team ${k}`);
    slots.add(k);
  }
  if (!Array.isArray(ls.divs)) e.push('divs');
  else {
    const seenTeam = new Set<number>(), seenGroup = new Set<string>(), perDiv = new Map<string, number>();
    for (const D of ls.divs) {
      const p = divProblem(D, ls, teams, cfg);
      if (p) { e.push(`group ${isObj(D) ? `${String(D.d)}/${String(D.div)}/${String(D.grp)}` : '?'}: ${p}`); continue; }
      const G = D as DivState, id = G.m.find(x => x > 0)!;
      if (seenTeam.has(id)) e.push(`team ${id} in two groups`);
      seenTeam.add(id);
      const gk = `${G.d}/${G.div}/${G.grp}`;
      if (seenGroup.has(gk)) e.push(`duplicate group ${gk}`);
      seenGroup.add(gk);
      const dk = `${G.d}/${G.div}`;
      perDiv.set(dk, (perDiv.get(dk) ?? 0) + 1);
      if (perDiv.get(dk)! > divisionCap(cfg, G.d, G.div)) e.push(`too many own teams in division ${dk}`);
    }
  }
  if (!Array.isArray(ls.recent) || ls.recent.length > cfg.recentResults || !ls.recent.every(recentOk)) e.push('recent');
  const cp = careersProblem(ls, cfg);
  if (cp) e.push(cp);
  if (ls.dsm !== undefined && (!Array.isArray(ls.dsm) || ls.dsm.length > cfg.devSummaries || !ls.dsm.every(devSummaryOk))) e.push('development summaries');
  if (!Array.isArray(ls.rec) || ls.rec.length !== YOUTH_DEPTS || ls.rec.some(recordsProblem)) e.push('records');
  const arc = ls.arc;
  if (!isObj(arc) || !Array.isArray(arc.tro) || !arc.tro.every(trophyOk) || !Array.isArray(arc.best) || arc.best.length !== 5 || !arc.best.every(bestOk) || !nat(arc.seasons)) e.push('archive');
  if (!isObj(ls.ms) || Object.keys(ls.ms).length > MAX_MILESTONES || !Object.entries(ls.ms).every(([k, v]) => msOk(k, v))) e.push('milestones');
  if (!nat(ls.sen)) e.push('senior mirror');
  void g;
  return e;
}

// ---------------------------------------------------------------------------
// Field-level repair: fix or drop only the broken parts. Returns null when the structure
// itself is beyond repair (then the caller quarantines and re-initialises).
// ---------------------------------------------------------------------------
export function repairLeague(raw: unknown, g: Game, period: number, cfg: LeagueConfig = LEAGUE_CONFIG): LeagueState | null {
  // An unknown revision has unknown meaning: never guess, quarantine instead.
  if (!isObj(raw) || raw.rev !== LS_REV || !Array.isArray(raw.teams)) return null;
  const src = JSON.parse(JSON.stringify(raw)) as Obj;
  const fixTuple = (v: unknown, len: number) => (Array.isArray(v) && v.length === len ? v.map(x => (nat(x) ? x : 0)) : new Array(len).fill(0));
  const teams: ClubTeam[] = [];
  const ids = new Set<number>();
  for (const t of src.teams as unknown[]) {
    if (!isObj(t) || !nat(t.id) || t.id < 1 || ids.has(t.id) || !nat(t.d) || t.d > 4 || !nat(t.s)) continue;
    ids.add(t.id);
    const bottom = t.d < YOUTH_DEPTS ? cfg.divisions[t.d] : Number.MAX_SAFE_INTEGER;
    const dev = t.t === 1 && t.d < YOUTH_DEPTS;
    const div = dev ? 0 : nat(t.div) && t.div >= 1 ? Math.min(t.div, bottom) : t.d < YOUTH_DEPTS ? bottom : g.league.division;
    const seasons = (v: unknown, cap: number) => (Array.isArray(v) ? v.filter(s => natTuple(s, 9)).slice(-cap) : []) as ClubTeam['hist'];
    const hist = seasons(t.hist, cfg.histSeasons);
    for (let n = hist.filter(h => h[1] === 0).length; n > cfg.devHistSeasons; n--) hist.splice(hist.findIndex(h => h[1] === 0), 1);
    const team: ClubTeam = {
      id: t.id, d: t.d, s: t.s,
      c: nat(t.c) ? t.c : 1,
      cm: typeof t.cm === 'number' && Number.isSafeInteger(t.cm) && t.cm >= -1 ? t.cm : -1,
      div, best: nat(t.best) && t.best >= 1 ? (dev ? t.best : Math.min(t.best, div)) : dev ? bottom : div,
      form: typeof t.form === 'string' ? t.form.replace(/[^WDLFX]/g, '').slice(-cfg.form) : '',
      tot: fixTuple(t.tot, 5) as ClubTeam['tot'], fo: fixTuple(t.fo, 2) as ClubTeam['fo'],
      stk: fixTuple(t.stk, 4) as ClubTeam['stk'], ttl: fixTuple(t.ttl, 3) as ClubTeam['ttl'], fr: fixTuple(t.fr, 4) as ClubTeam['fr'],
      hist, top: seasons(t.top, cfg.topSeasons).filter(h => h[1] >= 1),
    };
    if (dev) team.t = 1;
    if (nat(t.dw) && t.dw > 0) team.dw = t.dw;
    if (nat(t.cd) && t.d < YOUTH_DEPTS) team.cd = t.cd;
    if (t.x !== undefined) team.x = nat(t.x) ? t.x : 1;
    teams.push(team);
  }
  const calIn = isObj(src.cal) ? src.cal : {};
  const ls: LeagueState = {
    rev: LS_REV,
    seed: nat(src.seed) && src.seed <= 0xffffffff ? src.seed : leagueSeed(g),
    pv: nat(src.pv) && src.pv >= 1 ? Math.min(src.pv, CURRENT_POOL_VERSION) : 1,
    cal: {
      season: nat(calIn.season) && calIn.season >= 1 ? calIn.season : Math.max(1, ...teams.flatMap(t => t.hist.map(h => h[0] + 1))),
      round: nat(calIn.round) && calIn.round < rounds(cfg) ? calIn.round : 0,
      md: nat(calIn.md) ? calIn.md : 0,
      next: fin(calIn.next) && calIn.next >= 0 ? calIn.next : g.activeSeconds + period,
    },
    nextTeamId: Math.max(nat(src.nextTeamId) ? src.nextTeamId : 1, ...teams.map(t => t.id + 1), 1),
    teams, divs: [], recent: [], rec: [], arc: { tro: [], best: [[], [], [], [], []], seasons: 0 }, ms: {}, sen: 0,
  };
  // Duplicate active slots: keep the lowest id, dissolve the rest (history kept).
  const seen = new Set<string>();
  for (const t of [...teams].sort((a, b) => a.id - b.id)) {
    if (t.x !== undefined) continue;
    const k = `${t.d}/${t.s}`;
    if (seen.has(k)) t.x = ls.cal.season; else seen.add(k);
  }
  const byId = new Map(teams.map(t => [t.id, t]));
  const inGroup = new Set<number>(), groupKeys = new Set<string>(), perDiv = new Map<string, number>();
  for (const D of Array.isArray(src.divs) ? src.divs : []) {
    if (divProblem(D, ls as unknown as Obj, byId, cfg)) continue;
    const G = D as DivState, id = G.m.find(x => x > 0)!;
    const gk = `${G.d}/${G.div}/${G.grp}`, dk = `${G.d}/${G.div}`;
    const full = (perDiv.get(dk) ?? 0) >= divisionCap(cfg, G.d, G.div);
    if (inGroup.has(id) || groupKeys.has(gk) || full) continue;
    inGroup.add(id); groupKeys.add(gk); perDiv.set(dk, (perDiv.get(dk) ?? 0) + 1);
    ls.divs.push(G);
  }
  if (ls.cal.round !== (isObj(src.cal) ? src.cal.round : -1)) for (const D of ls.divs) D.r.fill(0);
  ls.recent = (Array.isArray(src.recent) ? src.recent.filter(recentOk) : []).slice(-cfg.recentResults) as LeagueState['recent'];
  if (Array.isArray(src.dsm)) ls.dsm = src.dsm.filter(devSummaryOk).slice(-cfg.devSummaries) as LeagueState['dsm'];
  if (Array.isArray(src.car)) {
    const seenCar = new Set<number>();
    ls.car = (src.car.filter(c => careerOk(c, cfg)) as LeagueState['car'])!.filter(c => !seenCar.has(c.id) && !!seenCar.add(c.id)).slice(0, MAX_CAREERS);
  }
  if (Array.isArray(src.alu)) ls.alu = src.alu.filter(alumnusOk).slice(-cfg.alumniKeep) as LeagueState['alu'];
  if (src.alg !== undefined) ls.alg = (natTuple(src.alg, 3) ? src.alg : [0, 0, 0]) as LeagueState['alg'];
  if (Array.isArray(src.tsc)) ls.tsc = src.tsc.filter(topScorerOk).slice(-cfg.topScorerSeasons) as LeagueState['tsc'];
  if (Array.isArray(src.sev)) ls.sev = src.sev.filter(seasonEventOk).slice(-cfg.seasonEvents) as LeagueState['sev'];
  if (Array.isArray(src.po)) ls.po = src.po.filter(playoffOk).slice(-cfg.playoffs) as LeagueState['po'];
  if (Array.isArray(src.dr)) ls.dr = src.dr.filter(recentOk).slice(-cfg.devResults) as LeagueState['dr'];
  const recIn = Array.isArray(src.rec) ? src.rec : [];
  ls.rec = Array.from({ length: YOUTH_DEPTS }, (_, d) => {
    const r = isObj(recIn[d]) ? recIn[d] as Obj : {};
    const out = Object.fromEntries(RECORD_KEYS.map(k => [k, recordOk(r[k]) ? r[k] : []])) as LeagueState['rec'][number];
    if (r.scorer !== undefined) out.scorer = recordOk(r.scorer) ? r.scorer as LeagueState['rec'][number]['scorer'] : [];
    return out;
  });
  const arc = isObj(src.arc) ? src.arc : {};
  ls.arc = {
    tro: (Array.isArray(arc.tro) ? arc.tro.filter(trophyOk) : []) as LeagueState['arc']['tro'],
    best: Array.from({ length: 5 }, (_, d) => (Array.isArray(arc.best) && natTuple(arc.best[d], 4) ? arc.best[d] : [])) as LeagueState['arc']['best'],
    seasons: nat(arc.seasons) ? arc.seasons : 0,
  };
  ls.ms = salvageMilestones(src.ms);
  // Senior mirror cursor: never re-mirror a season already in the senior team's history.
  const senior = teams.filter(t => t.d === 4).flatMap(t => t.hist.map(h => h[0]));
  ls.sen = nat(src.sen) ? src.sen : Math.max(0, ...senior);
  return ls;
}

export function salvageMilestones(v: unknown): Record<string, number> {
  if (!isObj(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([k, x]) => msOk(k, x)).slice(0, MAX_MILESTONES)) as Record<string, number>;
}

// ---------------------------------------------------------------------------
// Load pipeline
// ---------------------------------------------------------------------------
export type LeagueLoadStatus = 'created' | 'ok' | 'migrated' | 'repaired' | 'quarantined' | 'frozen';

/** A quarantined copy in the shape quarantine() / restoreQuarantinedLeague() write it:
 *  { at: finite number, errors: string[], ls: the preserved value (any JSON, also null) }.
 *  Anything else in g.lsq is junk (hand edits, damage) and is never kept or copied. */
export const quarantineOk = (q: unknown): q is LeagueQuarantine =>
  isObj(q) && fin(q.at) && Array.isArray(q.errors) && q.errors.every(e => typeof e === 'string') && 'ls' in q && q.ls !== undefined;

/** The valid quarantined copies of a raw lsq value, newest `quarantineKeep` (QA L6: junk never
 *  displaces a valid copy, and the list stays within its cap). Older valid copies that are
 *  trimmed here still get their own storage key: preserveLeagueCopies reads them from the RAW
 *  save text before the trimmed save is ever written. */
export function keptQuarantine(lsq: unknown, cfg: LeagueConfig = LEAGUE_CONFIG): LeagueQuarantine[] {
  return (Array.isArray(lsq) ? (lsq as unknown[]).filter(quarantineOk) : []).slice(-Math.max(1, cfg.quarantineKeep));
}

function quarantine(g: Game, raw: unknown, errors: string[], cfg: LeagueConfig) {
  const entry: LeagueQuarantine = { at: Number.isFinite(g.lastSeen) ? g.lastSeen : 0, errors: errors.slice(0, 20), ls: raw };
  g.lsq = keptQuarantine([...(Array.isArray(g.lsq) ? g.lsq : []), entry], cfg);
}

/** Keeps the league calendar deadline sane after a load: an older build may have played on
 *  (activeSeconds moved, no youth matchdays), or the value may be far in the future. */
function syncCalendar(g: Game, ls: LeagueState, period: number) {
  const now = g.activeSeconds;
  if (ls.cal.next < now - period || ls.cal.next > now + 10 * period) ls.cal.next = now + period;
}

/** Runs the load pipeline IN PLACE on a freshly parsed game (parseSave owns it).
 *  Writes only g.ls / g.lsq. */
export function migrateLeagueOnLoad(g: Game, period: number, cfg: LeagueConfig = LEAGUE_CONFIG): LeagueLoadStatus {
  // Quarantine list: valid copies only, newest quarantineKeep (junk such as null, {} or
  // {at: "x"} is dropped; see keptQuarantine for why no valid copy is lost).
  if (g.lsq !== undefined) g.lsq = keptQuarantine(g.lsq, cfg);
  if (g.ls === undefined) { g.ls = createLeague(g, period, cfg, true); return 'created'; }
  const raw: unknown = g.ls;
  let status: LeagueLoadStatus = 'ok';
  if (isObj(raw) && nat(raw.rev) && raw.rev > LS_REV) return 'frozen';
  let candidate: unknown = raw;
  if (isObj(raw) && nat(raw.rev) && raw.rev >= 1 && raw.rev < LS_REV) {
    try { candidate = migrateRevision(raw, g); status = 'migrated'; } catch { candidate = undefined; }
  }
  const errors = candidate === undefined ? ['forward migration failed'] : validateLeague(candidate, g, cfg);
  let ls: LeagueState | null = errors.length ? null : candidate as LeagueState;
  if (!ls && candidate !== undefined) {
    const repaired = repairLeague(candidate, g, period, cfg);
    if (repaired && validateLeague(repaired, g, cfg).length === 0) { ls = repaired; status = 'repaired'; }
  }
  if (!ls) {
    quarantine(g, raw, errors, cfg);
    ls = createLeague(g, period, cfg, true);
    ls.ms = { ...salvageMilestones(isObj(raw) ? raw.ms : undefined), ...ls.ms };
    g.ls = ls;
    return 'quarantined';
  }
  g.ls = ls;
  syncTeams(g, ls, cfg);
  syncSenior(g, ls, cfg);
  syncCalendar(g, ls, period);
  return status;
}

/** Pure variant for tools and checks: returns a new game, the input is not mutated. */
export function migrateLeague(input: Game, period: number, cfg: LeagueConfig = LEAGUE_CONFIG): Game {
  const g = JSON.parse(JSON.stringify(input)) as Game;
  migrateLeagueOnLoad(g, period, cfg);
  return g;
}

/**
 * Restores a quarantined `ls` (support / a later build that can read it). Pure. The copy
 * goes through the same pipeline; if it is still irreparable nothing changes. On success
 * the replaced `ls` is quarantined in its place, so a restore can itself be undone.
 */
export function restoreQuarantinedLeague(input: Game, period: number, index?: number, cfg: LeagueConfig = LEAGUE_CONFIG):
  { ok: true; game: Game; status: LeagueLoadStatus } | { ok: false; game: Game; reason: string } {
  const list = Array.isArray(input.lsq) ? input.lsq.filter(quarantineOk) : [];
  const i = index ?? list.length - 1;
  const entry = list[i];
  if (!entry) return { ok: false, game: input, reason: 'No quarantined league data.' };
  const trial = JSON.parse(JSON.stringify(input)) as Game;
  trial.ls = JSON.parse(JSON.stringify(entry.ls ?? null));
  trial.lsq = list.filter((_, k) => k !== i);
  const status = migrateLeagueOnLoad(trial, period, cfg);
  if (status === 'quarantined' || status === 'created') return { ok: false, game: input, reason: 'The quarantined league data is still unreadable.' };
  if (input.ls !== undefined) {
    trial.lsq = [...(trial.lsq ?? []), { at: Number.isFinite(input.lastSeen) ? input.lastSeen : 0, errors: ['replaced by restore'], ls: JSON.parse(JSON.stringify(input.ls)) }]
      .slice(-Math.max(1, cfg.quarantineKeep));
  }
  return { ok: true, game: trial, status };
}

/** Drops quarantined copies from the save (after support has exported them). Pure. */
export function discardQuarantinedLeague(input: Game): Game {
  const { lsq: _drop, ...rest } = input;
  return rest as Game;
}

