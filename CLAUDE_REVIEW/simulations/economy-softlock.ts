// Worst-case / soft-lock and recovery scenarios. From repo root:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-softlock.ts --bundle --platform=node --outfile=CLAUDE_REVIEW/simulations/economy-out/softlock.cjs --log-level=warning
//   node CLAUDE_REVIEW/simulations/economy-out/softlock.cjs > CLAUDE_REVIEW/simulations/economy-out/softlock.txt
import {
  run, act, advance, economy, count, capacities, leagueEligibility, clubStrength, facilityPrice, emptyFlows, activeAdvance, offlineSettle,
  managerStep, matchSeconds, fmt, type Game,
} from './economy-lib';

const out: string[] = [];
const log = (...a: unknown[]) => { const s = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); out.push(s); console.log(s); };
const clone = (g: Game): Game => JSON.parse(JSON.stringify(g));

const base: Record<string, Game> = {};
// Base states from the manager autopilot, seed 0, at given active hours.
function managerAt(hours: number, seed = 0): Game {
  const k = `${seed}:${hours}`;
  if (!base[k]) base[k] = run({ policy: 'manager', seed, hours, checkpoints: [], profile: 'active' }).game;
  return clone(base[k]);
}
const line = (g: Game) => `div ${g.league.division} cash ${fmt(g.cash)} net/min ${fmt(economy(g).net)} seniors ${count(g, 4)} players ${count(g)}/${capacities(g).total} eligible ${leagueEligibility(g).eligible} str ${clubStrength(g).toFixed(1)}`;

/** Play `hours` with a policy; return first hour cash >= 0 and the end state. */
function playUntil(g: Game, hours: number, mode: 'manager' | 'idle' | 'casual-manager' | 'casual-idle', stopWhen?: (g: Game) => boolean) {
  const f = emptyFlows();
  const step = matchSeconds(g);
  const clock = { now: g.lastSeen };
  let firstPositive: number | null = g.cash >= 0 ? 0 : null;
  let minCash = g.cash;
  for (let s = 1; s <= hours * 12; s++) {
    if (mode.endsWith('manager')) g = managerStep(g, f);
    g = activeAdvance(g, step, f);
    if (mode.startsWith('casual') && s % 3 === 0) g = offlineSettle(g, clock, 5.75 * 3600, f).game; else clock.now += step * 1000;
    minCash = Math.min(minCash, g.cash);
    if (firstPositive === null && g.cash >= 0) firstPositive = s / 12;
    if (stopWhen && stopWhen(g)) return { g, firstPositive, minCash, stoppedAt: s / 12 };
  }
  return { g, firstPositive, minCash, stoppedAt: null as number | null };
}

// ---------------------------------------------------------------------------
log('## S0 Base states (manager, seed 0)');
for (const h of [3, 10, 20, 40, 100]) log(`hour ${h}:`, line(managerAt(h)));

// ---------------------------------------------------------------------------
log('\n## S1 Wage trap: spend ALL cash on coaches + stewards (exponential prices limit this)');
for (const h of [3, 10, 20, 40]) {
  let g = managerAt(h);
  const before = economy(g).net;
  let bought = 0;
  for (let i = 0; i < 500; i++) {
    const a = act(g, { type: 'buy', key: 'coaches' }); const b = act(a.game, { type: 'stadium', key: 'staff' });
    if (a.game === g && b.game === a.game) break;
    bought += (a.game !== g ? 1 : 0) + (b.game !== a.game ? 1 : 0); g = b.game;
  }
  log(`hour ${h}: bought ${bought} coaches/stewards, net/min ${fmt(before)} -> ${fmt(economy(g).net)}, cash ${fmt(g.cash)}`);
}

// ---------------------------------------------------------------------------
log('\n## S2 Downsize lockout: in-debt player taps "Let one go" on coaches until 1 coach remains');
for (const h of [10, 20, 40, 100]) {
  let g = managerAt(h);
  const coaches = g.facilities.coaches;
  let rebuy = 0;
  { let t = clone(g); t.facilities.coaches = 1; for (let c = 1; c < coaches; c++) { rebuy += facilityPrice(t, 'coaches'); t.facilities.coaches++; } }
  for (let i = 0; i < coaches; i++) g = act(g, { type: 'downsize', key: 'coaches' }).game;
  const saved = 0.25 * (coaches - 1);
  log(`hour ${h}: coaches ${coaches}->1 saves ${fmt(saved)}/min; ${line(g)}; rebuy cost ${fmt(rebuy)}; training: "${act(g, { type: 'upgrade', ids: g.players.map(p => p.id), amount: 1 }).message}"`);
  // Can the unchanged autopilot get out of it?  (it buys the limiting facility when over capacity)
  const r = playUntil(clone(g), 30, 'manager', x => leagueEligibility(x).eligible);
  log(`   manager autopilot: league eligible again after ${r.stoppedAt ?? '>30'} h; ${line(r.g)}`);
  // Escape by releasing juniors (free, immediate)
  let e = clone(g); const over = count(e) - capacities(e).total;
  const juniors = e.players.filter(p => p.department < 4).sort((a, b) => a.level - b.level).slice(0, over);
  for (const p of juniors) e = act(e, { type: 'sell', id: p.id }).game;
  log(`   release ${juniors.length} lowest juniors instead: eligible=${leagueEligibility(e).eligible} (${leagueEligibility(e).reason || 'ok'})`);
}

// ---------------------------------------------------------------------------
log('\n## S3 Constructed all-senior club (no fee-paying juniors) - the only way to get negative passive net');
function allSenior(level: number, age: number, division: number, stands: number): Game {
  const g = managerAt(10);
  g.players = g.players.filter(p => p.department === 4).slice(0, 0);
  for (let i = 0; i < 25; i++) g.players.push({ id: 5000 + i, name: `Senior ${i}`, nationality: 'ZZ', department: 4, team: 0, level, age, retiring: false });
  g.nextId = 6000;
  g.league.division = division; g.league.best = Math.min(g.league.best, division);
  g.stadium = { ...g.stadium, north: stands, south: stands, east: stands, west: stands };
  g.facilities = { ...g.facilities, coaches: Math.max(g.facilities.coaches, 5), balls: Math.max(g.facilities.balls, 25), equipment: Math.max(g.facilities.equipment, 25), lockers: Math.max(3, g.facilities.lockers), pitch: Math.max(3, g.facilities.pitch), clubhouse: Math.max(3, g.facilities.clubhouse) };
  g.cash = 0;
  return g;
}
for (const [lvl, age, div, stands] of [[60, 30, 20, 2], [150, 32, 18, 3], [150, 32, 12, 5]] as const) {
  const g = allSenior(lvl, age, div, stands);
  log(`all-senior L${lvl} age${age} div${div}: ${line(g)} seniorWages/min ${fmt(economy(g).seniorWages)}`);
  for (const mode of ['idle', 'casual-idle', 'manager', 'casual-manager'] as const) {
    const r = playUntil(clone(g), 50, mode);
    log(`   ${mode.padEnd(15)} 50h: minCash ${fmt(r.minCash)} end ${line(r.g)}`);
  }
}

// ---------------------------------------------------------------------------
log('\n## S4 Debt recovery mechanism: cash forced to -X at a base state, then play on');
for (const [h, debt] of [[3, -500], [10, -5000], [20, -50000], [40, -1e6]] as const) {
  const g = managerAt(h); g.cash = debt;
  for (const mode of ['manager', 'idle', 'casual-manager'] as const) {
    const r = playUntil(clone(g), 100, mode);
    log(`hour ${h} debt ${fmt(debt)} ${mode.padEnd(15)}: back to >=0 after ${r.firstPositive ?? '>100'} h (min ${fmt(r.minCash)})`);
  }
}

// ---------------------------------------------------------------------------
log('\n## S5 Player stops managing (idle with league running) after N hours');
for (const h of [20, 50, 100]) {
  const g = managerAt(h);
  const r = playUntil(clone(g), 200, 'idle');
  log(`after manager ${h}h then idle 200h: start ${line(g)}`);
  log(`   end ${line(r.g)} minCash ${fmt(r.minCash)}`);
  const back = playUntil(clone(r.g), 100, 'manager', x => x.league.division <= g.league.division);
  log(`   resume manager: back to division ${g.league.division} after ${back.stoppedAt ?? '>100'} h`);
}

// ---------------------------------------------------------------------------
log('\n## S6 Zero players / zero cash rescue');
{
  let g = managerAt(3); g.players = []; g.cash = -10;
  const r = act(g, { type: 'recruit' });
  log(`empty club in debt: recruit -> "${r.message}"; net/min after ${fmt(economy(r.game).net)}`);
}

// ---------------------------------------------------------------------------
log('\n## R Recovery after bad decisions (seeds 0-2; hours lost vs. control on the same seed)');
type Bad = { name: string; at: number; f: (g: Game) => Game };
const bads: Bad[] = [
  { name: 'sell ALL seniors at hour 20', at: 20, f: g => { for (const p of g.players.filter(p => p.department === 4)) g = act(g, { type: 'sell', id: p.id }).game; return g; } },
  { name: 'sell ALL seniors at hour 60', at: 60, f: g => { for (const p of g.players.filter(p => p.department === 4)) g = act(g, { type: 'sell', id: p.id }).game; return g; } },
  { name: 'downsize coaches to 1 at hour 20', at: 20, f: g => { for (let i = 0; i < 400; i++) g = act(g, { type: 'downsize', key: 'coaches' }).game; return g; } },
  { name: 'blow all cash on VIP/marketing/campaign at hour 20', at: 20, f: g => { for (let i = 0; i < 400; i++) { const n = act(act(act(g, { type: 'stadium', key: 'marketing' }).game, { type: 'stadium', key: 'vip' }).game, { type: 'campaign' }).game; if (n === g) break; g = n; } return g; } },
  { name: 'release all juniors at hour 20', at: 20, f: g => { for (const p of g.players.filter(p => p.department < 4)) g = act(g, { type: 'sell', id: p.id }).game; return g; } },
];
for (const b of bads) {
  const res: string[] = [];
  for (const seed of [0, 1, 2]) {
    const g0 = managerAt(b.at, seed);
    const ctrlDivAt: number[] = []; const badDivAt: number[] = [];
    // division checkpoints every 10h
    let c = clone(g0), d = b.f(clone(g0));
    const lost = { cashLost: g0.cash - d.cash };
    let ctrlHit: number | null = null, badHit: number | null = null;
    const goal = Math.max(1, g0.league.division - 3);
    const fc = emptyFlows();
    for (let s = 1; s <= 120 * 12; s++) {
      c = managerStep(c, fc); c = activeAdvance(c, 300, fc);
      d = managerStep(d, fc); d = activeAdvance(d, 300, fc);
      if (ctrlHit === null && c.league.division <= goal) ctrlHit = s / 12;
      if (badHit === null && d.league.division <= goal) badHit = s / 12;
      if (s % 120 === 0) { ctrlDivAt.push(c.league.division); badDivAt.push(d.league.division); }
    }
    res.push(`seed ${seed}: start div ${g0.league.division}; goal div ${goal}: control ${ctrlHit ?? '>120'} h vs bad ${badHit ?? '>120'} h; div every 10h ctrl [${ctrlDivAt}] bad [${badDivAt}]; immediate cash change ${fmt(-lost.cashLost)}`);
  }
  log(`${b.name}:`); for (const r of res) log('   ' + r);
}

import { writeFileSync } from 'node:fs';
writeFileSync('CLAUDE_REVIEW/simulations/economy-out/softlock.txt', out.join('\n') + '\n');
