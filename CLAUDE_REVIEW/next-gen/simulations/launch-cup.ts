// Launch package: cup format study (fast Monte Carlo, no engine run needed).
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/launch-cup.ts
// Field = the owner's banded draw (player + 3 clubs from each of 5 bands of 4 divisions), AI strength = division ladder
// strength (engine formula 1.2 x 1.25^(20-d) x growth 1.6) x U(0.85;1.15). Player strength = ladder of its division x rho.
// Compares the compression exponent gamma (1 = league match formula) and the legacy "offset" draw (plan 03).
import { writeFileSync } from 'node:fs';
import { cupTie } from './launch-lib';
import { mulberry } from './plan-div1-lib';
const B = (d: number) => 1.2 * Math.pow(1.25, 20 - d) * 1.6;
const BANDS: [number, number][] = [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20]];
const N = 20000;
const out: string[] = []; const log = (x = '') => { out.push(x); console.log(x); };
function season(rng: () => number, pd: number, rho: number, gamma: number, format: 'banded' | 'offset') {
  let you = { div: pd, S: B(pd) * rho, you: true };
  if (format === 'offset') {
    // plan 03: one opponent per round from division offsets (+1..+3, 0..+2, -1..+1, -2..0), opponent >= 0.6 x own lifted
    const offs = [[1, 3], [0, 2], [-1, 1], [-2, 0]]; let kills = 0;
    for (let r = 0; r < 4; r++) {
      const d = Math.max(1, Math.min(20, pd + offs[r][0] + Math.floor(rng() * (offs[r][1] - offs[r][0] + 1))));
      const opp = Math.max(B(d), you.S * 0.6 * Math.pow(1.25, pd - d)) * (0.85 + rng() * 0.3);
      const t = cupTie(rng, you.S, opp, gamma); if (!t.aWins) return { rounds: r, kills, title: false };
      if (d < pd && Math.floor((d - 1) / 4) < Math.floor((pd - 1) / 4)) kills++;
    }
    return { rounds: 4, kills, title: true };
  }
  let clubs = [you as any];
  for (const [a, b] of BANDS) for (let i = 0; i < 3; i++) { const d = a + Math.floor(rng() * (b - a + 1)); clubs.push({ div: d, S: Math.max(B(d), you.S * 0.6 * Math.pow(1.25, pd - d)) * (0.85 + rng() * 0.3), you: false }); }
  for (let i = clubs.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [clubs[i], clubs[j]] = [clubs[j], clubs[i]]; }
  let rounds = 0, kills = 0, alive = true;
  for (let r = 0; r < 4; r++) {
    const next = [];
    for (let i = 0; i < clubs.length; i += 2) {
      const a = clubs[i], b = clubs[i + 1]; const t = cupTie(rng, a.S, b.S, gamma); const w = t.aWins ? a : b; next.push(w);
      if ((a.you || b.you)) { if (w.you) { rounds++; const o = a.you ? b : a; if (Math.floor((o.div - 1) / 4) < Math.floor((pd - 1) / 4)) kills++; } else alive = false; }
    }
    clubs = next;
  }
  return { rounds, kills, title: alive && clubs[0].you, winnerDiv: clubs[0].div };
}
log('# Pokalformat – Monte Carlo (launch-cup.ts), 20.000 sæsoner pr. celle');
log('Spillerens styrke = divisionens stigestyrke x rho. Kolonner: spillerens division | P(R16-sejr) | P(semifinale) | P(titel) | sensationer (sejr over højere bånd) pr. sæson | vinderens bånd 1-5 (andel)');
for (const format of ['banded', 'offset'] as const) for (const gamma of [1, 0.5, 0.35, 0.25]) for (const rho of [1.0, 1.3]) {
  log(`\n## Format ${format}, gamma ${gamma}, rho ${rho}`);
  for (const pd of [20, 17, 14, 11, 8, 5, 2, 1]) {
    const rng = mulberry(pd * 1000 + Math.round(gamma * 100) + (format === 'offset' ? 7 : 0) + Math.round(rho * 10));
    let r16 = 0, sf = 0, ti = 0, kills = 0; const wb = [0, 0, 0, 0, 0];
    for (let i = 0; i < N; i++) { const x: any = season(rng, pd, rho, gamma, format); if (x.rounds >= 1) r16++; if (x.rounds >= 2) sf++; if (x.title) ti++; kills += x.kills; if (x.winnerDiv) wb[Math.floor((x.winnerDiv - 1) / 4)]++; }
    log(`Div ${String(pd).padStart(2)} | ${(r16 / N * 100).toFixed(1)} % | ${(sf / N * 100).toFixed(1)} % | ${(ti / N * 100).toFixed(2)} % | ${(kills / N).toFixed(3)} | ${format === 'banded' ? wb.map(x => (x / N * 100).toFixed(0)).join('/') : '-'}`);
  }
}
// Upset table: underdog win probability by division gap (one tie, ladder strengths, no lift).
log('\n## Underdog-sejr i én kamp efter divisionsforskel (stigestyrker, inkl. straffe)');
log('gap | gamma 1 | 0,5 | 0,35 | 0,25');
for (const gap of [1, 2, 4, 8, 12, 16, 19]) {
  const row = [1, 0.5, 0.35, 0.25].map(gm => { const rng = mulberry(gap * 31 + Math.round(gm * 100)); let w = 0; for (let i = 0; i < N; i++) if (cupTie(rng, B(20), B(20 - gap), gm).aWins) w++; return (w / N * 100).toFixed(1) + ' %'; });
  log(`${gap} | ${row.join(' | ')}`);
}
writeFileSync('CLAUDE_REVIEW/next-gen/simulations/out/launch-cup.txt', out.join('\n') + '\n');
