// QA (l1-qa-final): engine.check balance sweep widened to N seeds (default 48): first Division 1
// season within 30 manager seasons. Usage: run-ts.mjs <wt> sweep48.ts [--payouts on|off] [n]
import { createGame } from '../game/engine';
import { simulateSeasons } from '../game/sim';
const n = Number(process.argv[2] ?? 48);
const rows = [] as { seed: number; top: number | null; div30: number; minCash: number }[];
for (let seed = 0; seed < n; seed++) {
  const run = simulateSeasons(createGame(seed), 30, 'manager');
  rows.push({ seed, top: run.find(r => r.division === 1)?.season ?? null, div30: run[29].division, minCash: Math.round(Math.min(...run.map(r => r.cash))) });
}
const first6 = rows.slice(0, 6).filter(r => r.top !== null).length;
console.log(JSON.stringify({ n, reached: rows.filter(r => r.top !== null).length, first6, rows }));
