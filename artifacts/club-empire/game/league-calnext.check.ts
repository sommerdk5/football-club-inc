import assert from 'node:assert/strict';
import { advance, leagueEligibility, matchSeconds, parseSave, type Game } from './engine';
import { leaguePeriod, staleDeadline } from './league/hook';
import { clubWith, json, oldBuild } from './league/testSupport';

// analyse-cal-next §4/§5: ONE rule for a youth deadline more than one period in the past
// (staleDeadline), applied on load, after advance()/act() and before leagueStep's catch-up.
// Offline time never plays matches; Senior matchdays and the period are unchanged.

const withNext = (g: Game, next: number): Game => ({ ...g, ls: { ...g.ls!, cal: { ...g.ls!.cal, next } } });
const loadIsNoop = (g: Game, msg: string) => assert.equal(json(parseSave(json(g)).ls), json(g.ls), msg);
const withoutNext = (g: Game) => json({ ...g.ls!, cal: { ...g.ls!.cal, next: 0 } });

// 0. The rule itself, and the period it uses equals the engine's matchSeconds.
{
  const g = clubWith(1, [20, 20, 0, 0, 0]);
  for (const matchMinutes of [0.01, 0.1, 1, 5, 7.5]) {
    const x = { ...g, config: { ...g.config, matchMinutes } };
    assert.equal(leaguePeriod(x), matchSeconds(x), `period for matchMinutes ${matchMinutes}`);
  }
  const p = leaguePeriod(g), now = g.activeSeconds + 5000;
  const l = g.ls!;
  assert.equal(staleDeadline({ ...l, cal: { ...l.cal, next: now - p } }, now, p).cal.next, now - p, 'exactly one period old: kept');
  const fresh = { ...l, cal: { ...l.cal, next: now } };
  assert.equal(staleDeadline(fresh, now, p), fresh, 'not stale: same object');
  const stale = { ...l, cal: { ...l.cal, next: now - p - 1 } };
  const out = staleDeadline(stale, now, p);
  assert.equal(out.cal.next, now + p);
  assert.equal(stale.cal.next, now - p - 1, 'input not mutated');
  assert.equal(withoutNext({ ...g, ls: out }), withoutNext({ ...g, ls: stale }), 'only cal.next changes');
}

// 2. Senior active, deadline 1 s more than a period old: advance(1) moves it to now + period,
//    plays no youth matchday, and loading the result is a no-op.
const senior = (() => {
  const g = clubWith(3, [20, 20, 20, 20, 16], { senior: true });
  assert.ok(leagueEligibility(g).eligible, 'fixture: Senior league active');
  return { ...g, league: { ...g.league, matchTimer: 0 } } as Game;
})();
{
  const p = matchSeconds(senior), now = senior.activeSeconds;
  const g0 = withNext(senior, now - p - 1);
  const g1 = advance(g0, 1);
  assert.equal(g1.ls!.cal.md, g0.ls!.cal.md, 'no youth matchday');
  assert.equal(g1.league.reports.length, g0.league.reports.length, 'no Senior matchday');
  assert.equal(g1.ls!.cal.next, now + 1 + p, 'deadline restarts at now + period');
  loadIsNoop(g1, 'senior active: load after the step is a no-op');
  // Not stale (exactly one period old): untouched, as before.
  const k0 = withNext(senior, now - p + 1);
  const k1 = advance(k0, 1);
  assert.equal(k1.ls, k0.ls, 'a deadline within one period is left alone');
}

// 3. No burst: the same state with the Senior league stopped. Before the fix advance(1) caught
//    up 2 matchdays; now 0, and 300 s later 1 - the same matchdays as a copy reloaded first.
{
  const stopped = { ...senior, stadiumOwned: false } as Game;
  assert.ok(!leagueEligibility(stopped).eligible, 'fixture: Senior league stopped');
  const p = matchSeconds(stopped), now = stopped.activeSeconds;
  const a0 = withNext(stopped, now - p - 1);
  const b0 = parseSave(json(a0));
  assert.equal(b0.ls!.cal.next, now + p, 'reloaded copy: load restarts the deadline');
  const a1 = advance(a0, 1), b1 = advance(b0, 1);
  assert.equal(a1.ls!.cal.md, a0.ls!.cal.md, 'advance(1): 0 matchdays (was 2)');
  assert.equal(b1.ls!.cal.md, a0.ls!.cal.md);
  loadIsNoop(a1, 'senior stopped: load after the step is a no-op');
  const a2 = advance(a1, p), b2 = advance(b1, p);
  assert.equal(a2.ls!.cal.md, a0.ls!.cal.md + 1, '+1 matchday after one period');
  assert.equal(b2.ls!.cal.md, a2.ls!.cal.md, 'same matchdays as the reloaded copy');
  assert.equal(withoutNext(a2), withoutNext(b2), 'same league (deadlines differ by the 1 s step)');
  // Active catch-up inside ONE long step is not dead time: one advance(1260) = 1260 ticks.
  const f0 = clubWith(1, [20, 20, 0, 0, 0]);
  let t = f0; for (let i = 0; i < 1260; i++) t = advance(t, 1);
  const one = advance(f0, 1260);
  assert.equal(one.ls!.cal.md, f0.ls!.cal.md + 4);
  assert.equal(one.ls!.cal.md, t.ls!.cal.md, 'long step = ticks');
}

// 4. Old build for 3 days: load restarts the deadline at now + period, catches nothing up.
{
  const g = clubWith(1, [20, 20, 0, 0, 0]);
  const old = oldBuild.advance(oldBuild.parse(json(g)), 3 * 86_400);
  assert.equal(old.activeSeconds, g.activeSeconds + 3 * 86_400);
  const loaded = parseSave(json(old));
  assert.equal(loaded.ls!.cal.next, loaded.activeSeconds + matchSeconds(loaded));
  assert.equal(loaded.ls!.cal.md, g.ls!.cal.md, 'no matchdays caught up');
  loadIsNoop(loaded, 'old build: second load is a no-op');
  assert.equal(advance(loaded, 1).ls!.cal.md, g.ls!.cal.md, 'and none on the next tick');
}

console.log('league-calnext: one stale-deadline rule on load / after steps / before catch-up; no burst; old build 3 days ok');
