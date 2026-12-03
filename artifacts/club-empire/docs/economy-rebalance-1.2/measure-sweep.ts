// 1.2 rebalance measurement (docs/economy-rebalance-1.2.md): 6 seeds x 150 seasons, manager autopilot.
// MG/CG env vars override moneyGrowth/costGrowth (MG=1.4 CG=1.45 reproduces the pre-1.2 numbers).
import { advance, createGame, economy, matchSeconds, type Game, type OfflineAccounting } from '../../game/engine';
import { autopilot } from '../../game/sim';
const MG = process.env.MG ? Number(process.env.MG) : undefined, CG = process.env.CG ? Number(process.env.CG) : undefined;
const SEASONS = Number(process.env.SEASONS ?? 150);
const out: Record<string, unknown>[] = [];
for (const seed of [0, 1, 2, 3, 4, 5]) {
  let g: Game = createGame(seed);
  if (MG) g.config.moneyGrowth = MG;
  if (CG) g.config.costGrowth = CG;
  const step = matchSeconds(g);
  let div30: number | undefined; let league: number | null = null, div10: number | null = null, div1Season: number | null = null, div1Hour: number | null = null;
  const perHour: number[] = []; let hourIncome = 0; let stepN = 0; let div1Steps = 0, steps100 = 0, lowest = Infinity;
  while (g.league.season <= SEASONS && stepN < 200000) {
    g = autopilot(g);
    const acc: OfflineAccounting = { income: 0, expenses: 0, recruitmentCost: 0, recruited: 0 };
    const lastId = g.league.reports.at(-1)?.id ?? -1, lastS = g.league.history.at(-1)?.season ?? 0;
    g = advance(g, step, false, acc);
    stepN++;
    let inc = acc.income - acc.expenses;
    for (const r of g.league.reports) if (r.id > lastId) inc += r.net;
    for (const h of g.league.history) if (h.season > lastS) { inc += h.prize; if (h.season === 30) div30 = g.league.division; }
    hourIncome += inc;
    const hour = stepN * step / 3600;
    if (league === null && g.league.reports.length) league = hour;
    if (div10 === null && g.league.best <= 10) div10 = hour;
    if (div1Season === null && g.league.division === 1) { div1Season = g.league.season; div1Hour = hour; }
    if (hour <= 100) { steps100++; if (g.league.division === 1) div1Steps++; }
    lowest = Math.min(lowest, g.cash);
    if (stepN % (3600 / step) === 0) { perHour.push(hourIncome); hourIncome = 0; }
  }
  const plateau = perHour.slice(-20).reduce((a, b) => a + b, 0) / 20;
  out.push({ seed, leagueH: league && +league.toFixed(1), div10H: div10 && +div10.toFixed(1), div1Season, div1H: div1Hour && +div1Hour.toFixed(1), div30, pctDiv1_0to100h: +(100 * div1Steps / steps100).toFixed(0), plateauPerHour: Math.round(plateau), endNet: Math.round(economy(g).net), endCash: Math.round(g.cash), lowestCash: Math.round(lowest) });
}
console.table(out);
console.log(JSON.stringify(out));
