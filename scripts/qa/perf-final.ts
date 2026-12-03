// QA (l1-qa-final) perf probe, adapted from l1-qa perf.ts; run via scripts/qa/run-ts.mjs (Node only, NOT an iPhone measurement).
import { writeFileSync } from 'node:fs';
import { advance, createGame, parseSave, facilityPrice, type Game } from '../game/engine';
import { autopilot } from '../game/sim';
import { playMatchdays } from '../game/league/hook';
import { clubWith, stripLeague, PERIOD } from '../game/league/testSupport';

const json = (v: unknown) => JSON.stringify(v);
const KB = (s: string) => Buffer.byteLength(s, 'utf8') / 1024;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const p95 = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * 0.95)];
function time(fn: () => void, n: number) { for (let i = 0; i < 5; i++) fn(); const xs: number[] = []; for (let i = 0; i < n; i++) { const t = performance.now(); fn(); xs.push(performance.now() - t); } return { med: +median(xs).toFixed(3), p95: +p95(xs).toFixed(3) }; }
const rows: any[] = [];
const saves: Record<string, string> = {};

function measure(label: string, g: Game) {
  const raw = json(g); const rawNo = json(stripLeague(g));
  saves[label] = raw;
  // a tick that does not cross a matchday: move just after the last matchday deadline
  const quiet = advance(g, 1);
  const tick = time(() => advance(quiet, 1), 300);
  const tickNo = time(() => advance(stripLeague(quiet), 1), 300);
  const tickNoOnly = (() => { const q = stripLeague(quiet); return time(() => advance(q, 1), 300); })();
  const md = time(() => playMatchdays(g, 1), 100);
  const cross = (() => { const q = advance(g, 0); return time(() => advance(q, PERIOD), 50); })();
  const crossNo = (() => { const q = stripLeague(g); return time(() => advance(q, PERIOD), 50); })();
  const parse = time(() => parseSave(raw), 30);
  const parseNo = time(() => parseSave(rawNo), 30);
  rows.push({ label, players: g.players.length, youthTeams: g.teams.slice(0, 4).reduce((a, b) => a + b, 0), saveKB: +KB(raw).toFixed(1), lsKB: +KB(json(g.ls)).toFixed(1), saveNoLsKB: +KB(rawNo).toFixed(1),
    tick1s: tick, tick1sNoLeague: tickNoOnly, matchdayLeagueOnly: md, advance300sWithLeague: cross, advance300sNoLeague: crossNo, parseSave: parse, parseSaveNoLeague: parseNo });
  console.log(json(rows[rows.length - 1]));
}

// Typical: manager autopilot from a new club, snapshots at 1 / 100 / 1000 active hours.
{
  let g = createGame(42); let steps = 0;
  for (const h of [1, 100, 1000]) { while (steps < h * 12) { g = advance(autopilot(g), 300); steps++; } measure(`typical manager ${h} h`, g); }
}
// League-rich synthetic (as league-budget), 1000 h
{
  let g = clubWith(91, [30, 45, 45, 60, 25], { senior: true });
  for (let i = 0; i < 12000; i++) g = advance(g, PERIOD);
  measure('league-rich synthetic 1000 h', g);
}
// Stress 40 / 60 youth teams, 12 000 matchdays (no churn)
for (const per of [15, 25]) {
  let g = clubWith(90 + per, [10 * per, 15 * per, 15 * per, 20 * per, 25], { senior: true });
  for (let i = 0; i < 120; i++) g = { ...g, ls: playMatchdays(g, 100) };
  measure(`stress ${per * 4} youth teams 12000 md`, g);
}
// Facility price curve (the "+ Balls" question): price of the next purchase when capacity == players
{
  const curve: any[] = [];
  for (const n of [50, 100, 150, 200, 250, 300, 400, 625, 925]) {
    const g = createGame(1);
    g.facilities = { ...g.facilities, coaches: Math.ceil(n / 5), balls: n, equipment: n, lockers: Math.ceil(n / 10), pitch: Math.ceil(n / 10), clubhouse: Math.ceil(n / 10) };
    curve.push({ players: n, balls: facilityPrice(g, 'balls'), kit: facilityPrice(g, 'equipment'), coaches: facilityPrice(g, 'coaches'), lockers: facilityPrice(g, 'lockers'), pitch: facilityPrice(g, 'pitch') });
  }
  console.log('PRICE', json(curve));
  rows.push({ priceCurve: curve });
}
writeFileSync('/var/tmp/fci-qa-final/data/perf.json', json(rows));
writeFileSync('/var/tmp/fci-qa-final/data/perf-saves.json', json(saves));
