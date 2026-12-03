// Performance, determinism and RNG isolation for the league prototype.
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/engine-perf.ts --bundle --platform=node --outfile=/var/tmp/perf.cjs && node /var/tmp/perf.cjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { createLeague, playMatchday, rounds, DEFAULT_LEAGUE_CONFIG, NEUTRAL_FACTORS, serializedSize, type ClubSnapshot } from '../prototype/league';
import { createGame, advance } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';
import { run, snapshot } from './engine-lib';

const OUT = 'CLAUDE_REVIEW/league-system/simulations/engine-out';
mkdirSync(OUT, { recursive: true });
const md: string[] = ['# Performance, determinisme og RNG-isolation (engine-perf.ts)', '', `Node ${process.version}, CI-container (V8 med JIT), 4 vCPU.`, ''];

// 1) Matchday cost vs number of club teams (stress: up to 10 teams in each junior department + senior).
md.push('## 1. Pris pr. fælles kampdag (playMatchday) mod antal klubhold', '', '| Klubhold | Grupper | Kampe simuleret pr. kampdag | gns. µs/kampdag (alm.) | gns. µs (sæsonskifte) | maks µs | state-størrelse (JSON, efter 100 sæsoner) |', '|---:|---:|---:|---:|---:|---:|---:|');
const perf: unknown[] = [];
for (const perDept of [1, 3, 6, 10]) {
  const teams: ClubSnapshot['teams'] = [];
  for (let d = 0; d < 4; d++) for (let i = 0; i < perDept; i++) teams.push({ dept: d, index: i, levels: Array(DEFAULT_LEAGUE_CONFIG.format[d] + 3).fill([3, 5, 9, 14][d] - (i % 3)) });
  teams.push({ dept: 4, index: 0, levels: Array(25).fill(60) });
  const snap: ClubSnapshot = { teams, factors: NEUTRAL_FACTORS, seniorLeagueOpen: true };
  const L = createLeague(42);
  for (let i = 0; i < rounds(L.cfg) * 5; i++) playMatchday(L, snap); // warm-up (JIT) + registration
  const normal: number[] = [], boundary: number[] = [];
  for (let s = 0; s < 100; s++) for (let r = 0; r < rounds(L.cfg); r++) {
    const a = process.hrtime.bigint(); playMatchday(L, snap); const us = Number(process.hrtime.bigint() - a) / 1000;
    (r === rounds(L.cfg) - 1 ? boundary : normal).push(us);
  }
  const avg = (x: number[]) => x.reduce((p, c) => p + c, 0) / x.length;
  const row = { clubTeams: teams.length, groups: L.groups.length, matches: L.groups.length * L.cfg.teamsPerGroup / 2, normalUs: avg(normal), boundaryUs: avg(boundary), maxUs: Math.max(...normal, ...boundary), bytes: serializedSize(L) };
  perf.push(row);
  md.push(`| ${row.clubTeams} | ${row.groups} | ${row.matches} | ${row.normalUs.toFixed(1)} | ${row.boundaryUs.toFixed(1)} | ${row.maxUs.toFixed(0)} | ${(row.bytes / 1024).toFixed(1)} KB |`);
}
md.push('');

// 2) History storage growth: historyLimit 40 vs unlimited, 860 seasons (~1000 h).
md.push('## 2. Lagring efter 860 sæsoner (~1.000 aktive timer) med 41 klubhold', '', '| historyLimit | JSON-størrelse |', '|---:|---:|');
const storage: Record<string, number> = {};
for (const limit of [40, 100000]) {
  const L = createLeague(1, { ...DEFAULT_LEAGUE_CONFIG, historyLimit: limit });
  const teams: ClubSnapshot['teams'] = [];
  for (let d = 0; d < 4; d++) for (let i = 0; i < 10; i++) teams.push({ dept: d, index: i, levels: Array(DEFAULT_LEAGUE_CONFIG.format[d]).fill([3, 5, 9, 14][d]) });
  teams.push({ dept: 4, index: 0, levels: Array(11).fill(60) });
  for (let i = 0; i < rounds(L.cfg) * 860; i++) playMatchday(L, { teams, factors: NEUTRAL_FACTORS, seniorLeagueOpen: true });
  storage[limit] = serializedSize(L);
  md.push(`| ${limit === 100000 ? 'ubegrænset' : limit} | ${(serializedSize(L) / 1024).toFixed(0)} KB |`);
}
md.push('');

// 3) Snapshot/allocation cost on a late-game club (taken from a real 100 h run state).
// 4) Determinism: same seed twice -> identical result (excluding wall-clock fields).
const strip = (r: ReturnType<typeof run>) => JSON.stringify(r.checkpoints.map(c => ({ ...c, perf: { ...c.perf, matchdayMsAvg: 0, matchdayMsMax: 0, snapshotMsAvg: 0 } })));
const r1 = run('balanced', 'active', 3, 1500), r2 = run('balanced', 'active', 3, 1500);
const det = strip(r1) === strip(r2);
md.push('## 3. Determinisme', '', `balanced/active/seed 3, 25 t kørt to gange: **${det ? 'identisk' : 'FORSKELLIG'}** output (alle checkpoints, tabeller, events).`, '');

// 5) Isolation: running the league between engine steps must not change the engine state at all.
function engineOnly(withLeague: boolean) {
  let g = createGame(1_700_000_000_000);
  const L = createLeague(0);
  for (let t = 0; t < 600 * 60; t += 60) {
    g = autopilot(g); g = advance(g, 60);
    if (withLeague && (t + 60) % 300 === 0) playMatchday(L, snapshot(g, L, false));
  }
  return JSON.stringify(g);
}
const iso = engineOnly(false) === engineOnly(true);
md.push('## 4. RNG-isolation', '', `600 aktive minutter med sim.ts-autopiloten, med og uden prototype-kampdage hvert 5. minut: engine-state (inkl. g.rng, kasse, spillere, liga) er **${iso ? 'byte-identisk' : 'FORSKELLIG'}**.`, '');

// Snapshot cost
{
  let g = createGame(1_700_000_000_000);
  for (let t = 0; t < 30 * 3600; t += 60) { g = autopilot(g); g = advance(g, 60); }
  const L = createLeague(0);
  const N = 2000, a = process.hrtime.bigint();
  for (let i = 0; i < N; i++) snapshot(g, L, true);
  const us = Number(process.hrtime.bigint() - a) / 1000 / N;
  md.push('## 5. Snapshot (fordeling af spillere på hold + styrkefaktorer)', '', `Klub efter 30 aktive timer (${g.players.length} spillere): **${us.toFixed(1)} µs** pr. snapshot.`, '');
  (perf as unknown[]).push({ snapshotUs: us, players: g.players.length });
}
writeFileSync(`${OUT}/perf.md`, md.join('\n') + '\n');
writeFileSync(`${OUT}/perf.json`, JSON.stringify({ perf, storage, deterministic: det, isolated: iso }));
console.log(md.join('\n'));
