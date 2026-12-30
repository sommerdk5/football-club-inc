import { createGame, economy } from '/home/user/fci-201/artifacts/club-empire/game/engine';
import { simulateSeasonsCarry } from '/home/user/fci-201/artifacts/club-empire/game/sim';
const spend: Record<string, number> = (globalThis as any).__spend = {};
let g = createGame(7); let season = 0; let md = 0; let seenReport = 0;
console.log(`flags=${process.env.EXPO_PUBLIC_FCI_FLAGS ?? ''}`);
console.log('S | div | pr. min: indt. (løbende) | kampdag netto | udgifter (heraf spillerløn) | forbrug pr. min: træning stadion lager faciliteter andet | senior-niveau min-max');
for (const s of [1, 2, 2, 5, 5, 5, 10, 10, 10]) {
  for (const k of Object.keys(spend)) delete spend[k];
  const r = simulateSeasonsCarry(g, s, 'manager'); g = r.game; season += s;
  const mins = s * 60; const e = economy(g);
  const reps = g.league.reports; const mdNet = reps.reduce((n, x) => n + x.net, 0) / Math.max(1, reps.length) / g.config.matchMinutes;
  const sen = g.players.filter(p => p.department === 4).map(p => p.level);
  const sp = (k: string) => ((spend[k] ?? 0) / mins).toFixed(0);
  const other = Object.entries(spend).filter(([k]) => !['upgrade', 'stadium', 'refill', 'buy'].includes(k)).reduce((n, [, v]) => n + v, 0) / mins;
  console.log(`S${season} | ${r.rows.at(-1)!.division} | ${e.income.toFixed(0)} | ${mdNet.toFixed(0)} | ${e.expenses.toFixed(0)} (${e.seniorWages.toFixed(0)}) | ${sp('upgrade')} ${sp('stadium')} ${sp('refill')} ${sp('buy')} ${other.toFixed(0)} | ${sen.length ? Math.min(...sen) + '-' + Math.max(...sen) : '-'}`);
}
