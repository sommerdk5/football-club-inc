import assert from 'node:assert/strict';
import { CLOCK_TOLERANCE_MS, createGame, MAX_CLOCK_DEBT_SECONDS, MAX_OFFLINE_SECONDS, parseSave, reconcile, type Game } from './engine';
import { saveCheckpoint } from './saveCheckpoint';
import { gameNow, refreshGameClock, SERVER_TIME_TOLERANCE_MS } from '../components/gameClock';

// Clock policy regressions: a single forward jump must not poison later
// sessions, clock games must not pay more than the old high-water policy, and
// one-second server time resolution must not look like a clock change.

const start = 1_700_000_000_000;
const HOUR = 3600_000, DAY = 24 * HOUR;
/** One app session: settle at `now`, then write a checkpoint and reload it. */
function visit(g: Game, now: number) {
  const r = reconcile(g, now);
  return { r, game: parseSave(JSON.stringify(saveCheckpoint(r.game, now))) };
}

async function main() {
  // 1. Device clock set a year ahead once (or a wrong clock while offline), then fixed.
  {
    let g = createGame(start);
    const ahead = visit(g, start + 365 * DAY);
    assert.equal(ahead.r.seconds, MAX_OFFLINE_SECONDS, 'the jump itself is capped like any absence');
    g = ahead.game;
    let credited = 0, warnings = 0;
    for (let day = 1; day <= 30; day++) {
      const v = visit(g, start + day * DAY);
      credited += v.r.seconds;
      if (v.r.clockChanged) warnings++;
      g = v.game;
    }
    assert.equal(warnings, 1, 'the "clock moved backwards" notice is shown once, not on every launch');
    // Day 1 detects the rollback; day 2 re-lives the bounded debt; every later day pays normally.
    assert.ok(credited >= 28 * MAX_OFFLINE_SECONDS, `offline progress resumes (credited ${credited}s)`);
    assert.ok(g.lastSeen <= start + 30 * DAY, 'lastSeen is no longer stuck in the future');
    assert.equal(g.clockDebtSeconds, 0);
  }

  // 2. Rollback within a day of the furthest time seen still cannot replay an interval.
  {
    const g = createGame(start);
    const first = reconcile(g, start + 10 * HOUR);
    const back = reconcile(first.game, start + 5 * HOUR);
    assert.equal(back.clockChanged, true);
    assert.equal(back.seconds, 0);
    assert.equal(reconcile(back.game, start + 10 * HOUR).seconds, 0, 'forward again over a paid interval pays nothing');
    assert.equal(reconcile(back.game, start + 10 * HOUR + 600_000).seconds, 600, 'only genuinely new time pays');
    // Saving/reloading in between changes nothing.
    const reloaded = parseSave(JSON.stringify(saveCheckpoint(back.game, start + 5 * HOUR)));
    assert.equal(reconcile(reloaded, start + 10 * HOUR).seconds, 0);
  }

  // 3. Exploit bound (fuzz): while every reading stays within MAX_CLOCK_DEBT of the
  // furthest time seen, total pay never exceeds what the old high-water policy
  // allowed (furthest time minus start), and each settlement stays capped.
  {
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    for (let run = 0; run < 200; run++) {
      let g = createGame(start), high = start, paid = 0;
      for (let step = 0; step < 60; step++) {
        const now = Math.round(Math.max(start, high - rnd() * MAX_CLOCK_DEBT_SECONDS * 1000) + rnd() * 6 * HOUR);
        const r = reconcile(g, now);
        assert.ok(r.seconds <= MAX_OFFLINE_SECONDS);
        paid += r.seconds;
        high = Math.max(high, now);
        assert.ok(paid * 1000 <= high - start + 1e-6, `run ${run} step ${step}: paid ${paid}s > high-water ${(high - start) / 1000}s`);
        g = rnd() < 0.3 ? parseSave(JSON.stringify(saveCheckpoint(r.game, now))) : r.game;
      }
    }
    // Arbitrary back-and-forth: never more than one capped settlement per reconcile, debt stays bounded.
    let g = createGame(start);
    for (let i = 0; i < 2000; i++) {
      const r = reconcile(g, start + Math.round((rnd() - 0.3) * 400 * DAY));
      assert.ok(r.seconds >= 0 && r.seconds <= MAX_OFFLINE_SECONDS);
      assert.ok(r.game.clockDebtSeconds >= 0 && r.game.clockDebtSeconds <= MAX_CLOCK_DEBT_SECONDS);
      g = parseSave(JSON.stringify(r.game));
    }
  }

  // 4. Saves poisoned by an older build (lastSeen far in the future) heal on the next load.
  {
    const poisoned = JSON.parse(JSON.stringify(createGame(start)));
    poisoned.lastSeen = start + 300 * DAY;
    delete poisoned.clockDebtSeconds;
    let g = parseSave(JSON.stringify(poisoned));
    assert.equal(g.clockDebtSeconds, 0);
    const v1 = visit(g, start);
    assert.equal(v1.r.clockChanged, true);
    g = v1.game;
    assert.equal(visit(g, start + 2 * DAY).r.seconds, MAX_OFFLINE_SECONDS);
  }

  // 5. Sub-tolerance differences (server Date resolution) are not a clock change.
  {
    const g = createGame(start);
    const r = reconcile(g, start - (CLOCK_TOLERANCE_MS - 1));
    assert.equal(r.clockChanged, false);
    assert.equal(r.seconds, 0);
    assert.equal(r.game.lastSeen, start, 'lastSeen never moves backwards for rounding');
    assert.equal(r.game.clockDebtSeconds, 0);
    assert.equal(reconcile(g, start - CLOCK_TOLERANCE_MS - 1).clockChanged, true);
    assert.equal(reconcile(g, Number.NaN).clockChanged, true);
    assert.equal(reconcile(g, Number.NaN).game.lastSeen, start);
  }

  // 6. The real gameClock with a whole-second Date header: a short interruption
  // (save at gameNow(), refresh again a moment later) never reads as backwards.
  const realFetch = globalThis.fetch;
  const realDomain = process.env.EXPO_PUBLIC_DOMAIN;
  try {
    process.env.EXPO_PUBLIC_DOMAIN = 'time-test.invalid';
    const header = new Date(start).toUTCString();
    globalThis.fetch = async () => new Response('{}', { headers: { date: header } });
    assert.equal(await refreshGameClock(), 'server');
    await new Promise((resolve) => setTimeout(resolve, 300));
    const saved = saveCheckpoint(createGame(start), gameNow());
    assert.ok(saved.lastSeen > start, 'fixture: the running clock moved past the header second');
    assert.equal(await refreshGameClock(), 'server');
    assert.ok(gameNow() >= saved.lastSeen, 'the running clock is kept within the tolerance');
    assert.equal(reconcile(saved, gameNow()).clockChanged, false);
    // A server reading far behind (a device clock that was wrong) is still adopted.
    globalThis.fetch = async () => new Response('{}', { headers: { date: new Date(start - 10 * SERVER_TIME_TOLERANCE_MS).toUTCString() } });
    await refreshGameClock();
    assert.ok(Math.abs(gameNow() - (start - 10 * SERVER_TIME_TOLERANCE_MS)) < 1000);
  } finally {
    globalThis.fetch = realFetch;
    if (realDomain === undefined) delete process.env.EXPO_PUBLIC_DOMAIN;
    else process.env.EXPO_PUBLIC_DOMAIN = realDomain;
  }

  console.log('Clock checks passed: forward jump heals with one notice, no replay within the debt window, high-water pay bound (fuzz), poisoned legacy saves heal, second-resolution tolerance.');
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
