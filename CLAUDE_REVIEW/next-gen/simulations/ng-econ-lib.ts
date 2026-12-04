// Next-gen economy & balancing simulations (CLAUDE_REVIEW/next-gen/02-economy-balancing.md).
// Pure analysis: reuses the RC 1.2.0 engine and CLAUDE_REVIEW/simulations/economy-lib.ts unchanged.
// Proposed systems (cup, international, sponsorship tiers, transfers, stadium rings, training centre)
// are modelled as an OVERLAY outside the engine: they only add/remove g.cash on league matchdays and
// season ends, add stand levels (stadium rings) or add/remove players (transfers / academy sales).
// Nothing here runs during offline settlement, so offline earnings are untouched by construction.
import {
  activeAdvance, offlineSettle, policyStep, buyPack, emptyFlows, addFlows, snapshot, mulberry,
  economy, clubStrength, count, capacities, moneyMult, stadiumCapacity, leagueEligibility, createGame, matchSeconds,
  type Game, type PolicyName, type PolicyCtx, type Flows,
} from '../../simulations/economy-lib';
import { divisionStrength, upgradeCost } from '../../../artifacts/club-empire/game/engine';

// ---------------------------------------------------------------------------
// Designs
// ---------------------------------------------------------------------------
export type Design = {
  name: string;
  cup?: { prizePerRound: number; homeGate: number; finalBonus: number };          // in matchday equivalents (ME)
  intl?: { homeGate: number; win: number; groupBonus: number };                     // ME
  sponsorTiers?: { scale: number; top3: number };                                   // ME per season
  academySales?: { keep: number; maxPerSeason: number; price: number };             // ME per player
  rings?: { base: number; growth: number; max: number; capacityGain: number };      // cost = base * moneyMult * growth^k
  trainingCentre?: { base: number; growth: number; max: number; perLevel: number }; // discount 1-(1-perLevel)^k
  upkeep?: { perMatch: number; scaled: boolean };                                   // share of (scaled) build cost per league matchday
  transfers?: { perSeason: number; premium: number; feeME: number; levelOver: number; age: number; wageME: number; contract: number; ffpShare: number | null; paidCashAllowed: boolean };
  jarShare?: number;                                                                // share of matchday income the AI sets aside for big builds
  /** Safety rules: new matchday costs never push cash below 0 (build fund drawn first, rest waived),
   *  the build fund is released when cash < 0, and a stadium ring includes the service capacity it needs. */
  guards?: boolean;
  /** Market wages for seniors, paid per league matchday: k * moneyMult * growth^(level-100) per senior.
   *  enforce: the wage budget (capShare * ME) blocks senior training/signings that would exceed it. */
  wageBudget?: { k: number; growth: number; capShare: number; enforce: boolean };
};

const tierFactor = (div: number) => div <= 1 ? 3 : div <= 5 ? 2 : div <= 10 ? 1.5 : div <= 15 ? 1 : 0.5;

export const DESIGNS: Record<string, Design> = {
  // RC 1.2.0 unchanged.
  base: { name: 'Baseline RC 1.2.0' },
  // A: new SOURCES only (cup, international, sponsor tiers, academy sales); no new sinks.
  A: {
    name: 'A: Kun nye indtægtskilder',
    cup: { prizePerRound: 0.5, homeGate: 0.5, finalBonus: 1.0 },
    intl: { homeGate: 1.0, win: 0.6, groupBonus: 2.0 },
    sponsorTiers: { scale: 1.0, top3: 1.0 },
    academySales: { keep: 40, maxPerSeason: 10, price: 0.02 },
  },
  // B: modest sources + long-arc stadium rings (complete stands incl. services) + matchday upkeep +
  // market wages under a revenue-based wage budget + limited transfers funded only from earned revenue (FFP).
  B: {
    name: 'B: Byg klubben (kilder + dræn + lønbudget + FFP)',
    cup: { prizePerRound: 0.3, homeGate: 0.4, finalBonus: 0.6 },
    intl: { homeGate: 0.6, win: 0.3, groupBonus: 1.0 },
    sponsorTiers: { scale: 0.5, top3: 0.5 },
    academySales: { keep: 40, maxPerSeason: 10, price: 0.02 },
    rings: { base: 2e4, growth: 1.9, max: 12, capacityGain: 0.15 },
    upkeep: { perMatch: 0.00005, scaled: true },
    transfers: { perSeason: 1, premium: 3, feeME: 1, levelOver: 0, age: 27, wageME: 0, contract: 3, ffpShare: 0.3, paidCashAllowed: false },
    wageBudget: { k: 50, growth: 1.08, capShare: 0.4, enforce: true },
    jarShare: 0.3,
    guards: true,
  },
  // C: as B, but an open transfer market (cheaper, better players, 4 per season), no FFP, no enforced
  // wage budget and Club Cash may fund transfers. Included to quantify the pay-to-win risk.
  C: {
    name: 'C: B uden FFP/lønloft (åbent transfermarked)',
    cup: { prizePerRound: 0.3, homeGate: 0.4, finalBonus: 0.6 },
    intl: { homeGate: 0.6, win: 0.3, groupBonus: 1.0 },
    sponsorTiers: { scale: 0.5, top3: 0.5 },
    academySales: { keep: 40, maxPerSeason: 10, price: 0.02 },
    rings: { base: 2e4, growth: 1.9, max: 12, capacityGain: 0.15 },
    upkeep: { perMatch: 0.00005, scaled: true },
    transfers: { perSeason: 4, premium: 1.5, feeME: 0.5, levelOver: 10, age: 27, wageME: 0, contract: 3, ffpShare: null, paidCashAllowed: true },
    wageBudget: { k: 50, growth: 1.08, capShare: 0.4, enforce: false },
    jarShare: 0.3,
    guards: true,
  },
};
// Stress variant for the soft-lock test: upkeep fixed in dollars at build time (not scaled to division).
DESIGNS.Bfixed = { ...DESIGNS.B, name: 'B med fast (uskaleret) vedligehold', upkeep: { perMatch: 0.00005, scaled: false } };
// First draft of B (training centre, contract wages, no safety rules); kept to reproduce the collapse found in the first runs.
DESIGNS.Bnaive = {
  name: 'B-udkast uden sikkerhedsregler',
  cup: { prizePerRound: 0.3, homeGate: 0.4, finalBonus: 0.6 }, intl: { homeGate: 0.6, win: 0.3, groupBonus: 1.0 },
  sponsorTiers: { scale: 0.5, top3: 0.5 }, academySales: { keep: 40, maxPerSeason: 10, price: 0.02 },
  rings: { base: 2e4, growth: 1.8, max: 10, capacityGain: 0.15 }, trainingCentre: { base: 1.5e4, growth: 2.2, max: 8, perLevel: 0.06 },
  upkeep: { perMatch: 0.0005, scaled: true },
  transfers: { perSeason: 2, premium: 3, feeME: 1, levelOver: 5, age: 27, wageME: 0.03, contract: 3, ffpShare: 0.3, paidCashAllowed: false },
  jarShare: 0.3, guards: false,
};
// B with the training centre added (money -> strength multiplier), to show its effect on Division 1 dominance.
DESIGNS.Btc = { ...DESIGNS.B, name: 'B + træningscenter', trainingCentre: { base: 1.5e4, growth: 2.2, max: 8, perLevel: 0.06 } };

// ---------------------------------------------------------------------------
// Overlay state (kept outside the save so the engine is untouched)
// ---------------------------------------------------------------------------
export type Builds = { cost: number; mm: number }[];
export type OverlayState = {
  jar: number; rings: number; tc: number; builds: Builds;
  cupAlive: boolean; cupRound: number; cupWins: number; cupTrophies: number;
  intlQualified: boolean; intlWins: number; intlMatches: number;
  seasonEarned: number; lastSeasonEarned: number; transferSpentSeason: number; signingsSeason: number;
  contracts: { id: number; seasonsLeft: number; wageME: number }[];
  paidCash: number; paidUnspent: number;
  income: Record<string, number>; spend: Record<string, number>;
  signings: number; signingsPaidFunded: number; academySold: number; wageBlocked: number;
};
export const newOverlay = (): OverlayState => ({
  jar: 0, rings: 0, tc: 0, builds: [], cupAlive: true, cupRound: 0, cupWins: 0, cupTrophies: 0, intlQualified: false, intlWins: 0, intlMatches: 0,
  seasonEarned: 0, lastSeasonEarned: 0, transferSpentSeason: 0, signingsSeason: 0, contracts: [], paidCash: 0, paidUnspent: 0,
  income: {}, spend: {}, signings: 0, signingsPaidFunded: 0, academySold: 0, wageBlocked: 0,
});
const addTo = (r: Record<string, number>, k: string, v: number) => { r[k] = (r[k] ?? 0) + v; };

/** Matchday equivalent: mean net of the last league matchdays (engine keeps 12), with a small floor. */
export function ME(g: Game) {
  const r = g.league.reports;
  const mean = r.length ? r.reduce((n, x) => n + x.net, 0) / r.length : 0;
  return Math.max(g.config.prizeBase * moneyMult(g) / 12, mean);
}
const expectedGoals = (a: number, b: number) => Math.max(0.08, Math.min(6, 1.35 * Math.pow(a / Math.max(0.05, b), 0.9)));
function poisson(rng: () => number, lambda: number) {
  const limit = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= rng(); } while (p > limit && k < 12);
  return k - 1;
}
/** Knock-out / group match on an isolated RNG. Returns 1 win, 0 draw, -1 loss. */
function playTie(rng: () => number, own: number, opp: number) {
  const gf = poisson(rng, expectedGoals(own, opp)), ga = poisson(rng, expectedGoals(opp, own));
  return gf > ga ? 1 : gf === ga ? 0 : -1;
}
const cumTraining = (g: Game, level: number) => {
  let n = 0; const p = { id: -1, name: '', department: 4, team: 0, level: 15 } as Game['players'][number];
  for (let l = 15; l < level; l++) { p.level = l; n += upgradeCost(g, p); }
  return n;
};
const top11 = (g: Game) => g.players.filter(p => p.department === 4).map(p => p.level).sort((a, b) => b - a).slice(0, 11);

function credit(g: Game, st: OverlayState, key: string, amount: number) {
  g.cash += amount; addTo(st.income, key, amount); st.seasonEarned += amount;
}
function charge(g: Game, st: OverlayState, key: string, amount: number, guards = false) {
  if (guards && g.cash < amount) {
    const fromJar = Math.min(st.jar, amount - Math.max(0, g.cash)); st.jar -= fromJar; g.cash += fromJar;
    const payable = Math.min(amount, Math.max(0, g.cash));
    if (payable < amount) addTo(st.spend, 'waived', amount - payable);
    amount = payable;
  }
  g.cash -= amount; addTo(st.spend, key, amount);
}
const ringPrice = (g: Game, d: Design, st: OverlayState) => d.rings && st.rings < d.rings.max ? d.rings.base * moneyMult(g) * Math.pow(d.rings.growth, st.rings) : Infinity;
const tcPrice = (g: Game, d: Design, st: OverlayState) => d.trainingCentre && st.tc < d.trainingCentre.max ? d.trainingCentre.base * moneyMult(g) * Math.pow(d.trainingCentre.growth, st.tc) : Infinity;
export const wageBill = (g: Game, d: Design) => d.wageBudget
  ? d.wageBudget.k * moneyMult(g) * g.players.reduce((n, p) => n + (p.department === 4 ? Math.pow(d.wageBudget!.growth, p.level - 100) : 0), 0) : 0;
export const wageCap = (g: Game, d: Design) => d.wageBudget ? d.wageBudget.capShare * ME(g) : Infinity;
/** Wage budget: undo senior training made this step (highest levels first, refunded) until the bill fits. */
export function enforceWageBudget(before: Game, g: Game, d: Design): { game: Game; refunded: number } {
  if (!d.wageBudget?.enforce) return { game: g, refunded: 0 };
  const cap = wageCap(g, d);
  if (wageBill(g, d) <= cap) return { game: g, refunded: 0 };
  const was = new Map(before.players.map(p => [p.id, p.level]));
  g = { ...g, players: g.players.map(p => ({ ...p })) };
  let refunded = 0;
  for (let guard = 0; guard < 5000 && wageBill(g, d) > cap; guard++) {
    const up = g.players.filter(p => p.department === 4 && was.has(p.id) && p.level > was.get(p.id)!).sort((a, b) => b.level - a.level)[0];
    if (!up) break;
    up.level--; const c = upgradeCost(g, up); refunded += c;
  }
  g.cash += refunded;
  return { game: g, refunded };
}
export const tcDiscount = (d: Design, st: OverlayState) => d.trainingCentre ? 1 - Math.pow(1 - d.trainingCentre.perLevel, st.tc) : 0;

/** Pre-step: the club AI spends on the new systems (before the unchanged manager autopilot). */
export function overlayPre(g: Game, d: Design, st: OverlayState, rng: () => number): Game {
  if (d.guards && g.cash < 0 && st.jar > 0) { const x = Math.min(st.jar, -g.cash); g = { ...g, cash: g.cash + x }; st.jar -= x; }
  if (g.cash < 0 || !leagueEligibility(g).eligible) return g;
  g = { ...g, stadium: { ...g.stadium }, players: g.players.map(p => ({ ...p })) };
  // Big builds from the savings jar (cheapest next build first).
  for (let i = 0; i < 3; i++) {
    const rp = ringPrice(g, d, st), tp = tcPrice(g, d, st);
    const price = Math.min(rp, tp);
    if (!Number.isFinite(price) || st.jar < price) break;
    st.jar -= price; addTo(st.spend, rp <= tp ? 'rings' : 'trainingCentre', price);
    st.builds.push({ cost: price, mm: moneyMult(g) });
    if (rp <= tp) {
      const seats = stadiumCapacity(g) * d.rings!.capacityGain;
      const levels = Math.ceil(seats / g.config.standCapacity);
      const stands = ['north', 'south', 'east', 'west'] as const;
      for (let k = 0; k < levels; k++) g.stadium[stands[k % 4]]++;
      if (d.guards) {
        // A ring is a complete stand: toilets, food, parking and stewards sized for the new capacity.
        const cap = stadiumCapacity(g), c = g.config;
        g.stadium.toilets = Math.max(g.stadium.toilets, Math.ceil((cap - c.baseService) / c.serviceCapacity));
        g.stadium.food = Math.max(g.stadium.food, Math.ceil((cap - c.baseService) / c.serviceCapacity));
        g.stadium.parking = Math.max(g.stadium.parking, Math.ceil((cap * c.parkingRatio - 20) / c.parkingPerLevel));
        g.stadium.staff = Math.max(g.stadium.staff, Math.ceil((cap - 100) / c.staffCapacity));
      }
      st.rings++;
    } else st.tc++;
  }
  // Nothing left to build: the jar flows back into the club.
  if (!Number.isFinite(Math.min(ringPrice(g, d, st), tcPrice(g, d, st))) && st.jar > 0) { g.cash += st.jar; st.jar = 0; }
  // Transfers.
  const t = d.transfers;
  if (t && st.signingsSeason < t.perSeason && count(g) < capacities(g).total && count(g, 4) < 25) {
    const lv = top11(g);
    if (lv.length >= 11) {
      const avg = lv.reduce((n, x) => n + x, 0) / lv.length;
      const level = Math.round(avg + t.levelOver);
      const fee = t.premium * cumTraining(g, level) + t.feeME * ME(g);
      const budget = t.ffpShare === null ? Infinity : t.ffpShare * st.lastSeasonEarned - st.transferSpentSeason;
      // Without paid cash allowed, Club Cash that has not yet been spent elsewhere is ring-fenced.
      const usable = g.cash + st.jar - (t.paidCashAllowed ? 0 : st.paidUnspent);
      const wageOk = !d.wageBudget?.enforce || wageBill(g, d) + d.wageBudget.k * moneyMult(g) * Math.pow(d.wageBudget.growth, level - 100) <= wageCap(g, d);
      if (wageOk && fee <= budget && fee <= usable && fee <= g.cash + st.jar) {
        const fromCash = Math.min(g.cash, fee); g.cash -= fromCash; st.jar -= fee - fromCash;
        addTo(st.spend, 'transfers', fee);
        if (st.paidUnspent > 0 && t.paidCashAllowed) { st.signingsPaidFunded++; st.paidUnspent = Math.max(0, st.paidUnspent - fee); }
        st.transferSpentSeason += fee; st.signingsSeason++; st.signings++;
        const id = g.nextId++;
        g.players.push({ id, name: `Signing ${id}`, department: 4, team: 0, level, age: t.age });
        if (t.wageME > 0) st.contracts.push({ id, seasonsLeft: t.contract, wageME: t.wageME });
      }
    }
  }
  return g;
}

/** After an active step: matchday hooks (cup, international, upkeep, wages), season end hooks. */
export function overlayPost(prev: Game, g: Game, d: Design, st: OverlayState, rng: () => number, trainingSpentThisStep: number): Game {
  g = { ...g, players: g.players.map(p => ({ ...p })) };
  // Training centre: rebate on training spend made by the autopilot this step.
  const disc = tcDiscount(d, st);
  if (disc > 0 && trainingSpentThisStep > 0) { const r = trainingSpentThisStep * disc; g.cash += r; addTo(st.income, 'tcRebate', r); }
  const lastPrevId = prev.league.reports.length ? prev.league.reports[prev.league.reports.length - 1].id : -1;
  const fresh = g.league.reports.filter(r => r.id > lastPrevId);
  for (const rep of fresh) {
    st.seasonEarned += rep.net;
    const me = ME(g);
    const own = clubStrength(g);
    // Jar: the AI sets aside a share of matchday income while a build is still possible.
    if (d.jarShare && rep.net > 0 && (!d.guards || g.cash > rep.net) && Number.isFinite(Math.min(ringPrice(g, d, st), tcPrice(g, d, st)))) { const x = rep.net * d.jarShare; g.cash -= x; st.jar += x; }
    // Upkeep and signing wages are matchday costs (never offline).
    if (d.upkeep && st.builds.length) {
      const base = st.builds.reduce((n, b) => n + b.cost * (d.upkeep!.scaled ? moneyMult(g) / b.mm : 1), 0);
      charge(g, st, 'upkeep', base * d.upkeep.perMatch, d.guards);
    }
    for (const c of st.contracts) if (g.players.some(p => p.id === c.id)) charge(g, st, 'signingWages', c.wageME * me, d.guards);
    if (d.wageBudget) charge(g, st, 'marketWages', wageBill(g, d), d.guards);
    // Cup: ties after league rounds 3/6/9/12 (midweek, no extra play time).
    if (d.cup && rep.round % 3 === 0 && st.cupAlive) {
      const offs = [[1, 3], [0, 2], [-1, 1], [-2, 0]][st.cupRound];
      const div = Math.max(1, Math.min(g.config.divisions, g.league.division + offs[0] + Math.floor(rng() * (offs[1] - offs[0] + 1))));
      const oppBase = Math.max(divisionStrength(g, div), own * g.config.opponentMatch * Math.pow(g.config.divisionSteepness, g.league.division - div));
      const opp = oppBase * (0.85 + rng() * 0.3);
      let res = playTie(rng, own, opp);
      if (res === 0) res = rng() < 0.5 ? 1 : -1;
      if (rng() < 0.5) credit(g, st, 'cupGate', d.cup.homeGate * me);
      if (res > 0) {
        credit(g, st, 'cupPrize', d.cup.prizePerRound * me); st.cupWins++;
        st.cupRound++;
        if (st.cupRound >= 4) { credit(g, st, 'cupPrize', d.cup.finalBonus * me); st.cupTrophies++; st.cupAlive = false; }
      } else st.cupAlive = false;
    }
    // International group stage: 6 midweek matches (rounds 2/4/../12) for last season's Division 1 top 3.
    if (d.intl && st.intlQualified && rep.round % 2 === 0) {
      const opp = own * (0.75 + rng() * 0.5);
      const res = playTie(rng, own, opp);
      st.intlMatches++;
      if (rep.round % 4 === 0) credit(g, st, 'intlGate', d.intl.homeGate * me * 2); // 3 home games of 6
      if (res > 0) { credit(g, st, 'intlWin', d.intl.win * me); st.intlWins++; }
    }
  }
  // Season end(s).
  const prevSeasons = prev.league.history.length ? prev.league.history[prev.league.history.length - 1].season : 0;
  for (const h of g.league.history.filter(x => x.season > prevSeasons)) {
    st.seasonEarned += h.prize;
    const me = ME(g);
    if (d.sponsorTiers) credit(g, st, 'sponsorTier', d.sponsorTiers.scale * tierFactor(h.division) * me + (h.position <= 3 ? d.sponsorTiers.top3 * me : 0));
    if (d.intl && st.intlQualified && st.intlWins >= 4) credit(g, st, 'intlWin', d.intl.groupBonus * me);
    if (d.academySales) {
      const academy = g.players.filter(p => p.department === 3).sort((a, b) => a.level - b.level);
      const surplus = academy.slice(0, Math.max(0, Math.min(d.academySales.maxPerSeason, academy.length - d.academySales.keep)));
      if (surplus.length) {
        const ids = new Set(surplus.map(p => p.id));
        g.players = g.players.filter(p => !ids.has(p.id));
        credit(g, st, 'academySales', surplus.length * d.academySales.price * me); st.academySold += surplus.length;
      }
    }
    st.intlQualified = h.division === 1 && h.position <= 3;
    st.intlWins = 0;
    st.cupAlive = true; st.cupRound = 0;
    st.lastSeasonEarned = st.seasonEarned; st.seasonEarned = 0; st.transferSpentSeason = 0; st.signingsSeason = 0;
    for (const c of st.contracts) c.seasonsLeft--;
    st.contracts = st.contracts.filter(c => c.seasonsLeft > 0);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
export type Strategy = 'idle' | 'manager' | 'expert' | 'paid1' | 'paid10' | 'whale' | 'whaleGross';
export type Profile = 'active' | 'casual';
export type NgRunOpts = { design: string; strategy: Strategy; seed: number; hours: number; profile: Profile; checkpoints: number[]; start?: Game; startOverlay?: OverlayState; onStep?: (g: Game, st: OverlayState, hour: number) => Game };
type Window = { matches: number; wins: number; draws: number; div1Matches: number; div1Wins: number; hours: number; div1Hours: number; income: number };
const WINDOWS: [number, number][] = [[0, 25], [25, 50], [50, 100], [100, 200], [200, 500], [500, 1000]];

export function ngRun(o: NgRunOpts) {
  const d: Design = process.env.NG_OVERRIDE ? { ...DESIGNS[o.design], ...JSON.parse(process.env.NG_OVERRIDE) } : DESIGNS[o.design];
  let g: Game = o.start ? JSON.parse(JSON.stringify(o.start)) : createGame(o.seed);
  const st: OverlayState = o.startOverlay ? JSON.parse(JSON.stringify(o.startOverlay)) : newOverlay();
  const step = matchSeconds(g), stepsPerHour = 3600 / step;
  const ctx: PolicyCtx = { hour: 0, minute: 0, rng: mulberry(o.seed * 7919 + 13), lastPackHour: 0, packs: 0, packCash: 0 };
  const rng = mulberry(o.seed * 104729 + 7);
  const policy: PolicyName = o.strategy === 'idle' ? 'idle' : o.strategy === 'expert' ? 'expert' : 'manager';
  const clock = { now: o.seed };
  const firsts: Record<string, number> = {};
  const rows: any[] = [];
  const hourly: { hour: number; division: number; cash: number; income: number; costs: number; strength: number; capacity: number }[] = [];
  const recurring = () => (st.spend.marketWages ?? 0) + (st.spend.upkeep ?? 0) + (st.spend.signingWages ?? 0);
  let recurringAtHour = 0;
  const windows: Window[] = WINDOWS.map(() => ({ matches: 0, wins: 0, draws: 0, div1Matches: 0, div1Wins: 0, hours: 0, div1Hours: 0, income: 0 }));
  let hourFlows = emptyFlows(); const total = emptyFlows();
  let hourIncome = 0, minCash = Infinity, negSteps = 0, offlineCredited = 0, offlineSettlements = 0, hourOffline = 0;
  const offlineByHour: { hour: number; credited: number }[] = [];
  const totalSteps = Math.round(o.hours * stepsPerHour);
  for (let s = 1; s <= totalSteps; s++) {
    ctx.hour = (s - 1) / stepsPerHour; ctx.minute = (s - 1) * step / 60;
    const hourIdx = Math.floor(ctx.hour);
    // Club Cash schedule (Empire packs, 179 DKK each).
    const wantPack = o.strategy === 'paid1' ? ctx.packs === 0
      : o.strategy === 'paid10' ? ctx.hour < 10 && hourIdx >= ctx.packs
      : o.strategy === 'whale' || o.strategy === 'whaleGross' ? hourIdx >= ctx.packs : false;
    if (wantPack && o.strategy === 'whaleGross') {
      // Hypothetical pricing: 340 minutes of GROSS income (matchday included) instead of passive net.
      const amount = Math.round(340 * Math.max(4.45, ME(g) * 12 / 60)); ctx.packs++; ctx.packCash += amount; g = { ...g, cash: g.cash + amount }; st.paidCash += amount; st.paidUnspent += amount;
    } else if (wantPack) { const before = g.cash; g = buyPack(g, 4, ctx); st.paidCash += g.cash - before; st.paidUnspent += g.cash - before; }
    g = overlayPre(g, d, st, rng);
    const trainingBefore = hourFlows.spend.training ?? 0;
    const beforePolicy = g;
    g = policyStep(policy, g, hourFlows, ctx);
    if (d.wageBudget?.enforce) { const e = enforceWageBudget(beforePolicy, g, d); g = e.game; if (e.refunded) { hourFlows.spend.training = (hourFlows.spend.training ?? 0) - e.refunded; st.wageBlocked += e.refunded; } }
    // Paid cash counts as spent once the club has spent at least that much on anything.
    if (st.paidUnspent > 0) st.paidUnspent = Math.max(0, Math.min(st.paidUnspent, g.cash));
    const trainingSpent = (hourFlows.spend.training ?? 0) - trainingBefore;
    const prev = g;
    const cashBefore = g.cash;
    g = activeAdvance(g, step, hourFlows);
    hourIncome += g.cash - cashBefore;
    const overlayIncomeBefore = Object.values(st.income).reduce((n, v) => n + v, 0);
    g = overlayPost(prev, g, d, st, rng, trainingSpent);
    hourIncome += Object.values(st.income).reduce((n, v) => n + v, 0) - overlayIncomeBefore;
    if (o.onStep) g = o.onStep(g, st, s / stepsPerHour);
    // League results for win-rate windows.
    const lastPrevId = prev.league.reports.length ? prev.league.reports[prev.league.reports.length - 1].id : -1;
    const wi = WINDOWS.findIndex(([a, b]) => ctx.hour >= a && ctx.hour < b);
    for (const r of g.league.reports.filter(r => r.id > lastPrevId)) {
      if (wi >= 0) {
        const w = windows[wi]; w.matches++; if (r.gf > r.ga) w.wins++; else if (r.gf === r.ga) w.draws++;
        if (r.division === 1) { w.div1Matches++; if (r.gf > r.ga) w.div1Wins++; }
      }
    }
    if (o.profile === 'casual' && s % 3 === 0) {
      const r = offlineSettle(g, clock, 5.75 * 3600, hourFlows);
      g = r.game; offlineCredited += r.credited; offlineSettlements++; hourOffline += r.credited;
    } else clock.now += step * 1000;
    const cashTotal = g.cash + st.jar;
    minCash = Math.min(minCash, cashTotal); if (cashTotal < 0) negSteps++;
    const hour = s / stepsPerHour;
    if (!firsts.league && g.league.reports.length) firsts.league = hour;
    for (const dv of [15, 10, 5, 1]) if (!firsts[`div${dv}`] && g.league.best <= dv) firsts[`div${dv}`] = hour;
    if (Number.isInteger(hour)) {
      if (wi >= 0) { windows[wi].hours++; if (g.league.division === 1) windows[wi].div1Hours++; windows[wi].income += hourIncome; }
      addFlows(total, hourFlows);
      hourly.push({ hour, division: g.league.division, cash: cashTotal, income: hourIncome, costs: recurring() - recurringAtHour, strength: clubStrength(g), capacity: stadiumCapacity(g) });
      if (o.profile === 'casual') offlineByHour.push({ hour, credited: hourOffline });
      if (o.checkpoints.includes(hour)) rows.push({
        hour, ...snapshot(g), cashTotal, jar: st.jar, incomeLastHour: hourIncome, matchNetLastHour: hourFlows.matchNet, prizeLastHour: hourFlows.prize,
        passiveNetLastHour: hourFlows.passiveIncome - hourFlows.passiveExpense, trainingLastHour: hourFlows.spend.training ?? 0,
        rings: st.rings, tc: st.tc, signings: st.signings, cupTrophies: st.cupTrophies, overlayIncome: { ...st.income }, overlaySpend: { ...st.spend },
        packs: ctx.packs, packCash: ctx.packCash, offlineCredited, offlineSettlements, ME: ME(g), wageBill: wageBill(g, d), top11: (() => { const t = top11(g); return t.length ? t.reduce((n, x) => n + x, 0) / t.length : 0; })(),
      });
      hourFlows = emptyFlows(); hourIncome = 0; hourOffline = 0; recurringAtHour = recurring();
    }
  }
  return { design: o.design, strategy: o.strategy, seed: o.seed, hours: o.hours, profile: o.profile, firsts, rows, hourly, windows: windows.map((w, i) => ({ from: WINDOWS[i][0], to: WINDOWS[i][1], ...w })), minCash, negSteps, packs: ctx.packs, packCash: ctx.packCash, overlay: st, total, offlineCredited, offlineSettlements, offlineByHour, game: g };
}
export { economy, snapshot };
export type { Flows };
