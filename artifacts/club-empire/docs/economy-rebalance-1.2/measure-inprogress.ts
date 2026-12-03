// 1.2 rebalance measurement (docs/economy-rebalance-1.2.md): effect of the 1.2 migration on an in-progress save.
import { createGame, economy, moneyMult, parseSave, stadiumPrice, clubStrength, type Game } from '../../game/engine';
import { simulateSeasonsCarry } from '../../game/sim';
const rows: Record<string, unknown>[] = [];
for (const seed of [0, 2]) {
  let g: Game = createGame(seed);
  g.config.moneyGrowth = 1.4; g.config.costGrowth = 1.45; delete g.balanceRevision; // a pre-1.2 save
  let played = 0;
  for (const at of [10, 25, 50]) {
    g = simulateSeasonsCarry(g, at - played).game; played = at;
    const old = structuredClone(g); old.balanceRevision = 1; // keep old values
    const migrated = parseSave(JSON.stringify(Object.assign(structuredClone(g), { balanceRevision: undefined })));
    const cont = (x: Game) => { const r = simulateSeasonsCarry(x, 20); return { div: r.game.league.division, best: r.game.league.best, minCash: Math.round(Math.min(...r.rows.map(q => q.cash))), net: Math.round(economy(r.game).net), divs: r.rows.map(q => q.division) }; };
    const a = cont(old), b = cont(migrated);
    rows.push({ seed, season: at, div: g.league.division, cash: Math.round(g.cash), str: +clubStrength(g).toFixed(0),
      netOld: Math.round(economy(old).net), netNew: Math.round(economy(migrated).net), multOld: Math.round(moneyMult(old)), multNew: Math.round(moneyMult(migrated)),
      standOld: stadiumPrice(old, 'north'), standNew: stadiumPrice(migrated, 'north'),
      after20Old: `D${a.div} net ${a.net} minCash ${a.minCash}`, after20New: `D${b.div} net ${b.net} minCash ${b.minCash}`,
      d1SeasonsOld: a.divs.filter(d => d === 1).length, d1SeasonsNew: b.divs.filter(d => d === 1).length });
  }
}
console.table(rows);
console.log(JSON.stringify(rows));
