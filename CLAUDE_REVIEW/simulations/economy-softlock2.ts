// Follow-up: is the constructed debt spiral (S3, casual-idle) recoverable with the best possible play? From repo root:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-softlock2.ts --bundle --platform=node --outfile=CLAUDE_REVIEW/simulations/economy-out/softlock2.cjs --log-level=warning
//   node CLAUDE_REVIEW/simulations/economy-out/softlock2.cjs
import { writeFileSync } from 'node:fs';
import { run, act, economy, count, capacities, leagueEligibility, emptyFlows, activeAdvance, offlineSettle, managerStep, fmt, calculateCashShopReward, CASH_SHOP_PACKS, type Game } from './economy-lib';

const out: string[] = [];
const log = (s: string) => { out.push(s); console.log(s); };
const clone = (g: Game): Game => JSON.parse(JSON.stringify(g));
const line = (g: Game) => `div ${g.league.division} cash ${fmt(g.cash)} net/min ${economy(g).net.toFixed(2)} seniors ${count(g, 4)} (ages ${g.players.filter(p => p.department === 4).map(p => p.age).join(',')}) players ${count(g)}/${capacities(g).total} eligible ${leagueEligibility(g).eligible} season ${g.league.season}`;

function allSenior(level: number, age: number, division: number, stands: number): Game {
  const g = run({ policy: 'manager', seed: 0, hours: 10, checkpoints: [], profile: 'active' }).game;
  g.players = [];
  for (let i = 0; i < 25; i++) g.players.push({ id: 5000 + i, name: `Senior ${i}`, nationality: 'ZZ', department: 4, team: 0, level, age, retiring: false });
  g.nextId = 6000; g.league.division = division;
  g.stadium = { ...g.stadium, north: stands, south: stands, east: stands, west: stands };
  g.facilities = { ...g.facilities, coaches: Math.max(g.facilities.coaches, 5), balls: Math.max(g.facilities.balls, 25), equipment: Math.max(g.facilities.equipment, 25), lockers: Math.max(3, g.facilities.lockers), pitch: Math.max(3, g.facilities.pitch), clubhouse: Math.max(3, g.facilities.clubhouse) };
  g.cash = 0;
  return g;
}
function casualIdle(g: Game, hours: number) {
  const f = emptyFlows(); const clock = { now: g.lastSeen };
  for (let s = 1; s <= hours * 12; s++) { g = activeAdvance(g, 300, f); if (s % 3 === 0) g = offlineSettle(g, clock, 5.75 * 3600, f).game; else clock.now += 300_000; }
  return g;
}
/** Best-effort rescue: sell every senior, cut every optional cost, pause recruitment, rescue-recruit, claim sponsor; casual days. */
function rescue(g: Game, maxHours: number, keepSeniors = false) {
  if (!keepSeniors) for (const p of g.players.filter(p => p.department === 4)) g = act(g, { type: 'sell', id: p.id }).game;
  for (let i = 0; i < 200; i++) { g = act(g, { type: 'downsize', key: 'coaches' }).game; g = act(g, { type: 'downsize', key: 'staff' }).game; g = act(g, { type: 'downsize', key: 'marketing' }).game; }
  if (!g.recruitmentPaused && g.facilities.recruitment > 0) g = act(g, { type: 'recruitment-toggle' }).game;
  if (g.players.length === 0) g = act(g, { type: 'recruit' }).game;
  const f = emptyFlows(); const clock = { now: g.lastSeen };
  log(`   after rescue actions: ${line(g)}`);
  for (let s = 1; s <= maxHours * 12; s++) {
    g = act(g, { type: 'sponsor' }).game;
    g = managerStep(g, f); // autopilot spends only when cash >= 0
    g = activeAdvance(g, 300, f);
    if (s % 3 === 0) g = offlineSettle(g, clock, 5.75 * 3600, f).game; else clock.now += 300_000;
    if (g.cash >= 0) return { hours: s / 12, g };
  }
  return { hours: null, g };
}
for (const [lvl, age, div, stands] of [[60, 30, 20, 2], [150, 32, 18, 3]] as const) {
  const start = allSenior(lvl, age, div, stands);
  const stuck = casualIdle(clone(start), 50);
  log(`\nall-senior L${lvl} age ${age} div ${div} after 50h casual-idle: ${line(stuck)}`);
  const frozen = casualIdle(clone(stuck), 50);
  log(`   +50h more casual-idle (league frozen, seniors never age/retire): ${line(frozen)}`);
  const r = rescue(clone(stuck), 2000);
  log(`   best rescue within 2000 active h (=2000 casual days): ${r.hours ?? 'NOT recovered'}; ${line(r.g)}`);
  const debt = -stuck.cash;
  const rate = economy(r.g).net;
  log(`   steady net after rescue ${rate.toFixed(2)}/min (active) -> ~${fmt(debt / Math.max(0.01, rate) / 60)} active hours, or ~${fmt(debt / Math.max(0.01, rate) / 60 / 9)} casual days (1h active + 8h offline/day) to clear ${fmt(debt)}`);
  const pack = calculateCashShopReward(CASH_SHOP_PACKS[4].identifier, -10)!.cashAmount;
  log(`   real-money escape: Empire pack at floor rate = ${pack} -> ${Math.ceil(debt / pack)} Empire purchases`);
}
writeFileSync('CLAUDE_REVIEW/simulations/economy-out/softlock2.txt', out.join('\n') + '\n');
