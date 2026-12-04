// Plan: mechanics dossiers (CLAUDE_REVIEW/next-gen/plan/03-mekanik-dossierer.md).
// Pure analysis. Reuses the RC 1.2.0 engine, CLAUDE_REVIEW/simulations/economy-lib.ts and
// next-gen/simulations/ng-econ-lib.ts UNCHANGED. Never modifies game code or saves.
//
// Each feature is modelled as an overlay outside the engine, exactly as in 02 (ng-econ-lib):
// it only touches g.cash, stand levels (rings) and players (transfers), and only on LEAGUE MATCHDAYS
// and at SEASON END. Offline settlement is the engine's own (offlineSettle -> reconcile), so offline
// earnings are unchanged by construction.
//
// Features (rules as specified in the dossiers):
//   cup    – Seniorpokal: 16-team knockout, ties after league rounds 3/6/9/12 (same matchday), isolated RNG,
//            lower-ranked club hosts (same division: coin flip, final: neutral, both get the gate).
//            Prize per round won 0.3 ME, home gate 0.4 ME, title +0.6 ME.
//   intl   – Kontinentalcup: last season's Division 1 top 3 (+ cup winner if in Division 1).
//            Group of 4 (6 matches, league rounds 2/4/../12, 3 at home), top 2 -> QF/SF/F at season end.
//            Gate 0.4 ME per home group match, 0.2 ME per group win, 0.5 ME for advancing, KO wins 0.5/0.75/1.0 ME.
//            Coefficient (5-season rolling) ranked against 31 fictive clubs; one-time ladder rewards.
//   rings  – Stadionringe = E2 from ng-econ-lib (12 rings, +15 % capacity incl. services, 2e4*mm*1.9^k,
//            upkeep 0.005 % of scaled price per league matchday, AI build fund 30 % of matchday net).
//   market – Transfervindue at season end: buy max 1 (fee 3x training value + 1 ME, 2 stars, FFP 30 %
//            of last season's EARNED income, Club Cash ring-fenced), sell max 2 (0.8x training value x age factor).
//            Signed players cannot be trained. Variant 'open' = no FFP/stars, Club Cash allowed, 4/season, +10 levels.
//   E1     – Lønbudget = ng-econ-lib wageBudget { k 50, growth 1.08, capShare 0.4, enforce } + guards.
import {
  activeAdvance, offlineSettle, policyStep, buyPack, emptyFlows, mulberry,
  clubStrength, count, capacities, moneyMult, stadiumCapacity, leagueEligibility, createGame, matchSeconds,
  type Game, type PolicyCtx,
} from '../../simulations/economy-lib';
import { divisionStrength, upgradeCost } from '../../../artifacts/club-empire/game/engine';
import { overlayPre, overlayPost, newOverlay, ME, wageBill, type Design, type OverlayState } from './ng-econ-lib';

// ---------------------------------------------------------------------------
// Feature configs
// ---------------------------------------------------------------------------
export type CupCfg = { prizePerRound: number; homeGate: number; titleBonus: number };
export type IntlCfg = { gate: number; win: number; advance: number; ko: [number, number, number]; groupLift: [number, number]; koLift: [number, number, number]; ladder: Record<number, number>; qualifyTop: number };
export type MarketCfg = { buys: number; sells: number; premium: number; feeME: number; levelOver: number; stars: number | null; ffpShare: number | null; paidCashAllowed: boolean; sellShare: number; noTraining: boolean };
export type Mech = { name: string; ng: Design; cup?: CupCfg; intl?: IntlCfg; market?: MarketCfg };

const E1 = { k: 50, growth: 1.08, capShare: 0.4, enforce: true };
const RINGS = { rings: { base: 2e4, growth: 1.9, max: 12, capacityGain: 0.15 }, upkeep: { perMatch: 0.00005, scaled: true }, jarShare: 0.3 };
export const CUP: CupCfg = { prizePerRound: 0.3, homeGate: 0.4, titleBonus: 0.6 };
export const INTL: IntlCfg = { gate: 0.4, win: 0.2, advance: 0.5, ko: [0.5, 0.75, 1.0], groupLift: [0.8, 1.1], koLift: [1.0, 1.1, 1.2], ladder: { 16: 1, 8: 2, 4: 3, 1: 5 }, qualifyTop: 3 };
export const MARKET: MarketCfg = { buys: 1, sells: 2, premium: 3, feeME: 1, levelOver: 0, stars: 2, ffpShare: 0.3, paidCashAllowed: false, sellShare: 0.8, noTraining: true };
export const MARKET_OPEN: MarketCfg = { buys: 4, sells: 2, premium: 1.5, feeME: 0.5, levelOver: 10, stars: null, ffpShare: null, paidCashAllowed: true, sellShare: 0.8, noTraining: false };

const g0 = { guards: true } as Design;
export const MECHS: Record<string, Mech> = {
  base: { name: 'Baseline RC 1.2.0', ng: { name: 'base' } },
  E1: { name: 'Kun E1 lønbudget', ng: { ...g0, name: 'E1', wageBudget: E1 } },
  cup: { name: 'Pokal alene', ng: { ...g0, name: 'cup' }, cup: CUP },
  cupE1: { name: 'Pokal + E1', ng: { ...g0, name: 'cupE1', wageBudget: E1 }, cup: CUP },
  intl: { name: 'International alene', ng: { ...g0, name: 'intl' }, intl: INTL },
  intlE1: { name: 'International + E1', ng: { ...g0, name: 'intlE1', wageBudget: E1 }, intl: INTL },
  rings: { name: 'Ringe alene', ng: { ...g0, name: 'rings', ...RINGS } },
  ringsE1: { name: 'Ringe + E1', ng: { ...g0, name: 'ringsE1', ...RINGS, wageBudget: E1 } },
  tr: { name: 'Transfer alene (FFP, stjerner, ringfence)', ng: { ...g0, name: 'tr' }, market: MARKET },
  trE1: { name: 'Transfer + E1', ng: { ...g0, name: 'trE1', wageBudget: E1 }, market: MARKET },
  trOpen: { name: 'Transfer ÅBENT (misbrugsvariant: ingen FFP/stjerner, Club Cash tilladt)', ng: { ...g0, name: 'trOpen' }, market: MARKET_OPEN },
  // Whole package (all four + E1), for the comparison table.
  allE1: { name: 'Alle fire + E1', ng: { ...g0, name: 'allE1', ...RINGS, wageBudget: E1 }, cup: CUP, intl: INTL, market: MARKET },
};
// Optional override for calibration: PM_OVERRIDE='{"cup":{"prizePerRound":0.2,...}}' merged into the mech.
function resolve(name: string): Mech {
  const m = MECHS[name]; if (!m) throw new Error(`unknown mech ${name}`);
  return process.env.PM_OVERRIDE ? { ...m, ...JSON.parse(process.env.PM_OVERRIDE) } : m;
}

// ---------------------------------------------------------------------------
// Feature state (outside the save)
// ---------------------------------------------------------------------------
type FState = {
  cupRound: number; cupAlive: boolean; cupTrophies: number; cupRoundsWon: number; cupGiantKills: number;
  intlIn: boolean; intlNextIn: boolean; intlSeasons: number; grp: { pts: number[]; gd: number[]; opp: number[] }; intlW: number; intlD: number; intlL: number;
  intlAdv: number; intlKoWins: number; intlTitles: number; coeffSeasons: number[]; coeffRank: number; bestRank: number; ladderClaimed: number[];
  stars: number; fund: number; signed: Map<number, number>; signedSeason: Map<number, number>; buys: number; sells: number; buysPaid: number; sellIncome: number; buySpend: number;
  income: Record<string, number>;
};
const newF = (): FState => ({
  cupRound: 0, cupAlive: true, cupTrophies: 0, cupRoundsWon: 0, cupGiantKills: 0,
  intlIn: false, intlNextIn: false, intlSeasons: 0, grp: { pts: [0, 0, 0, 0], gd: [0, 0, 0, 0], opp: [] }, intlW: 0, intlD: 0, intlL: 0,
  intlAdv: 0, intlKoWins: 0, intlTitles: 0, coeffSeasons: [], coeffRank: 32, bestRank: 32, ladderClaimed: [],
  stars: 0, fund: 0, signed: new Map(), signedSeason: new Map(), buys: 0, sells: 0, buysPaid: 0, sellIncome: 0, buySpend: 0, income: {},
});
const add = (r: Record<string, number>, k: string, v: number) => { r[k] = (r[k] ?? 0) + v; };
function credit(g: Game, st: OverlayState, f: FState, key: string, amount: number) {
  g.cash += amount; add(st.income, key, amount); add(f.income, key, amount);
  // FFP base = EARNED income; player sales never enlarge next season's transfer budget (no laundering).
  if (key !== 'transferSales') st.seasonEarned += amount;
}
const expectedGoals = (a: number, b: number) => Math.max(0.08, Math.min(6, 1.35 * Math.pow(a / Math.max(0.05, b), 0.9)));
function poisson(rng: () => number, lambda: number) { const limit = Math.exp(-lambda); let k = 0, p = 1; do { k++; p *= rng(); } while (p > limit && k < 12); return k - 1; }
function play(rng: () => number, a: number, b: number) { const x = poisson(rng, expectedGoals(a, b)), y = poisson(rng, expectedGoals(b, a)); return [x, y]; }
/** Fictive continental field: 31 clubs with fixed 5-season coefficients 90 * 0.93^i. */
const FIELD = Array.from({ length: 31 }, (_, i) => 90 * Math.pow(0.93, i));
export const cumTraining = (g: Game, level: number) => {
  let n = 0; const p = { id: -1, name: '', department: 4, team: 0, level: 15 } as Game['players'][number];
  for (let l = 15; l < level; l++) { p.level = l; n += upgradeCost(g, p); }
  return n;
};
const seniors = (g: Game) => g.players.filter(p => p.department === 4);
const top11avg = (g: Game) => { const l = seniors(g).map(p => p.level).sort((a, b) => b - a).slice(0, 11); return l.length ? l.reduce((n, x) => n + x, 0) / l.length : 0; };

/** Matchday + season hooks for cup / intl / market. Runs right after the ng overlay (same bracket). */
function featurePost(prev: Game, g: Game, m: Mech, st: OverlayState, f: FState, rng: () => number, paidUnspent: () => number): Game {
  const lastPrevId = prev.league.reports.length ? prev.league.reports[prev.league.reports.length - 1].id : -1;
  if (m.market && g.cash < 0 && f.fund > 0) { const x = Math.min(f.fund, -g.cash); f.fund -= x; g.cash += x; }
  for (const rep of g.league.reports.filter(r => r.id > lastPrevId)) {
    const me = ME(g), own = clubStrength(g);
    // Transfer fund: the club AI (like a saving player) sets aside 20 % of positive matchday net, up to 1.5x the next fee.
    if (m.market && rep.net > 0 && g.cash > rep.net && seniors(g).length >= 11) {
      const target = 1.5 * (m.market.premium * cumTraining(g, Math.round(top11avg(g) + m.market.levelOver)) + m.market.feeME * me);
      const x = Math.min(rep.net * 0.2, Math.max(0, target - f.fund)); g.cash -= x; f.fund += x;
    }
    // --- Cup: R16 / QF / SF / F after league rounds 3 / 6 / 9 / 12.
    if (m.cup && rep.round % 3 === 0 && f.cupAlive && f.cupRound === rep.round / 3 - 1) {
      const offs = [[1, 3], [0, 2], [-1, 1], [-2, 0]][f.cupRound];
      const div = Math.max(1, Math.min(g.config.divisions, g.league.division + offs[0] + Math.floor(rng() * (offs[1] - offs[0] + 1))));
      const oppBase = Math.max(divisionStrength(g, div), own * g.config.opponentMatch * Math.pow(g.config.divisionSteepness, g.league.division - div));
      const opp = oppBase * (0.85 + rng() * 0.3);
      const final = f.cupRound === 3;
      // Lower-ranked club hosts (higher division number); same division: coin flip; final: neutral, both get the gate.
      const home = final || div < g.league.division || (div === g.league.division && rng() < 0.5);
      if (home) credit(g, st, f, 'cupGate', m.cup.homeGate * me);
      const [x, y] = play(rng, own, opp);
      const win = x > y || (x === y && rng() < 0.5 + Math.max(-0.1, Math.min(0.1, (own - opp) / Math.max(own, opp) * 0.5)));
      if (win) {
        credit(g, st, f, 'cupPrize', m.cup.prizePerRound * me); f.cupRoundsWon++;
        if (div < g.league.division) f.cupGiantKills++;
        f.cupRound++;
        if (f.cupRound >= 4) { credit(g, st, f, 'cupPrize', m.cup.titleBonus * me); f.cupTrophies++; f.cupAlive = false; f.stars += 3; if (g.league.division === 1) f.intlNextIn = true; }
      } else f.cupAlive = false;
    }
    // --- International group: league rounds 2,4,...,12; home on rounds 4/8/12.
    if (m.intl && f.intlIn && rep.round % 2 === 0) {
      const k = rep.round / 2 - 1; // 0..5
      const oi = k % 3;            // opponent index (0..2), each met twice
      const [x, y] = play(rng, own, f.grp.opp[oi]);
      if (rep.round % 4 === 0) credit(g, st, f, 'intlGate', m.intl.gate * me);
      f.grp.gd[0] += x - y; f.grp.gd[oi + 1] += y - x;
      if (x > y) { f.grp.pts[0] += 3; f.intlW++; credit(g, st, f, 'intlPrize', m.intl.win * me); }
      else if (x === y) { f.grp.pts[0]++; f.grp.pts[oi + 1]++; f.intlD++; }
      else { f.grp.pts[oi + 1] += 3; f.intlL++; }
      // The two other group clubs play each other the same night.
      const a = [0, 1, 2].filter(i => i !== oi);
      const [p, q] = play(rng, f.grp.opp[a[0]], f.grp.opp[a[1]]);
      f.grp.gd[a[0] + 1] += p - q; f.grp.gd[a[1] + 1] += q - p;
      if (p > q) f.grp.pts[a[0] + 1] += 3; else if (p === q) { f.grp.pts[a[0] + 1]++; f.grp.pts[a[1] + 1]++; } else f.grp.pts[a[1] + 1] += 3;
    }
  }
  // --- Season end(s).
  const prevSeasons = prev.league.history.length ? prev.league.history[prev.league.history.length - 1].season : 0;
  for (const h of g.league.history.filter(x => x.season > prevSeasons)) {
    const me = ME(g), own = clubStrength(g), d1 = divisionStrength(g, 1);
    // Stars (Omdømme, never purchasable): +1 promotion, +1 top 3, +2 Division 1 title.
    if (m.market) { if (h.promoted) f.stars++; if (h.position <= 3) f.stars++; if (h.division === 1 && h.position === 1) f.stars += 2; }
    // International knockout night ("Europa-aftenen") + coefficient.
    if (m.intl && f.intlIn) {
      let coeff = 2 * f.intlW + f.intlD; // f.intlW/D are per-season here (reset below)
      const order = [0, 1, 2, 3].sort((i, j) => f.grp.pts[j] - f.grp.pts[i] || f.grp.gd[j] - f.grp.gd[i] || (rng() - 0.5));
      if (order.indexOf(0) <= 1) {
        f.intlAdv++; coeff += 4; credit(g, st, f, 'intlPrize', m.intl.advance * me); f.stars += 2;
        for (let r = 0; r < 3; r++) {
          const opp = d1 * m.intl.koLift[r] * (0.9 + rng() * 0.2);
          const [x, y] = play(rng, own, opp);
          const win = x > y || (x === y && rng() < 0.5);
          if (!win) break;
          coeff += 3; f.intlKoWins++; credit(g, st, f, 'intlPrize', m.intl.ko[r] * me);
          if (r === 2) { f.intlTitles++; f.stars += 3; }
        }
      }
      f.coeffSeasons.push(coeff);
    } else if (m.intl) f.coeffSeasons.push(0);
    if (m.intl) {
      if (f.coeffSeasons.length > 5) f.coeffSeasons.shift();
      const c = f.coeffSeasons.reduce((n, x) => n + x, 0);
      f.coeffRank = 1 + FIELD.filter(x => x > c).length;
      f.bestRank = Math.min(f.bestRank, f.coeffRank);
      for (const [t, reward] of Object.entries(m.intl.ladder)) {
        const tier = Number(t);
        if (f.coeffRank <= tier && !f.ladderClaimed.includes(tier)) { f.ladderClaimed.push(tier); credit(g, st, f, 'intlLadder', reward * me); }
      }
      // Qualification for next season (decided by the season that just ended).
      const q = (h.division === 1 && h.position <= m.intl.qualifyTop) || f.intlNextIn;
      f.intlIn = q; f.intlNextIn = false; f.intlW = 0; f.intlD = 0; f.intlL = 0;
      if (q) {
        f.intlSeasons++;
        f.grp = { pts: [0, 0, 0, 0], gd: [0, 0, 0, 0], opp: [0, 1, 2].map(() => d1 * (m.intl!.groupLift[0] + rng() * (m.intl!.groupLift[1] - m.intl!.groupLift[0]))) };
      }
    }
    // Cup resets every season.
    if (m.cup) { f.cupAlive = true; f.cupRound = 0; }
    // Transfer window (season end): sells first, then one buy.
    if (m.market && leagueEligibility(g).eligible) g = transferWindow(g, m, st, f, rng, paidUnspent());
  }
  return g;
}

function transferWindow(g: Game, m: Mech, st: OverlayState, f: FState, rng: () => number, paidUnspent: number): Game {
  const t = m.market!, me = ME(g);
  g = { ...g, players: g.players.map(p => ({ ...p })) };
  // Sells: AI clubs bid for bench seniors outside the best 14 aged >= 29, or (wage pressure) the oldest bench player.
  const sorted = seniors(g).sort((a, b) => b.level - a.level);
  const bench = sorted.slice(14).filter(p => (p.age ?? 18) >= 29 && !f.signedSeason.has(p.id));
  let sold = 0;
  for (const p of bench) {
    if (sold >= t.sells) break;
    const ageF = (p.age ?? 18) <= 24 ? 1 : (p.age ?? 18) <= 29 ? 0.8 : 0.5;
    const price = t.sellShare * cumTraining(g, p.level) * ageF;
    g.players = g.players.filter(x => x.id !== p.id);
    credit(g, st, f, 'transferSales', price); f.sells++; f.sellIncome += price; f.stars += 0; sold++;
  }
  // Buy: one senior at the top-11 average (+levelOver).
  for (let b = 0; b < t.buys; b++) {
    if (count(g) >= capacities(g).total || count(g, 4) >= 25) break;
    if (seniors(g).length < 11) break;
    const level = Math.round(top11avg(g) + t.levelOver);
    const fee = t.premium * cumTraining(g, level) + t.feeME * me;
    if (t.stars !== null && f.stars < t.stars) break;
    const budget = t.ffpShare === null ? Infinity : t.ffpShare * st.lastSeasonEarned - st.transferSpentSeason;
    const usable = g.cash + f.fund - (t.paidCashAllowed ? 0 : paidUnspent);
    const d = m.ng;
    const wageOk = !d.wageBudget?.enforce || wageBill(g, d) + d.wageBudget.k * moneyMult(g) * Math.pow(d.wageBudget.growth, level - 100) <= d.wageBudget.capShare * me;
    if (!(wageOk && fee <= budget && fee <= usable && fee <= Math.max(0, g.cash) + f.fund)) break;
    const fromFund = Math.min(f.fund, fee); f.fund -= fromFund; g.cash -= fee - fromFund;
    add(st.spend, 'transfers', fee); f.buySpend += fee;
    if (t.paidCashAllowed && paidUnspent > 0) f.buysPaid++;
    st.transferSpentSeason += fee; f.buys++;
    if (t.stars !== null) f.stars -= t.stars;
    const id = g.nextId++;
    g.players.push({ id, name: `Signing ${id}`, department: 4, team: 0, level, age: 27 } as Game['players'][number]);
    f.signed.set(id, level); f.signedSeason.set(id, g.league.season);
  }
  return g;
}

/** Signed players are "finished": undo any autopilot training on them (refunded). */
function freezeSigned(g: Game, f: FState): { game: Game; refunded: number } {
  if (!f.signed.size) return { game: g, refunded: 0 };
  let refunded = 0, copy: Game | null = null;
  for (let i = 0; i < g.players.length; i++) {
    const p = g.players[i], L = f.signed.get(p.id);
    if (L !== undefined && p.level > L) {
      if (!copy) copy = { ...g, players: g.players.map(x => ({ ...x })) };
      const q = copy.players[i];
      while (q.level > L) { q.level--; refunded += upgradeCost(copy, q); }
    }
  }
  if (!copy) return { game: g, refunded: 0 };
  copy.cash += refunded;
  return { game: copy, refunded };
}

/** Fast wage-budget enforcement (same rule as ng-econ-lib.enforceWageBudget, incremental bill). */
function enforceWage(before: Game, g: Game, d: Design): { game: Game; refunded: number } {
  const w = d.wageBudget; if (!w?.enforce) return { game: g, refunded: 0 };
  const cap = w.capShare * ME(g); let bill = wageBill(g, d);
  if (bill <= cap) return { game: g, refunded: 0 };
  const was = new Map(before.players.map(p => [p.id, p.level]));
  g = { ...g, players: g.players.map(p => ({ ...p })) };
  const ups = g.players.filter(p => p.department === 4 && was.has(p.id) && p.level > was.get(p.id)!);
  const unit = w.k * moneyMult(g);
  let refunded = 0;
  while (bill > cap && ups.length) {
    let bi = 0; for (let i = 1; i < ups.length; i++) if (ups[i].level > ups[bi].level) bi = i;
    const up = ups[bi];
    bill -= unit * (Math.pow(w.growth, up.level - 100) - Math.pow(w.growth, up.level - 101));
    up.level--; refunded += upgradeCost(g, up);
    if (up.level <= was.get(up.id)!) ups.splice(bi, 1);
  }
  g.cash += refunded;
  return { game: g, refunded };
}

// ---------------------------------------------------------------------------
// Runner (structure copied from ng-econ-lib.ngRun; compact summary output)
// ---------------------------------------------------------------------------
export type Strategy = 'idle' | 'manager' | 'paid1' | 'paid10' | 'whale' | 'whaleGross';
export type Profile = 'active' | 'casual';
export type MechRunOpts = { mech: string; strategy: Strategy; seed: number; hours: number; profile: Profile };
const CPS = [5, 10, 25, 50, 100, 200, 300, 500];

export function mechRun(o: MechRunOpts) {
  const m = resolve(o.mech), d = m.ng;
  let g: Game = createGame(o.seed);
  const st = newOverlay(), f = newF();
  const step = matchSeconds(g), stepsPerHour = 3600 / step;
  const ctx: PolicyCtx = { hour: 0, minute: 0, rng: mulberry(o.seed * 7919 + 13), lastPackHour: 0, packs: 0, packCash: 0 };
  const rng = mulberry(o.seed * 104729 + 7);          // ng overlay RNG (rings/jar; unused by cup/intl here)
  const frng = mulberry(o.seed * 15485863 + 101);     // isolated feature RNG (cup/intl/market)
  const clock = { now: o.seed };
  const firsts: Record<string, number> = {};
  const hourly: { gross: number; recurring: number; div: number; cash: number; strength: number; cap: number; me: number; offline: number }[] = [];
  const recurring = () => (st.spend.marketWages ?? 0) + (st.spend.upkeep ?? 0);
  let recAt = 0, hourIncome = 0, hourOffline = 0, minCash = Infinity, negSteps = 0, earnedTotal = 0;
  let d1m = 0, d1w = 0, allM = 0, allW = 0;
  const totalSteps = Math.round(o.hours * stepsPerHour);
  let hourFlows = emptyFlows();
  const policy = o.strategy === 'idle' ? 'idle' : 'manager';
  for (let s = 1; s <= totalSteps; s++) {
    ctx.hour = (s - 1) / stepsPerHour; ctx.minute = (s - 1) * step / 60;
    const hourIdx = Math.floor(ctx.hour);
    const wantPack = o.strategy === 'paid1' ? ctx.packs === 0
      : o.strategy === 'paid10' ? ctx.hour < 10 && hourIdx >= ctx.packs
      : o.strategy === 'whale' || o.strategy === 'whaleGross' ? hourIdx >= ctx.packs : false;
    if (wantPack && o.strategy === 'whaleGross') {
      const amount = Math.round(340 * Math.max(4.45, ME(g) * 12 / 60)); ctx.packs++; ctx.packCash += amount; g = { ...g, cash: g.cash + amount }; st.paidCash += amount; st.paidUnspent += amount;
    } else if (wantPack) { const before = g.cash; g = buyPack(g, 4, ctx); st.paidCash += g.cash - before; st.paidUnspent += g.cash - before; }
    g = overlayPre(g, d, st, rng);
    const beforePolicy = g;
    // E1 in the UI: when the wage bill has reached the budget, senior training is shown as blocked. Modelled by making
    // senior training unaffordable for the unchanged autopilot during this step (it then spends on other things).
    // Any training that still overshoots the budget is undone and refunded by enforceWage below. [Antagelse]
    const ub = g.config.upgradeBase;
    const blocked = !!d.wageBudget?.enforce && wageBill(g, d) >= d.wageBudget.capShare * ME(g);
    if (blocked) g = { ...g, config: { ...g.config, upgradeBase: [...ub.slice(0, 4), 1e15] } };
    g = policyStep(policy, g, hourFlows, ctx);
    if (blocked) g = { ...g, config: { ...g.config, upgradeBase: ub } };
    if (m.market?.noTraining) g = freezeSigned(g, f).game;
    if (d.wageBudget?.enforce) { const e = enforceWage(beforePolicy, g, d); g = e.game; st.wageBlocked += e.refunded; }
    if (st.paidUnspent > 0) st.paidUnspent = Math.max(0, Math.min(st.paidUnspent, g.cash));
    const prev = g, cashBefore = g.cash;
    g = activeAdvance(g, step, hourFlows);
    const engineDelta = g.cash - cashBefore;
    hourIncome += engineDelta;
    const incBefore = Object.values(st.income).reduce((n, v) => n + v, 0);
    g = overlayPost(prev, g, d, st, rng, 0);
    g = featurePost(prev, g, m, st, f, frng, () => st.paidUnspent);
    const overlayInc = Object.values(st.income).reduce((n, v) => n + v, 0) - incBefore;
    hourIncome += overlayInc;
    earnedTotal += Math.max(0, engineDelta) + overlayInc;
    const lastPrevId = prev.league.reports.length ? prev.league.reports[prev.league.reports.length - 1].id : -1;
    for (const r of g.league.reports.filter(r => r.id > lastPrevId)) {
      if (ctx.hour >= 100) { allM++; if (r.gf > r.ga) allW++; if (r.division === 1) { d1m++; if (r.gf > r.ga) d1w++; } }
    }
    if (o.profile === 'casual' && s % 3 === 0) {
      const r = offlineSettle(g, clock, 5.75 * 3600, hourFlows);
      g = r.game; hourOffline += r.credited; earnedTotal += Math.max(0, r.credited);
    } else clock.now += step * 1000;
    const cashTotal = g.cash + st.jar + f.fund;
    minCash = Math.min(minCash, cashTotal); if (cashTotal < 0) negSteps++;
    const hour = s / stepsPerHour;
    if (!firsts.league && g.league.reports.length) firsts.league = hour;
    for (const dv of [10, 1]) if (!firsts[`div${dv}`] && g.league.best <= dv) firsts[`div${dv}`] = hour;
    if (Number.isInteger(hour)) {
      hourly.push({ gross: hourIncome, recurring: recurring() - recAt, div: g.league.division, cash: cashTotal, strength: clubStrength(g), cap: stadiumCapacity(g), me: ME(g), offline: hourOffline });
      hourFlows = emptyFlows(); hourIncome = 0; hourOffline = 0; recAt = recurring();
    }
  }
  // Compact summary.
  const win = (a: number, b: number) => hourly.slice(Math.max(0, a), Math.min(hourly.length, b));
  const mean = (xs: number[]) => xs.length ? xs.reduce((n, x) => n + x, 0) / xs.length : 0;
  const cp: Record<number, any> = {};
  for (const h of CPS.filter(h => h <= o.hours)) {
    const w = win(Math.floor(h * 0.8), h);           // smoothed: mean over (0.8h, h]
    const last = hourly[h - 1];
    cp[h] = { gross: Math.round(mean(w.map(x => x.gross))), disp: Math.round(mean(w.map(x => x.gross - x.recurring))), cash: Math.round(last.cash), div: last.div, str: +last.strength.toFixed(1), cap: last.cap, me: Math.round(last.me), offlinePerDay: Math.round(mean(w.map(x => x.offline))) };
  }
  const share = (a: number, b: number) => { const w = win(a, b); return w.length ? w.filter(x => x.div === 1).length / w.length : 0; };
  const featIncome = Object.values(f.income).reduce((n, v) => n + v, 0) + (st.income ? 0 : 0);
  const gross = hourly.reduce((n, x) => n + x.gross, 0);
  return {
    mech: o.mech, strategy: o.strategy, seed: o.seed, hours: o.hours, profile: o.profile,
    firsts, cp, div1Share: { '50-200': +share(50, 200).toFixed(3), '200-500': +share(200, 500).toFixed(3) },
    winPct100: allM ? +(allW / allM).toFixed(3) : null, d1WinPct100: d1m ? +(d1w / d1m).toFixed(3) : null,
    minCash: Math.round(minCash), negSteps, waived: Math.round(st.spend.waived ?? 0),
    gross: Math.round(gross), featIncome: Math.round(featIncome), featByKey: Object.fromEntries(Object.entries(f.income).map(([k, v]) => [k, Math.round(v)])),
    spend: Object.fromEntries(Object.entries(st.spend).map(([k, v]) => [k, Math.round(v)])),
    rings: st.rings, wageBlocked: Math.round(st.wageBlocked), packs: ctx.packs, packCash: Math.round(ctx.packCash), earned: Math.round(earnedTotal),
    cup: m.cup ? { trophies: f.cupTrophies, roundsWon: f.cupRoundsWon, giantKills: f.cupGiantKills } : undefined,
    intl: m.intl ? { seasons: f.intlSeasons, adv: f.intlAdv, koWins: f.intlKoWins, titles: f.intlTitles, bestRank: f.bestRank, rank: f.coeffRank } : undefined,
    market: m.market ? { buys: f.buys, buysPaid: f.buysPaid, sells: f.sells, sellIncome: Math.round(f.sellIncome), buySpend: Math.round(f.buySpend), stars: f.stars } : undefined,
    finalWageBill: Math.round(wageBill(g, d.wageBudget ? d : { name: 'x', wageBudget: E1 })), finalME: Math.round(ME(g)),
  };
}
export type MechSummary = ReturnType<typeof mechRun>;
