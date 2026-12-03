import assert from 'node:assert/strict';
import {
  act, advance, capacities, count, createGame, economy, leagueEligibility, parseSave, reconcile, sponsorReady,
  feePayingJuniors, recruitPrice, rescueRecruitAvailable, RESCUE_RECRUIT_COOLDOWN_SECONDS, type Game,
} from './engine';
import { autopilot } from './sim';
import { DEFAULT_CONFIG } from './config';

// Debt safety net (economy review F3, CLAUDE_REVIEW/03-game-economy.md §3.5 / §5B.2):
//  (a) offline settlement never pulls cash below min(0, cash at the start of the absence);
//  (b) a free rescue recruit for clubs that cannot afford a signing and are stuck (in debt,
//      no fee-paying juniors, or a losing passive economy), at most once per 5 active minutes.
// The scenario section reproduces the constructed soft-lock (an all-senior squad left
// to casual play) with fixed seeds and measures how long recovery takes.
//
// Measured with this exact scenario on the engine before the safety net (SOFTLOCK_MAX_DAYS=4000):
//   L60/age 30/D20:  cash day 50 -418,464, day 100 -732,209; cash >= 0 after 647 casual days.
//   L150/age 32/D18: cash day 50 -1,954,033, day 100 -3,818,895; cash >= 0 after 3,020 casual days.
// With the safety net: L60 never goes into debt (offline auto-recruits keep fee income growing);
// L150 reaches -197,607 at day 50 (active minutes only) and is cash-positive with the league
// running again after 9 casual days.

const clone = (g: Game): Game => JSON.parse(JSON.stringify(g));
const MATCH = 300;

// ---------------------------------------------------------------------------
// (a) Offline floor
// ---------------------------------------------------------------------------
{
  const start = 1_700_000_000_000;
  const losing = createGame(start);
  losing.facilities.coaches = 100; // -24.6/min, far more than the 25 starting cash covers
  const r = reconcile(losing, start + 86_400_000);
  assert.equal(r.seconds, 7200);
  assert.equal(r.game.cash, 0, 'offline costs stop at zero for a club that started the absence in credit');
  assert.ok(r.waived > 0, 'waived costs are reported');
  assert.ok(Math.abs(r.amount - (r.income - r.expenses - r.recruitmentCost + r.waived)) < 1e-6, 'settlement adds up including waived costs');
  assert.ok(Math.abs(r.expenses - economy(losing).expenses * 120) < 1e-6, 'operating costs are still reported in full');

  const inDebt = clone(losing); inDebt.cash = -500;
  const d = reconcile(inDebt, start + 86_400_000);
  assert.equal(d.game.cash, -500, 'an existing debt is never deepened offline');
  assert.equal(d.amount, 0);

  const recovering = createGame(start); recovering.cash = -500;
  const up = reconcile(recovering, start + 7_200_000);
  assert.ok(up.amount > 0 && up.waived === 0, 'positive offline income still repays debt');
  assert.ok(Math.abs(up.amount - (up.income - up.expenses - up.recruitmentCost)) < 1e-6);

  // Active play may still go into debt as before.
  const active = advance(losing, 3600);
  assert.ok(active.cash < 0, 'active play can still run a debt');
}

// ---------------------------------------------------------------------------
// (b) Rescue recruit rules
// ---------------------------------------------------------------------------
{
  const healthy = createGame(1);
  assert.equal(rescueRecruitAvailable(healthy), false, 'a normal new club pays for signings');
  assert.equal(recruitPrice(healthy), healthy.config.recruitCost);
  const poorButFine = clone(healthy); poorButFine.cash = 0;
  assert.ok(economy(poorButFine).net > 0 && feePayingJuniors(poorButFine) > 0);
  assert.equal(rescueRecruitAvailable(poorButFine), false, 'fee income covering costs is not stuck');
  const smallDebt = clone(healthy); smallDebt.cash = -1;
  smallDebt.facilities = { ...smallDebt.facilities, coaches: 2, balls: 10, equipment: 10 }; // room for a sixth player
  assert.equal(rescueRecruitAvailable(smallDebt), true, 'a club in debt (purchases blocked) is stuck');

  // Seniors only, in debt: genuinely stuck.
  const stuck = clone(healthy);
  stuck.unlocked = [true, true, true, true, true]; stuck.teams = [1, 1, 1, 1, 1];
  stuck.facilities = { ...stuck.facilities, coaches: 2, balls: 10, equipment: 10, lockers: 5, pitch: 5, clubhouse: 5 };
  stuck.players = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, name: `Senior ${i + 1}`, nationality: 'ZZ', department: 4, team: 0, level: 60, age: 36 }));
  stuck.nextId = 10; stuck.cash = -1000;
  assert.equal(rescueRecruitAvailable(stuck), true);
  assert.equal(recruitPrice(stuck), 0);
  const once = act(stuck, { type: 'recruit' });
  assert.notEqual(once.game, stuck);
  assert.equal(once.game.cash, -1000, 'rescue recruit is free');
  assert.match(once.message, /grassroots/);
  assert.equal(once.game.rescueRecruitAt, stuck.activeSeconds);
  // Still losing money (senior wages) -> another rescue only after the active cooldown.
  assert.ok(economy(once.game).net <= 0);
  assert.equal(act(once.game, { type: 'recruit' }).game, once.game, 'cooldown blocks a second rescue');
  const offline = reconcile(once.game, once.game.lastSeen + 7_200_000).game;
  assert.equal(act(offline, { type: 'recruit' }).game, offline, 'offline time does not advance the cooldown');
  const later = advance(once.game, RESCUE_RECRUIT_COOLDOWN_SECONDS);
  assert.equal(rescueRecruitAvailable(later), true, 'available again after the active cooldown');
  // Capacity is still respected.
  const full = clone(later); full.facilities.coaches = 1;
  assert.ok(count(full) >= capacities(full).total);
  assert.equal(rescueRecruitAvailable(full), false);
  // Affordable signing -> pay as normal.
  const rich = clone(later); rich.cash = 50;
  assert.equal(rescueRecruitAvailable(rich), false);
  assert.equal(act(rich, { type: 'recruit' }).game.cash, 48);
  // Legacy rule kept: an empty club always gets its grassroots recruit.
  const empty = clone(healthy); empty.players = []; empty.cash = 100;
  assert.equal(act(empty, { type: 'recruit' }).game.cash, 100);
  // Saves: the new field is optional and round-trips; old saves without it load.
  assert.deepEqual(parseSave(JSON.stringify(once.game)).rescueRecruitAt, once.game.rescueRecruitAt);
  const old = JSON.parse(JSON.stringify(once.game)); delete old.rescueRecruitAt;
  assert.equal(parseSave(JSON.stringify(old)).rescueRecruitAt, undefined);
  assert.throws(() => parseSave(JSON.stringify({ ...once.game, rescueRecruitAt: -1 })));
}

// ---------------------------------------------------------------------------
// Scenario: the constructed soft-lock (review S3 / softlock2), seeded.
// ---------------------------------------------------------------------------
// One casual day = 4 sessions of 15 active minutes; each ~5h45 absence settles the 2h cap.
function casualDay(g: Game, clock: { now: number }, policy?: (g: Game) => Game) {
  for (let s = 1; s <= 12; s++) {
    if (policy) g = policy(g);
    g = advance(g, MATCH);
    clock.now += MATCH * 1000;
    if (s % 3 === 0) {
      g = { ...g, lastSeen: Math.max(g.lastSeen, clock.now) };
      clock.now += 5.75 * 3600 * 1000;
      g = reconcile(g, clock.now).game;
    }
  }
  return g;
}
type Balance = { moneyGrowth: number; costGrowth: number };
function allSenior(level: number, age: number, division: number, stands: number, balance: Balance): Game {
  let g = createGame(0);
  g.config = { ...g.config, ...balance };
  for (let s = 0; s < 120; s++) { g = autopilot(g); g = advance(g, MATCH); } // 10 active hours of the manager
  g.players = [];
  for (let i = 0; i < 25; i++) g.players.push({ id: 5000 + i, name: `Senior ${i}`, nationality: 'ZZ', department: 4, team: 0, level, age, retiring: false });
  g.nextId = 6000; g.league.division = division;
  g.unlocked = [true, true, true, true, true];
  g.stadium = { ...g.stadium, north: stands, south: stands, east: stands, west: stands };
  g.facilities = { ...g.facilities, coaches: Math.max(g.facilities.coaches, 5), balls: Math.max(g.facilities.balls, 25), equipment: Math.max(g.facilities.equipment, 25), lockers: Math.max(3, g.facilities.lockers), pitch: Math.max(3, g.facilities.pitch), clubhouse: Math.max(3, g.facilities.clubhouse) };
  g.stadiumOwned = true;
  g.cash = 0;
  return g;
}
/** Recovery play: sell the frozen seniors, pause paid auto-recruitment, sign (rescue) players,
 *  claim the sponsor bonus and let the manager autopilot act whenever cash allows. */
function startRescue(g: Game): Game {
  for (const p of g.players.filter(p => p.department === 4)) g = act(g, { type: 'sell', id: p.id }).game;
  if (g.facilities.recruitment > 0 && !g.recruitmentPaused) g = act(g, { type: 'recruitment-toggle' }).game;
  return g;
}
function rescueStep(g: Game): Game {
  if (sponsorReady(g)) g = act(g, { type: 'sponsor' }).game;
  g = act(g, { type: 'recruit' }).game;
  return autopilot(g);
}
const MAX_DAYS = Number(process.env.SOFTLOCK_MAX_DAYS ?? 120);
const results: Record<string, unknown>[] = [];
// The soft-lock was found on the pre-1.2 balance; keep reproducing it there and also run
// the same construction on the current defaults.
const BALANCES: [string, Balance][] = [['pre-1.2', { moneyGrowth: 1.4, costGrowth: 1.45 }], ['current', { moneyGrowth: DEFAULT_CONFIG.moneyGrowth, costGrowth: DEFAULT_CONFIG.costGrowth }]];
for (const [balanceName, balance] of BALANCES)
for (const [level, age, division, stands] of [[60, 30, 20, 2], [150, 32, 18, 3]] as const) {
  const clock = { now: 0 };
  let g = allSenior(level, age, division, stands, balance);
  clock.now = g.lastSeen;
  for (let d = 0; d < 50; d++) g = casualDay(g, clock);
  const after50 = g.cash;
  const stuck = clone(g);
  for (let d = 0; d < 50; d++) g = casualDay(g, clock);
  const after100 = g.cash;
  // Recovery from the 50-day state.
  let r = startRescue(clone(stuck));
  const rclock = { now: r.lastSeen };
  let days: number | null = null, leagueDays: number | null = null;
  for (let d = 1; d <= MAX_DAYS && (days === null || leagueDays === null); d++) {
    r = casualDay(r, rclock, rescueStep);
    if (days === null && r.cash >= 0) days = d;
    if (leagueDays === null && leagueEligibility(r).eligible) leagueDays = d;
  }
  results.push({
    scenario: `${balanceName} L${level} age ${age} D${division}`, cashDay50: Math.round(after50), cashDay100: Math.round(after100),
    netPerMinStuck: +economy(stuck).net.toFixed(2), seniorsStuck: count(stuck, 4), leagueFrozen: !leagueEligibility(stuck).eligible,
    daysToCashPositive: days, daysToLeagueAgain: leagueDays, playersAfter: count(r), netPerMinAfter: +economy(r).net.toFixed(2),
  });
}
console.table(results);
if (process.env.SOFTLOCK_DEBUG) console.log(JSON.stringify(results));
for (const r of results) {
  assert.ok((r.daysToCashPositive as number | null) !== null && (r.daysToCashPositive as number) <= 30,
    `${r.scenario}: soft-lock must recover within 30 casual days (got ${r.daysToCashPositive})`);
  // 50 casual days = 50 x 60 active minutes; offline hours add nothing to a frozen club's debt.
  assert.ok((r.cashDay100 as number) - (r.cashDay50 as number) >= Math.min(0, r.netPerMinStuck as number) * 50 * 60 - 1, `${r.scenario}: unattended debt only grows through active minutes`);
}
console.log('softlock checks passed');
