import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { act, advance, cleaningCost, createGame, leagueEligibility, matchSeconds, matchdayForecast, stadiumCapacity, stadiumPrice, STANDS, ticketRevenue, type Game } from './engine';
import { isFeatureEnabled } from './contracts';
import { simulateSeasonsCarry } from './sim';
import { PAYBACK_CAP_MINUTES, PAYBACK_REASON, formatPlayTime, nextStand, soldOutLine, soldOutRun, stadiumGoal } from '../components/club/stadiumGoal';

// Round 3 L1 (flag club.stadiumGoal): the stadium goal card's numbers against the engine itself.
// 1. Long-run states (manager autopilot, seasons 1/10/25/50/100/200): the card's next stand, price, seats
//    and gain per matchday equal what the engine charges and pays when that stand is bought and the next
//    matchday is played. 2. Honesty: every case the payback cannot be computed shows "—", never a number.

assert.equal(isFeatureEnabled('club.stadiumGoal'), false, 'club.stadiumGoal is OFF by default');
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)), `${what}: ${a} vs ${b}`);
const freeze = <T>(o: T): T => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) freeze(v); } return o; };

/** Buy the card's stand for real (act) on a rich copy, play the next matchday on both copies, compare. */
function verifyAgainstEngine(g: Game, label: string) {
  const v = stadiumGoal(g);
  const json = JSON.stringify(g);
  freeze(JSON.parse(json)); // the model must work on frozen input, too
  assert.deepEqual(stadiumGoal(freeze(JSON.parse(json))), v, `${label}: pure (same view from a frozen copy)`);
  assert.equal(JSON.stringify(g), json, `${label}: stadiumGoal does not write to the game`);
  const f = matchdayForecast({ ...g, campaign: false });
  assert.equal(v.capacity, f.capacity); assert.equal(v.demand, f.demand); assert.equal(v.attendance, f.attendance);
  assert.equal(v.soldOutRun, soldOutRun(g));
  if (!g.stadiumOwned) { assert.equal(v.next, null); assert.equal(v.payback.kind, 'none'); return v; }
  // Next stand = cheapest stand (Stadium screen prices).
  const key = nextStand(g);
  assert.equal(v.next!.key, key);
  assert.equal(v.next!.price, Math.min(...STANDS.map(k => stadiumPrice(g, k))), `${label}: cheapest stand price`);
  const A: Game = { ...JSON.parse(json), cash: v.next!.price * 4 + 1000, campaign: false };
  const r = act(A, { type: 'stadium', key });
  assert.ok(r.game !== A, `${label}: the engine accepts the stand purchase (${r.message})`);
  const B = r.game;
  assert.equal(A.cash - B.cash, v.next!.price, `${label}: engine charges the card's price`);
  assert.equal(stadiumCapacity(B) - stadiumCapacity(A), v.next!.seats, `${label}: engine adds the card's seats`);
  // Expected gain from the engine's income/cost functions on the real post-purchase state.
  const fa = matchdayForecast(A), fb = matchdayForecast(B);
  near(v.perMatchday!, (ticketRevenue(B, fb.attendance) - cleaningCost(B, fb.attendance)) - (ticketRevenue(A, fa.attendance) - cleaningCost(A, fa.attendance)), `${label}: gain from engine functions`);
  assert.equal(v.extraFans, fb.attendance - fa.attendance);
  if (leagueEligibility(g).eligible) {
    // Play the next matchday on both copies: the report's ticket income minus cleaning differs by the card's gain.
    const toMatch = matchSeconds(A) - A.league.matchTimer + 1e-6;
    const ra = advance(A, toMatch).league.reports.at(-1)!, rb = advance(B, toMatch).league.reports.at(-1)!;
    assert.ok(ra && rb && ra.id === rb.id && ra.id !== A.league.reports.at(-1)?.id && ra.attendance === fa.attendance && rb.attendance === fb.attendance, `${label}: the same new matchday played on both, at the forecast crowd`);
    near(v.perMatchday!, (rb.tickets - rb.cleaning) - (ra.tickets - ra.cleaning), `${label}: gain matches the played matchday`);
    near(v.perMinute!, v.perMatchday! / (matchSeconds(g) / 60), `${label}: per minute = per matchday / match interval`);
  }
  if (v.payback.kind === 'minutes') {
    near(v.payback.minutes, v.next!.price / v.perMinute!, `${label}: payback = price / gain per minute`);
    assert.ok(v.payback.minutes > 0 && v.payback.minutes <= PAYBACK_CAP_MINUTES && v.extraFans > 0 && v.league);
  }
  return v;
}

// --- 1. Long-run engine states --------------------------------------------------------------------------------
const t0 = performance.now();
const rows: string[] = [];
let g = createGame(1_700_000_000_000 + 7919);
let at = 1;
for (const target of [1, 10, 25, 50, 100, 200]) {
  if (target > at) { g = simulateSeasonsCarry(g, target - at, 'manager').game; at = g.league.season; }
  const v = verifyAgainstEngine(g, `season ${g.league.season}`);
  rows.push(`s${g.league.season} div ${g.league.division}: cap ${v.capacity}, demand ${v.demand}, ${soldOutLine(v)}; next ${v.next ? `${v.next.key} +${v.next.seats} @ ${Math.round(v.next.price)}` : '—'}, +${v.perMatchday === null ? '—' : v.perMatchday.toFixed(1)}/md, payback ${v.payback.kind === 'minutes' ? formatPlayTime(v.payback.minutes) : `— (${v.payback.reason})`}`);
}
const simMs = performance.now() - t0;

// --- 2. Honesty cases ---------------------------------------------------------------------------------------
const fresh = createGame(0);
{
  const v = stadiumGoal(fresh);
  assert.equal(v.built, false); assert.equal(v.payback.kind, 'none');
  assert.deepEqual(v.payback, { kind: 'none', reason: 'no-stadium' });
  assert.equal(v.perMatchday, null); assert.equal(v.stadiumPrice, fresh.config.prices.stadium);
}
// A built stadium with a richly sold-out ground and a senior XI (from the long run).
const late = g;
assert.ok(late.stadiumOwned && leagueEligibility(late).eligible, 'long run reached league football');
const withFans = (x: Game, fans: number): Game => ({ ...x, fans });
const cap = stadiumCapacity(late), perFan = late.config.fanAttendance;
// seats-not-needed: demand below capacity → more seats add nothing, payback "—".
{
  const v = stadiumGoal(withFans(late, Math.floor((cap - 100) / perFan)));
  assert.ok(v.demand < v.capacity);
  assert.deepEqual(v.payback, { kind: 'none', reason: 'seats-not-needed' }); assert.equal(v.extraFans, 0);
  assert.equal(v.perMatchday, 0, 'no fans, no gain');
}
// Demand exactly at capacity: sold out, but one more stand still adds no fans.
{
  const v = stadiumGoal(withFans(late, Math.ceil(cap / perFan)));
  assert.ok(v.demand >= v.capacity && v.soldOut);
  assert.equal(v.extraFans, 0); assert.deepEqual(v.payback, { kind: 'none', reason: 'seats-not-needed' });
}
// Partial fill: demand only a few fans above capacity → only those count.
{
  const x = withFans(late, Math.ceil((cap + 7) / perFan));
  const v = stadiumGoal(x);
  assert.equal(v.extraFans, v.demand - v.capacity); assert.ok(v.extraFans > 0 && v.extraFans < v.next!.seats);
  verifyAgainstEngine(x, 'partial fill');
}
// No league (fewer than 11 seniors): the gain exists on paper, but no matchdays → payback "—".
{
  const x: Game = { ...withFans(late, Math.ceil(cap * 3 / perFan)), players: late.players.filter(p => p.department !== 4) };
  assert.equal(leagueEligibility(x).eligible, false);
  assert.deepEqual(stadiumGoal(x).payback, { kind: 'none', reason: 'no-league' });
}
// No gain: cleaning costs at least the ticket price (config copy only) → "—".
{
  const x: Game = { ...withFans(late, Math.ceil(cap * 3 / perFan)), config: { ...late.config, cleaningPerSpectator: late.config.ticketPrice * 10 } };
  const v = stadiumGoal(x);
  assert.ok(v.extraFans > 0 && v.perMatchday! <= 0); assert.deepEqual(v.payback, { kind: 'none', reason: 'no-gain' });
}
// Too long: a stand price beyond 100 h of play (very high stand levels) → "—", never a huge number.
{
  const big = 400;
  const x: Game = { ...withFans(late, Math.ceil((cap + 400 * 4 * late.config.standCapacity + 1e6) / perFan)), stadium: { ...late.stadium, north: big, south: big, east: big, west: big } };
  const v = stadiumGoal(x);
  assert.ok(v.extraFans > 0 && v.perMatchday! > 0);
  assert.deepEqual(v.payback, { kind: 'none', reason: 'too-long' });
}
// Missing input: non-finite fans/price → "—" and no income figures.
{
  for (const x of [withFans(late, Number.NaN), { ...late, config: { ...late.config, costGrowth: Number.POSITIVE_INFINITY } } as Game]) {
    const v = stadiumGoal(x);
    assert.equal(v.payback.kind, 'none');
    if (v.payback.kind === 'none') assert.ok(['missing-input', 'seats-not-needed'].includes(v.payback.reason), v.payback.reason);
  }
  const v = stadiumGoal({ ...late, config: { ...late.config, costGrowth: Number.POSITIVE_INFINITY } } as Game);
  assert.deepEqual(v.payback, { kind: 'none', reason: 'missing-input' }); assert.equal(v.perMatchday, null); assert.equal(v.perMinute, null);
}
// A booked campaign is a one-off: the goal uses regular demand.
assert.deepEqual(stadiumGoal({ ...late, campaign: true }), stadiumGoal({ ...late, campaign: false }));
// Sold-out run: trailing reports at capacity only; capped by the engine's 12 kept reports.
{
  const rep = (attendance: number, capacity: number) => ({ ...late.league.reports[0], attendance, capacity });
  const x = (reports: ReturnType<typeof rep>[]): Game => ({ ...late, league: { ...late.league, reports } });
  assert.equal(soldOutRun(x([rep(10, 10), rep(5, 10), rep(10, 10), rep(12, 12)])), 2);
  assert.equal(soldOutRun(x([rep(10, 10), rep(9, 10)])), 0);
  assert.equal(soldOutRun(x([])), 0);
  assert.equal(soldOutRun(x([rep(0, 0)])), 0, 'no seats is not "sold out"');
  assert.match(soldOutLine({ ...stadiumGoal(x([rep(10, 10), rep(10, 10)])) }), /^Sold out the last 2 matchdays$/);
  assert.match(soldOutLine({ ...stadiumGoal(x([rep(10, 10)])) }), /^Sold out the last 1 matchday$/);
}
// Wording: honest phrases carry no misleading number; formatted play time.
for (const [k, s] of Object.entries(PAYBACK_REASON)) assert.ok(k === 'too-long' ? s === 'More than 100 h of play' : !/\d/.test(s), `${k}: ${s}`);
assert.equal(formatPlayTime(0.2), '≈ 1 min'); assert.equal(formatPlayTime(45), '≈ 45 min'); assert.equal(formatPlayTime(200), '≈ 3 h 20 min');
assert.equal(formatPlayTime(120), '≈ 2 h'); assert.equal(formatPlayTime(611), '≈ 10 h');

// --- 3. Flag OFF: the card renders nothing; the Club screens only carry the one slot line ---------------------
{
  const card = readFileSync('components/club/StadiumGoalCard.tsx', 'utf8');
  assert.ok(card.includes("const on = useFeatureFlag('club.stadiumGoal');") && card.includes('return on ? <StadiumGoalBody /> : null;'), 'card is gated by club.stadiumGoal');
  for (const file of ['app/(tabs)/index.tsx', 'components/club/ClubScreenV2.tsx']) {
    const src = readFileSync(file, 'utf8');
    assert.equal(src.split('<StadiumGoalCard />').length - 1, 1, `${file}: exactly one slot line`);
  }
  const model = readFileSync('components/club/stadiumGoal.ts', 'utf8');
  assert.ok(!/\bact\(|\badvance\(|g\.cash\s*[-+]?=|\.stadium\[[^\]]+\]\s*\+\+/.test(model), 'model never acts on the game');
}

console.log(rows.join('\n'));
console.log(`stadium-goal: 6 long-run states verified against the engine (${(simMs / 1000).toFixed(1)} s) + honesty cases + flag-off scan OK`);
