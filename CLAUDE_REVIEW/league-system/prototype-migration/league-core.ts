/**
 * PROTOTYPE – league-system migration, sync, validation and a youth matchday.
 * Not wired into the app. Pure functions over the current engine's `Game`.
 *
 *  migrateLeague(g)  = init (only if `ls` absent) + sync. Additive, deterministic,
 *                      idempotent: migrateLeague(migrateLeague(x)) deep-equals migrateLeague(x).
 *  playYouthMatchday = one shared youth matchday for every youth division.
 *
 * Determinism: no Date.now, no Math.random, no g.rng. All randomness is a stateless
 * counter hash of (ls.seed, dept, div, group, season, round, match, k).
 */
import { identityHash } from '../../../artifacts/club-empire/game/playerIdentity';
import type { Game, Player } from '../../../artifacts/club-empire/game/engine';
import {
  CAP, DEPTS, LEAGUE_DIVISIONS, LS_REV, MIN_PLAYERS, PROMOTED, RELEGATED, YOUTH_TEAMS_PER_DIV,
  type Alumnus, type Career, type ClubTeam, type DivState, type HallOfFame, type LeagueSystem, type RecordEntry,
  type Records, type Row5, type TeamSeason, type Trophy,
} from './league-schema';

export type G = Game & { ls?: LeagueSystem };
/** Club teams per youth group: at most half the group, so a club can never fill a division with itself. */
export const MAX_CLUB_TEAMS_PER_GROUP = YOUTH_TEAMS_PER_DIV / 2;

// ---------------------------------------------------------------------------
// Stateless RNG (never touches g.rng)
// ---------------------------------------------------------------------------
function fmix(h: number) {
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
export function hashInts(...xs: number[]) {
  let h = 0x9e3779b9;
  for (const x of xs) h = fmix((h ^ (x | 0)) + 0x6d2b79f5 + (h << 6) + (h >>> 2));
  return h >>> 0;
}
/** Local mulberry32 stream seeded from a key; the state lives only in this closure. */
export function stream(key: number) {
  let a = key >>> 0;
  return () => {
    let t = (a = (a + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function poisson(r: () => number, lambda: number) {
  const limit = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= r(); } while (p > limit && k < 12);
  return k - 1;
}
const xg = (a: number, b: number) => Math.max(0.08, Math.min(6, 1.35 * Math.pow(a / Math.max(0.05, b), 0.9)));

// ---------------------------------------------------------------------------
// Regenerated fictitious opponents
// ---------------------------------------------------------------------------
const TOWNS = ['Riverside', 'Oakfield', 'Harbor', 'Kingsbridge', 'Millbrook', 'Ashford', 'Northgate', 'Westbury', 'Stonehill', 'Lakeside', 'Redcliff', 'Brightwater', 'Elmwood', 'Granite', 'Foxley', 'Highfield', 'Marston', 'Crownhill', 'Bayview', 'Thornton', 'Sunvale', 'Copperton', 'Wexley', 'Pinecrest'];
const SUFFIX = ['United', 'Rovers', 'Athletic', 'Town', 'City', 'Wanderers', 'Albion', 'FC', 'Rangers', 'Celtic'];
const COLORS = ['#D7263D', '#1B998B', '#2E86DE', '#F46036', '#6A4C93', '#E9B44C', '#3D5A80', '#8AC926', '#FF5D8F', '#0B3954', '#C1292E', '#00A6A6'];
const AGE = [' U9', ' U13', ' U16', ' U19', ''];
const LO = [1, 3, 6, 10, 15], HI = [4.2, 8.4, 14, 21, 21];
export function ladder(d: number, div: number) {
  const n = LEAGUE_DIVISIONS[d];
  return LO[d] + (HI[d] - LO[d]) * (n - div) / Math.max(1, n - 1);
}
/** Opponent `idx` of (dept, div, group, season). Same inputs -> same opponent, on every device, forever. */
export function opponent(seed: number, d: number, div: number, grp: number, season: number, idx: number) {
  const r = stream(hashInts(seed, 1, d, div, grp, season, idx));
  const name = `${TOWNS[Math.floor(r() * TOWNS.length)]} ${SUFFIX[Math.floor(r() * SUFFIX.length)]}${AGE[d]}`;
  return { name, color: COLORS[Math.floor(r() * COLORS.length)], strength: ladder(d, div) * (0.75 + 0.5 * r()) };
}
export const teamLetter = (s: number): string => s < 26 ? String.fromCharCode(65 + s) : teamLetter(Math.floor(s / 26) - 1) + teamLetter(s % 26);

// ---------------------------------------------------------------------------
// Init + sync (= migration)
// ---------------------------------------------------------------------------
const zero5 = (): Row5 => [0, 0, 0, 0, 0];
const emptyRecords = (since: number): Records => ({ bigWin: null, bigLoss: null, winStreak: null, unbeaten: null, seasonPts: null, seasonGoals: null, topScorerSeason: null, since });
const activeTeam = (ls: LeagueSystem, d: number, s: number) => ls.teams.find(t => t.d === d && t.s === s && t.x === undefined);

function initLeague(g: G): LeagueSystem {
  return {
    rev: LS_REV,
    seed: identityHash(`league:${g.identitySeed}`),
    cal: { season: g.league.season, round: 0, md: 0 },
    nextTeamId: 1, teams: [], divs: [], recent: [],
    rec: Array.from({ length: DEPTS }, () => emptyRecords(g.league.season)),
    cab: [], car: [], alu: [], aluAgg: [0, 0, 0], hof: [], book: [], sen: [0, 0, 0],
  };
}

function newTeam(ls: LeagueSystem, d: number, s: number, div: number, cm: number, pend: boolean): ClubTeam {
  const t: ClubTeam = { id: ls.nextTeamId++, d, s, c: ls.cal.season, cm, div, best: div, row: zero5(), form: '', tot: zero5(), fo: [0, 0], stk: [0, 0, 0, 0], ttl: [0, 0, 0], hist: [], top: [] };
  if (pend) t.pend = 1;
  ls.teams.push(t);
  return t;
}

/** Build this season's youth divisions from the active, non-pending youth teams. */
function buildDivs(g: G, ls: LeagueSystem) {
  const byKey = new Map<string, ClubTeam[]>();
  for (const t of ls.teams) if (t.d < 4 && t.x === undefined && !t.pend) {
    const k = `${t.d}:${t.div}`;
    (byKey.get(k) ?? byKey.set(k, []).get(k)!).push(t);
  }
  ls.divs = [];
  for (const k of [...byKey.keys()].sort()) {
    const list = byKey.get(k)!.sort((a, b) => a.id - b.id);
    for (let grp = 0; grp * MAX_CLUB_TEAMS_PER_GROUP < list.length; grp++) {
      const club = list.slice(grp * MAX_CLUB_TEAMS_PER_GROUP, (grp + 1) * MAX_CLUB_TEAMS_PER_GROUP).map(t => t.id);
      const m = [...club];
      for (let i = 0; m.length < YOUTH_TEAMS_PER_DIV; i++) m.push(-(i + 1));
      const d = list[0].d, div = list[0].div;
      const r = stream(hashInts(ls.seed, 2, d, div, grp, ls.cal.season));
      for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
      ls.divs.push({ d, div, grp, m, r: new Array(m.length * 5).fill(0) });
    }
  }
  void g;
}

const ord = (a: [number, number], b: [number, number]) => a[0] - b[0] || a[1] - b[1];

function pushRing<T>(arr: T[], x: T, cap: number) { arr.push(x); if (arr.length > cap) arr.splice(0, arr.length - cap); }

function better(cur: RecordEntry | null, value: number) { return !cur || value > cur[0]; }

/** Apply one result to a club team. Forfeits/walkovers count in table totals but never in records or streaks. */
export function applyResult(ls: LeagueSystem, t: ClubTeam, gf: number, ga: number, opp: number, flags: number, season: number, round: number) {
  const forfeit = flags & 1, walkover = flags & 2;
  const res = forfeit ? 'F' : walkover ? 'X' : gf > ga ? 'W' : gf === ga ? 'D' : 'L';
  t.form = (t.form + res).slice(-CAP.form);
  const add = (row: Row5) => { if (gf > ga) row[0]++; else if (gf === ga) row[1]++; else row[2]++; row[3] += gf; row[4] += ga; };
  if (t.d < 4) add(t.row);
  add(t.tot);
  if (forfeit) { t.fo[0]++; t.stk[0] = 0; t.stk[1] = 0; }
  else if (walkover) t.fo[1]++;
  else {
    t.stk[0] = gf > ga ? t.stk[0] + 1 : 0;
    t.stk[1] = gf >= ga ? t.stk[1] + 1 : 0;
    t.stk[2] = Math.max(t.stk[2], t.stk[0]); t.stk[3] = Math.max(t.stk[3], t.stk[1]);
    const R = ls.rec[t.d];
    if (gf > ga && better(R.bigWin, gf - ga)) R.bigWin = [gf - ga, t.id, season, round, gf * 100 + ga];
    if (ga > gf && better(R.bigLoss, ga - gf)) R.bigLoss = [ga - gf, t.id, season, round, gf * 100 + ga];
    if (better(R.winStreak, t.stk[0]) && t.stk[0] > 0) R.winStreak = [t.stk[0], t.id, season, round, 0];
    if (better(R.unbeaten, t.stk[1]) && t.stk[1] > 0) R.unbeaten = [t.stk[1], t.id, season, round, 0];
  }
  pushRing(ls.recent, [ls.cal.md, t.id, gf, ga, opp, flags], CAP.recentResults);
}

function addTrophy(ls: LeagueSystem, teamId: number, kind: number, div: number, season: number) {
  const x = ls.cab.find(c => c[0] === teamId && c[1] === kind && c[2] === div);
  if (x) { x[3]++; x[5] = season; } else ls.cab.push([teamId, kind, div, 1, season, season] as Trophy);
}
function pushSeason(t: ClubTeam, s: TeamSeason) {
  pushRing(t.hist, s, CAP.teamSeasonsPerTeam);
  t.top.push(s);
  t.top.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
  t.top.length = Math.min(t.top.length, CAP.bestSeasonsPerTeam);
}

const pathMask = (c: Career) => c.st.reduce((m, s) => m | (1 << s[0]), 0);
const sum = (c: Career, f: (s: [number, number, number, number, number]) => boolean, i: 3 | 4) => c.st.reduce((n, s) => n + (f(s) ? s[i] : 0), 0);

function retire(ls: LeagueSystem, c: Career) {
  const apps = sum(c, () => true, 3), goals = sum(c, () => true, 4);
  const sApps = sum(c, s => s[0] === 4, 3), sGoals = sum(c, s => s[0] === 4, 4);
  const a: Alumnus = [c.id, c.n, c.na, c.j, ls.cal.season, c.k, c.pk, pathMask(c), apps, goals, sApps, sGoals];
  if (sApps >= 120 || sGoals >= 60) {
    const titles = 0;
    ls.hof.push([c.id, c.n, c.na, ls.cal.season, pathMask(c), apps, goals, sApps, sGoals, c.pk, titles] as HallOfFame);
    ls.hof.sort((x, y) => (y[7] + 2 * y[8]) - (x[7] + 2 * x[8]) || x[0] - y[0]);
    ls.hof.length = Math.min(ls.hof.length, CAP.hallOfFame);
  }
  if (sApps > 0 || goals >= 10) {
    ls.alu.push(a);
    ls.alu.sort((x, y) => (y[10] + y[9]) - (x[10] + x[9]) || x[0] - y[0]);
    while (ls.alu.length > CAP.alumni) { const e = ls.alu.pop()!; ls.aluAgg[0]++; ls.aluAgg[1] += e[8]; ls.aluAgg[2] += e[9]; }
  } else { ls.aluAgg[0]++; ls.aluAgg[1] += apps; ls.aluAgg[2] += goals; }
}

function syncCareers(g: G, ls: LeagueSystem) {
  const present = new Map<number, Player>(g.players.map(p => [p.id, p]));
  const keep: Career[] = [];
  for (const c of ls.car) { if (present.has(c.id)) keep.push(c); else retire(ls, c); }
  ls.car = keep;
  const byId = new Map(keep.map(c => [c.id, c]));
  for (const p of g.players) {
    const teamId = activeTeam(ls, p.department, p.team)?.id ?? 0;
    let c = byId.get(p.id);
    if (!c) {
      c = { id: p.id, n: p.name, na: p.nationality ?? 'ZZ', j: ls.cal.season, k: p.department, pk: p.level, st: [[p.department, teamId, ls.cal.season, 0, 0]], sg: 0 };
      ls.car.push(c); byId.set(p.id, c);
      continue;
    }
    c.n = p.name; c.na = p.nationality ?? c.na; c.pk = Math.max(c.pk, p.level);
    const last = c.st[c.st.length - 1];
    // A new stint only on a department change. Positional re-sorting between A/B/C by organizeTeams
    // is not a transfer; the stint keeps the team the player first played for in that department.
    if (last[0] !== p.department) {
      c.st.push([p.department, teamId, ls.cal.season, 0, 0]);
      while (c.st.length > CAP.stintsPerPlayer) {
        // merge the oldest pair of same-department stints (keeps path order and totals)
        let i = c.st.findIndex((s, k) => k + 1 < c!.st.length && c!.st[k + 1][0] === s[0]);
        if (i < 0) i = 0;
        const [a, b] = [c.st[i], c.st[i + 1]];
        c.st.splice(i, 2, [a[0], a[1], a[2], a[3] + b[3], a[4] + b[4]]);
      }
    }
  }
  ls.car.sort((a, b) => a.id - b.id);
}

/** Mirror Senior play from g.league (canonical) into the history book. Idempotent via ls.sen. */
function syncSenior(g: G, ls: LeagueSystem, initial: boolean) {
  const t = ls.teams.find(x => x.d === 4 && x.x === undefined);
  if (!t) return;
  t.div = g.league.division; t.best = Math.min(t.best, g.league.best, g.league.division);
  const [rs, rr, hs] = ls.sen;
  const fresh = g.league.reports.filter(r => ord([r.season, r.round], [rs, rr]) > 0).sort((a, b) => ord([a.season, a.round], [b.season, b.round]));
  const seniors = g.players.filter(p => p.department === 4).sort((a, b) => b.level - a.level || a.id - b.id).slice(0, 11);
  const byId = new Map(ls.car.map(c => [c.id, c]));
  for (const r of fresh) {
    applyResult(ls, t, r.gf, r.ga, 0, 4, r.season, r.round);
    if (!initial && seniors.length) {
      const rng = stream(hashInts(ls.seed, 3, r.season, r.round));
      for (const p of seniors) { const s = byId.get(p.id)?.st.at(-1); if (s) s[3]++; }
      for (let k = 0; k < r.gf; k++) { const p = seniors[Math.floor(rng() * seniors.length)]; const c = byId.get(p.id); if (c) { c.st[c.st.length - 1][4]++; c.sg++; } }
    }
    ls.sen = [r.season, r.round, ls.sen[2]];
  }
  for (const h of g.league.history) if (h.season > hs) {
    const flags = (h.position === 1 ? 1 : 0) | (h.promoted ? 2 : 0) | (h.relegated ? 4 : 0) | 16; // 16 = W/D/L not recorded in g.league.history
    pushSeason(t, [h.season, h.division, h.position, 0, 0, 0, 0, 0, flags]);
    if (h.position === 1) { t.ttl[0]++; addTrophy(ls, t.id, 0, h.division, h.season); }
    if (h.promoted) { t.ttl[1]++; addTrophy(ls, t.id, 1, h.division, h.season); }
    if (h.relegated) t.ttl[2]++;
    ls.sen[2] = h.season;
  }
}

/** Additive, deterministic, idempotent. Returns a new object; the input is not mutated. */
export function migrateLeague(input: Game): G {
  const g = structuredClone(input) as G;
  const initial = !g.ls;
  const ls = g.ls ?? initLeague(g);
  g.ls = ls;
  // 1. Stable team identities for every team slot (departments in order, A..Z).
  for (let d = 0; d < DEPTS; d++) {
    for (let s = 0; s < g.teams[d]; s++) if (!activeTeam(ls, d, s)) {
      const div = d === 4 ? g.league.division : LEAGUE_DIVISIONS[d];
      newTeam(ls, d, s, div, initial ? -1 : ls.cal.md, !initial && d < 4);
    }
    for (const t of ls.teams) if (t.d === d && t.x === undefined && t.s >= g.teams[d]) t.x = ls.cal.season;
  }
  if (initial) buildDivs(g, ls);
  // 2. Careers (also catches players added/removed/promoted by an older build).
  syncCareers(g, ls);
  // 3. Senior mirror (reports + history since the last sync).
  syncSenior(g, ls, initial);
  return g;
}

// ---------------------------------------------------------------------------
// Youth matchday (prototype, for determinism + performance measurement)
// ---------------------------------------------------------------------------
/** Round-robin pairings (circle method), double round robin. Returns [home, away] member indices. */
export function pairings(n: number, round: number): [number, number][] {
  const half = n - 1, r = round % half, second = round >= half;
  const ring = Array.from({ length: n - 1 }, (_, i) => i + 1);
  const rot = ring.map((_, i) => ring[(i + r) % ring.length]);
  const order = [0, ...rot], out: [number, number][] = [];
  for (let i = 0; i < n / 2; i++) {
    const a = order[i], b = order[n - 1 - i];
    out.push(((r + i) % 2 === 0) !== second ? [a, b] : [b, a]);
  }
  return out;
}

export function fielded(g: Game, t: ClubTeam) {
  return g.players.filter(p => p.department === t.d && p.team === t.s).sort((a, b) => b.level - a.level || a.id - b.id).slice(0, MIN_PLAYERS[t.d]);
}

/** Plays one youth matchday for all youth divisions. Mutates g.ls only (never g.rng or anything else). */
export function playYouthMatchday(g: G) {
  const ls = g.ls!;
  const rounds = 2 * (YOUTH_TEAMS_PER_DIV - 1);
  const teams = new Map(ls.teams.map(t => [t.id, t]));
  const careers = new Map(ls.car.map(c => [c.id, c]));
  const { season, round } = ls.cal;
  for (const D of ls.divs) {
    const n = D.m.length;
    const side = (i: number) => {
      const id = D.m[i];
      if (id > 0) {
        const t = teams.get(id)!; const xi = fielded(g, t);
        const ok = xi.length >= MIN_PLAYERS[t.d];
        return { t, xi, ok, str: ok ? xi.reduce((s, p) => s + p.level, 0) / xi.length : 0 };
      }
      return { t: null, xi: [] as Player[], ok: true, str: opponent(ls.seed, D.d, D.div, D.grp, season, -id - 1).strength };
    };
    pairings(n, round).forEach(([h, a], mi) => {
      const H = side(h), A = side(a);
      const rng = stream(hashInts(ls.seed, 4, D.d, D.div, D.grp, season, round, mi));
      let hg: number, ag: number, hf = 0, af = 0;
      if (!H.ok || !A.ok) { hg = H.ok ? 3 : 0; ag = A.ok ? 3 : 0; hf = H.ok ? 2 : 1; af = A.ok ? 2 : 1; if (!H.ok && !A.ok) { hf = af = 1; } }
      else { hg = poisson(rng, xg(H.str, A.str)); ag = poisson(rng, xg(A.str, H.str)); }
      const rec = (i: number, gf: number, ga: number) => { const o = i * 5; if (gf > ga) D.r[o]++; else if (gf === ga) D.r[o + 1]++; else D.r[o + 2]++; D.r[o + 3] += gf; D.r[o + 4] += ga; };
      rec(h, hg, ag); rec(a, ag, hg);
      for (const [S, gf, ga, f, oi, home] of [[H, hg, ag, hf, a, 4], [A, ag, hg, af, h, 0]] as const) {
        if (!S.t) continue;
        applyResult(ls, S.t, gf, ga, D.m[oi], f | home, season, round + 1);
        if (S.ok && !(f & 2)) {
          for (const p of S.xi) { const c = careers.get(p.id); if (c) c.st[c.st.length - 1][3]++; }
          for (let k = 0; k < gf; k++) { const p = S.xi[Math.floor(rng() * S.xi.length)]; const c = careers.get(p.id); if (c) { c.st[c.st.length - 1][4]++; c.sg++; } }
        }
      }
    });
  }
  ls.cal.md++;
  ls.cal.round++;
  if (ls.cal.round >= rounds) endYouthSeason(g);
}

function endYouthSeason(g: G) {
  const ls = g.ls!, season = ls.cal.season;
  const teams = new Map(ls.teams.map(t => [t.id, t]));
  const line: string[] = [];
  for (const D of ls.divs) {
    const idx = D.m.map((_, i) => i);
    const pts = (i: number) => D.r[i * 5] * 3 + D.r[i * 5 + 1];
    idx.sort((a, b) => pts(b) - pts(a) || (D.r[b * 5 + 3] - D.r[b * 5 + 4]) - (D.r[a * 5 + 3] - D.r[a * 5 + 4]) || D.r[b * 5 + 3] - D.r[a * 5 + 3] || D.m[a] - D.m[b]);
    const divs = LEAGUE_DIVISIONS[D.d], n = D.m.length;
    idx.forEach((i, k) => {
      const id = D.m[i]; if (id <= 0) return;
      const t = teams.get(id)!, pos = k + 1, o = i * 5;
      const champion = pos === 1, promoted = !D.partial && pos <= PROMOTED && D.div > 1, relegated = !D.partial && pos > n - RELEGATED && D.div < divs;
      const flags = (champion ? 1 : 0) | (promoted ? 2 : 0) | (relegated ? 4 : 0) | (D.partial ? 8 : 0);
      pushSeason(t, [season, D.div, pos, D.r[o], D.r[o + 1], D.r[o + 2], D.r[o + 3], D.r[o + 4], flags]);
      const games = D.r[o] + D.r[o + 1] + D.r[o + 2];
      const p100 = games ? Math.round(pts(i) * 100 / games) : 0;
      const R = ls.rec[t.d];
      if (games && better(R.seasonPts, p100)) R.seasonPts = [p100, t.id, season, 0, pts(i)];
      if (better(R.seasonGoals, D.r[o + 3])) R.seasonGoals = [D.r[o + 3], t.id, season, 0, 0];
      if (champion && !D.partial) { t.ttl[0]++; addTrophy(ls, t.id, 0, D.div, season); }
      if (promoted) { t.ttl[1]++; addTrophy(ls, t.id, 1, D.div, season); t.div--; }
      if (relegated) { t.ttl[2]++; t.div++; }
      t.best = Math.min(t.best, t.div);
      t.row = zero5();
      // Book keeps only events (title/promotion/relegation); full lines live in each team's 20-season ring.
      if (flags & 7) line.push(`${t.id}:${D.div}:${pos}:${flags}`);
    });
  }
  for (const c of ls.car) {
    // youth top scorers; Senior goals are counted in c.sg too but reset with the youth season (prototype simplification)
    const R = ls.rec[c.st[c.st.length - 1][0]];
    if (better(R.topScorerSeason, c.sg) && c.sg > 0) R.topScorerSeason = [c.sg, c.id, season, 0, 0];
    c.sg = 0;
  }
  if (line.length) pushRing(ls.book, [season, line.join(';')], CAP.book);
  for (const t of ls.teams) delete t.pend;
  ls.cal.season++; ls.cal.round = 0;
  buildDivs(g, ls);
}

// ---------------------------------------------------------------------------
// Validation (what parseSave would add). Returns error strings; [] = valid.
// ---------------------------------------------------------------------------
export function validateLeague(g: G): string[] {
  const e: string[] = [];
  const ls = g.ls;
  if (ls === undefined) return e; // pre-league save: migration creates it
  const nat = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  const row5 = (r: unknown) => Array.isArray(r) && r.length === 5 && r.every(nat);
  if (!ls || typeof ls !== 'object' || Array.isArray(ls)) return ['ls not an object'];
  if (!nat(ls.rev) || ls.rev < 1) e.push('rev');
  if (ls.rev > LS_REV) return e; // newer revision: keep untouched, do not validate unknown shapes (see doc §5)
  if (!nat(ls.seed) || ls.seed > 0xffffffff) e.push('seed');
  if (!ls.cal || !nat(ls.cal.season) || ls.cal.season < 1 || !nat(ls.cal.round) || ls.cal.round >= 2 * (YOUTH_TEAMS_PER_DIV - 1) || !nat(ls.cal.md)) e.push('cal');
  if (!nat(ls.nextTeamId) || ls.nextTeamId < 1 || !Array.isArray(ls.teams)) return [...e, 'teams'];
  const ids = new Set<number>();
  for (const t of ls.teams) {
    if (!t || !nat(t.id) || t.id < 1 || t.id >= ls.nextTeamId || ids.has(t.id) || !nat(t.d) || t.d >= DEPTS || !nat(t.s) || !nat(t.div) || t.div < 1
      || (t.d < 4 && t.div > LEAGUE_DIVISIONS[t.d]) || !row5(t.row) || !row5(t.tot) || typeof t.form !== 'string' || t.form.length > CAP.form || !/^[WDLFX]*$/.test(t.form)
      || !Array.isArray(t.hist) || t.hist.length > CAP.teamSeasonsPerTeam || !Array.isArray(t.top) || t.top.length > CAP.bestSeasonsPerTeam
      || (t.x !== undefined && !nat(t.x))) { e.push(`team ${t?.id}`); continue; }
    ids.add(t.id);
  }
  for (let d = 0; d < DEPTS; d++) for (let s = 0; s < g.teams[d]; s++) {
    if (ls.teams.filter(t => t.d === d && t.s === s && t.x === undefined).length > 1) e.push(`duplicate active team ${d}/${s}`);
  }
  if (!Array.isArray(ls.divs)) e.push('divs');
  else for (const D of ls.divs) {
    if (!D || !Array.isArray(D.m) || D.m.length !== YOUTH_TEAMS_PER_DIV || !Array.isArray(D.r) || D.r.length !== D.m.length * 5 || !D.r.every(nat)
      || D.m.some(id => id > 0 && !ids.has(id)) || new Set(D.m).size !== D.m.length) e.push(`div ${D?.d}/${D?.div}`);
  }
  if (!Array.isArray(ls.recent) || ls.recent.length > CAP.recentResults) e.push('recent');
  if (!Array.isArray(ls.rec) || ls.rec.length !== DEPTS || ls.rec.some(r => !r || typeof r !== 'object')) e.push('records');
  if (!Array.isArray(ls.car) || new Set(ls.car.map(c => c.id)).size !== ls.car.length || ls.car.some(c => !nat(c.id) || c.id >= g.nextId || !Array.isArray(c.st) || c.st.length < 1 || c.st.length > CAP.stintsPerPlayer)) e.push('careers');
  if (!Array.isArray(ls.alu) || ls.alu.length > CAP.alumni || !Array.isArray(ls.hof) || ls.hof.length > CAP.hallOfFame || !Array.isArray(ls.book) || ls.book.length > CAP.book) e.push('history caps');
  if (!Array.isArray(ls.sen) || ls.sen.length !== 3 || !ls.sen.every(nat)) e.push('sen');
  return e;
}
