// Usage (from repo root):
//   esbuild CLAUDE_REVIEW/league-system/simulations/economy-strategies.ts --bundle --platform=node --outfile=/var/tmp/fci-econ/strategies.cjs
//   node /var/tmp/fci-econ/strategies.cjs <strategy> <rule> <main|rebalance> <active|sporadic> <seed> <hours> [safety=0|1] [youth=1|0]
// Writes CLAUDE_REVIEW/league-system/simulations/economy-out/strat-<strategy>-<rule>-<variant>-<profile>-s<seed>[-net][-noyouth].json
import { writeFileSync, mkdirSync } from 'node:fs';
import { runStrategy, STRATEGIES, RULES, CHECKPOINTS_MIN, type Variant, type Profile } from './economy-league-lib';

const [strategy = 'balanced', rule = 'proposal', variant = 'main', profile = 'active', seedS = '0', hoursS = '100', safeS = '0', youthS = '1'] = process.argv.slice(2);
const minutes = Number(hoursS) * 60;
const t0 = Date.now();
const r = runStrategy({ strategy: STRATEGIES[strategy], rule: RULES[rule], variant: variant as Variant, profile: profile as Profile, seed: Number(seedS), minutes, checkpoints: CHECKPOINTS_MIN.filter(m => m <= minutes), safetyNet: safeS === '1', youthLeagues: youthS !== '0' });
const out = 'CLAUDE_REVIEW/league-system/simulations/economy-out';
mkdirSync(out, { recursive: true });
const file = `${out}/strat-${strategy}-${rule}-${variant}-${profile}-s${seedS}${safeS === '1' ? '-net' : ''}${youthS === '0' ? '-noyouth' : ''}.json`;
const teams = r.league.teams.map(t => ({ dept: t.dept, idx: t.idx, division: t.division, best: t.bestDivision, active: t.active, seasons: t.seasons, titles: t.titles, promotions: t.promotions, relegations: t.relegations, forfeits: t.forfeits, w: t.w, d: t.d, l: t.l }));
writeFileSync(file, JSON.stringify({ strategy, rule, variant, profile, seed: Number(seedS), hours: Number(hoursS), safety: safeS === '1', youth: youthS !== '0', ms: Date.now() - t0, firsts: r.firsts, milestones: r.league.milestones, checks: r.checks, teams }, null, 1));
console.log(file, `${Date.now() - t0} ms`);
