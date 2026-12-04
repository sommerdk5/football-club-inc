// Sensitivity: E1 wage-budget share 0.4 (default) vs 0.5, for E1 alone, rings+E1 and all four+E1 (manager, 500 t, seeds 0–2).
// Usage (repo root): TSX=<path to tsx cli.mjs> node CLAUDE_REVIEW/next-gen/simulations/plan-mech-sens.mjs  -> out/plan-mech-sens.txt
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const TSX = process.env.TSX ?? '/home/user/fci-rc120/node_modules/.pnpm/tsx@4.23.15/node_modules/tsx/dist/cli.mjs';
const E1 = { k: 50, growth: 1.08, capShare: 0.5, enforce: true };
const RINGS = { rings: { base: 2e4, growth: 1.9, max: 12, capacityGain: 0.15 }, upkeep: { perMatch: 0.00005, scaled: true }, jarShare: 0.3 };
const V = {
  E1: { ng: { guards: true, name: 'E1-50', wageBudget: E1 } },
  ringsE1: { ng: { guards: true, name: 'ringsE1-50', ...RINGS, wageBudget: E1 } },
  allE1: { ng: { guards: true, name: 'allE1-50', ...RINGS, wageBudget: E1 } },
};
const jobs = []; for (const m of Object.keys(V)) for (const seed of [0, 1, 2]) jobs.push([m, seed]);
const res = []; let i = 0;
const worker = () => new Promise(done => { const next = () => { if (i >= jobs.length) return done(); const [m, seed] = jobs[i++]; let buf = '';
  const c = spawn('node', [TSX, '--tsconfig', join(here, 'tsconfig.json'), join(here, 'plan-mech-run.ts'), m, 'manager', String(seed), '500', 'active'], { env: { ...process.env, PM_OVERRIDE: JSON.stringify(V[m]) }, stdio: ['ignore', 'pipe', 'inherit'] });
  c.stdout.on('data', d => buf += d); c.on('exit', () => { const l = buf.split('\n').find(x => x.startsWith('@@')); if (l) res.push(JSON.parse(l.slice(2))); console.log(m, seed); next(); }); }; next(); });
await Promise.all([worker(), worker(), worker(), worker()]);
const med = a => { a = a.filter(Number.isFinite).sort((x, y) => x - y); const k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; };
const L = ['# Følsomhed: lønbudget 50 % af ME (i stedet for 40 %), manager 500 t, seeds 0–2', '| Variant | Div 1 (t) median (pr. seed) | Div 1-andel t200–500 (pr. seed) | Styrke t500 | Brutto/t t500 | Kasse t500 | Trin i gæld |', '|---|---|---|---|---|---|---|'];
for (const m of Object.keys(V)) { const rs = res.filter(r => r.mech === m).sort((a, b) => a.seed - b.seed);
  L.push(`| ${m} @50 % | ${med(rs.map(r => r.firsts.div1 ?? NaN)).toFixed(1)} (${rs.map(r => r.firsts.div1?.toFixed(1) ?? '–').join('/')}) | ${(med(rs.map(r => r.div1Share['200-500'])) * 100).toFixed(0)} % (${rs.map(r => (r.div1Share['200-500'] * 100).toFixed(0)).join('/')}) | ${med(rs.map(r => r.cp[500].str)).toFixed(0)} | ${(med(rs.map(r => r.cp[500].gross)) / 1e6).toFixed(1)} mio | ${(med(rs.map(r => r.cp[500].cash)) / 1e6).toFixed(1)} mio | ${Math.max(...rs.map(r => r.negSteps))} |`); }
writeFileSync(join(here, 'out', 'plan-mech-sens.txt'), L.join('\n') + '\n'); console.log(L.join('\n'));
