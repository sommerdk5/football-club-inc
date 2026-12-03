// D2 (doc 14 §6): is the balance-sweep drop (Division 1 reached by 3 -> 2 of seeds 0-5) a
// player-experience regression or an autopilot artefact? Same engine and loop as
// sim.ts simulateSeasons('manager'), with hooks. Per seed and variant: first Division 1 season
// within SEASONS Senior seasons (null = not reached) and the division at the end.
//
// Variants (all in one process; LEAGUE_CONFIG.milestonePayouts is switched per run):
//   off      payouts off (the pre-L1 economy; byte-identical to integration-candidate, QA §3)
//   on       payouts on (the shipped config)
//   blind    payouts on, but the autopilot never SEES the milestone cash: before each decision
//            the paid 'ls.*' rewards are taken out of cash and put back afterwards. Same rules,
//            same payouts; only the bot's reaction is removed.
//   gift15   payouts OFF, +$15 at minute 5 from nowhere (not the league): a control for
//            "any small early cash perturbation" (same size and time as kickoff + youth-win)
//   gift1    payouts OFF, +$1 at minute 5: the smallest perturbation
//   giftA@M  payouts OFF, +$A at active minute M (more no-op perturbations: the chaos band)
// Autopilot strategies: manager (sim.ts autopilot every match step, 40 actions), slow (every
// 3rd step), frugal (at most 5 actions per step).
//
// Run: node CLAUDE_REVIEW/league-system/simulations-core/run.mjs payout-sweep.ts [seeds] [seasons] [strategy] [variants]
import { advance, createGame, matchSeconds, type Game } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';
import { LEAGUE_CONFIG } from '../../../artifacts/club-empire/game/league';

const [seedsArg = '48', seasonsArg = '30', strategy = 'manager', variantsArg = 'off,on,blind,gift15,gift1'] = process.argv.slice(2);
const SEEDS = Number(seedsArg), SEASONS = Number(seasonsArg);
const cfg = LEAGUE_CONFIG as { milestonePayouts: boolean; milestones: readonly { key: string; reward: number }[] };
const reward = new Map(cfg.milestones.map(m => [m.key, m.reward]));
const paidOf = (g: Game) => g.claimed.reduce((n, k) => n + (reward.get(k) ?? 0), 0);

type Row = { seed: number; top: number | null; div: number; paidAt: number[]; minCash: number };
function run(seed: number, variant: string): Row {
  cfg.milestonePayouts = variant === 'on' || variant === 'blind';
  let g = createGame(seed);
  const start = g.league.season, step = matchSeconds(g);
  const limit = SEASONS * Math.max(1, g.config.matchesPerSeason) + 2000;
  let top: number | null = null, guard = 0, k = 0, active = 0, gifted = false, minCash = Infinity;
  const paidAt: number[] = [];
  // giftA or giftA@M: +$A at active minute M (default 5), payouts off.
  const gm = /^gift(\d+)(?:@(\d+))?$/.exec(variant);
  const gift = gm ? { amount: Number(gm[1]), at: Number(gm[2] ?? 5) } : null;
  const pilot = (x: Game) => {
    const n = strategy === 'frugal' ? 5 : 40;
    if (strategy === 'slow' && k % 3 !== 0) return x;
    if (variant !== 'blind') return autopilot(x, n);
    const hidden = paidOf(x);
    const y = autopilot({ ...x, cash: x.cash - hidden }, n);
    return { ...y, cash: y.cash + hidden };
  };
  while (g.league.season - start < SEASONS && guard++ < limit) {
    g = pilot(g); k++;
    const before = paidOf(g);
    g = advance(g, step); active += step;
    if (paidOf(g) > before) paidAt.push(Math.round(active / 60));
    if (!gifted && gift && active >= gift.at * 60) { g = { ...g, cash: g.cash + gift.amount }; gifted = true; }
    const h = g.league.history[g.league.history.length - 1];
    if (h && top === null && h.division === 1) top = h.season;
    if (h) minCash = Math.min(minCash, g.cash);
  }
  return { seed, top, div: g.league.division, paidAt, minCash: Math.round(minCash) };
}

const t0 = Date.now();
for (const v of variantsArg.split(',')) {
  const rows: Row[] = [];
  for (let seed = 0; seed < SEEDS; seed++) rows.push(run(seed, v));
  const reached = rows.filter(r => r.top !== null);
  const tops = reached.map(r => r.top!).sort((a, b) => a - b);
  console.log(JSON.stringify({ strategy, variant: v, seeds: SEEDS, seasons: SEASONS, reached: reached.length, first6: rows.slice(0, 6).filter(r => r.top !== null).length,
    medianTop: tops.length ? tops[Math.floor(tops.length / 2)] : null, meanDiv: +(rows.reduce((n, r) => n + r.div, 0) / rows.length).toFixed(3),
    rows: rows.map(r => [r.seed, r.top, r.div, r.minCash]), wallSeconds: Math.round((Date.now() - t0) / 1000) }));
}
