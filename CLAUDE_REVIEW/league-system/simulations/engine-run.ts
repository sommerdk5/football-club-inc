// One simulation run: engine economy + league prototype.
// Usage (repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/engine-run.ts --bundle --platform=node --outfile=/var/tmp/er.cjs
//   node /var/tmp/er.cjs <strategy> <active|sporadic> <seed> <maxMinutes> [rule]
// rule: default | pause | updown2 | allow | cap2 | groups6 | tuned | tunedpause | match08 | match09 | lock (no promotion that leaves a registered team short)
// Writes CLAUDE_REVIEW/league-system/simulations/engine-out/run-<strategy>-<profile>-s<seed>-<rule>.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { run, type StrategyKey, type Profile } from './engine-lib';
import { DEFAULT_LEAGUE_CONFIG, type LeagueConfig } from '../prototype/league';

const [strategy = 'balanced', profile = 'active', seed = '0', minutes = '6000', rule = 'default'] = process.argv.slice(2);
const RULES: Record<string, Partial<LeagueConfig>> = {
  default: {},
  pause: { seniorShortRule: 'pause' },
  updown2: { promote: 2, relegate: 2 },
  allow: { maxClubPerGroup: 4, maxClubPerDivision: 99 },
  cap2: { maxClubPerGroup: 2, maxClubPerDivision: 2 },
  groups6: { teamsPerGroup: 6 },
  lock: {},
  // Recommended tuning: junior top divisions need capped players AND above-average coaching/facilities,
  // and at most 3 league teams (A-C) per department; further teams are training squads.
  tuned: { juniorTop: [3.6, 4.8, 6.0, 7.2], maxLeagueTeamsPerDept: 3 },
  match08: { juniorTop: [3.6, 4.8, 6.0, 7.2], maxLeagueTeamsPerDept: 3, opponentMatch: 0.8 },
  match09: { juniorTop: [3.6, 4.8, 6.0, 7.2], maxLeagueTeamsPerDept: 3, opponentMatch: 0.9 },
  tunedpause: { juniorTop: [3.6, 4.8, 6.0, 7.2], maxLeagueTeamsPerDept: 3, seniorShortRule: 'pause' },
};
if (!RULES[rule]) throw new Error(`unknown rule ${rule}`);
const cfg = { ...DEFAULT_LEAGUE_CONFIG, ...RULES[rule] };
const res = run(strategy as StrategyKey, profile as Profile, Number(seed), Number(minutes), cfg, rule, rule === 'lock');
const dir = 'CLAUDE_REVIEW/league-system/simulations/engine-out';
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/run-${strategy}-${profile}-s${seed}-${rule}.json`, JSON.stringify(res));
const last = res.checkpoints[res.checkpoints.length - 1];
console.log(`${strategy} ${profile} s${seed} ${rule}: ${res.wallSeconds.toFixed(1)}s wall; ${last.minutes} min; teams ${last.teams.filter(t => t.registered).map(t => `${t.name} D${t.division}`).join(', ')}; forfeits ${last.forfeitsByDept}`);
