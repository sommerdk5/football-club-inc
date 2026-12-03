// Cash packs vs youth titles: can money buy trophies? node /var/tmp/fci-econ/packs.cjs -> economy-out/packs.md
import { writeFileSync, mkdirSync } from 'node:fs';
import { runStrategy, STRATEGIES, RULES, fmt, type Variant } from './economy-league-lib';

const out = 'CLAUDE_REVIEW/league-system/simulations/economy-out';
mkdirSync(out, { recursive: true });
const cps = [60, 180, 300, 600, 1500, 3000];
const lines = ['| Variant | Strategi | Køb | Seed | Pakke-cash i alt | Første trofæ (min) | A-hold div B/U/T/A ved 1/3/5/10/25/50 t | Ungdomstitler A ved 5/10/25/50 t | Senior div 5/10/25/50 t | Omdømme 10/50 t |', '|---|---|---|---:|---:|---:|---|---|---|---|'];
const rows: any[] = [];
for (const variant of ['main', 'rebalance'] as Variant[]) for (const st of ['youth', 'balanced']) for (const packs of ['none', 'start', 'hourly'] as const) for (const seed of [0, 1, 2]) {
  const r = runStrategy({ strategy: STRATEGIES[st], rule: RULES.proposal, variant, profile: 'active', seed, minutes: 3000, checkpoints: cps, safetyNet: variant === 'rebalance', packs });
  const at = (m: number) => r.checks.find(c => c.minute === m)!;
  rows.push({ variant, st, packs, seed, packCash: r.packCash, firsts: r.firsts, checks: r.checks });
  lines.push(`| ${variant} | ${STRATEGIES[st].label} | ${packs} | ${seed} | ${fmt(r.packCash)} | ${r.firsts.trophy ?? '–'} | ${cps.map(m => at(m).youthDivisionsA.map(x => x ?? '–').join('/')).join(' · ')} | ${[300, 600, 1500, 3000].map(m => at(m).youthTitlesA).join(' / ')} | ${[300, 600, 1500, 3000].map(m => at(m).seniorDivision ?? '–').join(' / ')} | ${[600, 3000].map(m => at(m).reputation.toFixed(0)).join(' / ')} |`);
}
writeFileSync(`${out}/packs.json`, JSON.stringify(rows, null, 1));
writeFileSync(`${out}/packs.md`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
