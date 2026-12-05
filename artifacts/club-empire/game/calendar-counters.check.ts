import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import { clubHistorySeasons, seniorMatchesPlayed, youthMatchesPlayed } from './calendar';
import { withWp05Flags } from './calendarFlags';
import { clkCatchUp, fillClk, rcMatchesTotal, teamPlayed, youthPlayedTotal, type ClkFilled } from './save';
import { teamDetail, trophyCabinet } from './league/views';
import { clubWith, json, PERIOD } from './league/testSupport';

// WP05 counters (A-FIX-10-13). Plan/12 §1.6 test 4.

type G = Game & { clk?: unknown };
const ym = (g: G) => (g.clk as ClkFilled).ym;
const rcYouth = (g: G) => g.ls!.teams.reduce((n, t) => n + t.tot[0] + t.tot[1] + t.tot[2], 0);

// 1. A-FIX-10: senior counter = (season - 1) x matchesPerSeason + round, not limited by the
//    120-season history ring (RC: history.length x 12 + round stands still).
{
  const g = clubWith(1, [20, 25, 25, 30, 20], { senior: true }) as G;
  const history = Array.from({ length: 120 }, (_, i) => ({ season: 880 + i, division: 1, position: 1, promoted: false, relegated: false, prize: 0 }));
  const old = { ...g, league: { ...g.league, season: 1000, round: 3, history } } as G;
  old.clk = fillClk(old); // the cabinet uses the corrected counters only with a filled section (R1)
  assert.equal(seniorMatchesPlayed(old), 999 * 12 + 3);
  const on = withWp05Flags(['fix.matchCounters'], () => trophyCabinet(old)!);
  const off = withWp05Flags('none', () => trophyCabinet(old)!);
  assert.equal(on.matches - off.matches, 999 * 12 + 3 - (120 * 12 + 3), '1000 h: ~11 988 senior matches, not ~1 440');
  assert.equal(on.seasons, 999, 'A-FIX-13: club history = finished senior seasons');
  const bare = withWp05Flags(['fix.matchCounters'], () => trophyCabinet({ ...old, clk: undefined } as G)!);
  assert.deepEqual([bare.matches, bare.seasons, bare.badges], [off.matches, off.seasons, off.badges], 'R1: no clk -> exact RC formulas');
  const senior = g.ls!.teams.find(t => t.d === 4)!;
  assert.equal(withWp05Flags(['fix.matchCounters'], () => teamDetail(old, senior.id)!.totals.played), 999 * 12 + 3);
  assert.equal(withWp05Flags('none', () => teamDetail(old, senior.id)!.totals.played), 120 * 12 + 3, 'flag off: RC value');
}

withWp05Flags(['fix.matchCounters'], () => {
  // 2. A-FIX-11 fuzz: 2000 matchdays with team churn (slots up and down, pruneDissolved drops
  //    old teams): the permanent counter never decreases and equals the played matches added
  //    matchday by matchday; the RC sum over today's teams does decrease.
  {
    let g = parseSave(json({ ...clubWith(2, [40, 45, 45, 45, 0]), clk: { rev: 1 } })) as G;
    let seed = 12345;
    const rnd = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
    let last = -1, added = 0, rcDropped = false, pruned = 0;
    g = advance(g, 0) as G;
    const start = ym(g);
    for (let md = 0; md < 2000; md++) {
      if (md % 15 === 0) {
        // Squads shrink and grow: slots follow (engine organizeTeams), old teams are dissolved.
        const teams = [...g.teams];
        let players = [...g.players], nextId = g.nextId;
        for (let d = 0; d < 4; d++) {
          const k = 1 + rnd(3), size = g.config.teamSize[d];
          const dept = players.filter(p => p.department === d).sort((a, b) => b.level - a.level || a.id - b.id);
          const keep = new Set(dept.slice(0, k * size).map(p => p.id));
          players = players.filter(p => p.department !== d || keep.has(p.id));
          for (let i = dept.length; i < k * size; i++) players.push({ ...dept[0], id: nextId, name: `Recruit ${nextId++}` });
          teams[d] = k;
        }
        g = { ...g, teams, players, nextId } as G;
      }
      const before = g.ls!, rcBefore = rcYouth(g);
      g = advance(g, PERIOD) as G;
      const ids = new Set(g.ls!.teams.map(t => t.id));
      if (before.teams.some(t => !ids.has(t.id))) pruned++;
      if (rcYouth(g) < rcBefore) rcDropped = true;
      const prev = new Map(before.teams.map(t => [t.id, teamPlayed(t)]));
      for (const t of g.ls!.teams) added += teamPlayed(t) - (prev.get(t.id) ?? 0);
      assert.ok(ym(g) >= last, `matchday ${md}: counter never decreases`);
      last = ym(g);
      assert.ok(ym(g) >= youthPlayedTotal(g.ls!), 'never below today\'s teams');
    }
    assert.equal(g.ls!.cal.md, 2000);
    assert.ok(pruned > 0 && rcDropped, `fuzz really pruned teams (${pruned}) and the RC sum fell`);
    assert.equal(ym(g) - start, added, 'counter = played matches added, exactly');
    assert.equal(youthMatchesPlayed(g), ym(g));
  }

  // 3. A-FIX-12: walkovers are results (table, W/L, points) but not played matches.
  {
    let g = parseSave(json({ ...clubWith(3, [20, 25, 25, 30, 0]), clk: { rev: 1 } })) as G;
    for (let i = 0; i < 4; i++) g = advance(g, PERIOD) as G;
    // Children can no longer field their format: the next matches are walkovers conceded.
    g = parseSave(json({ ...g, players: g.players.filter(p => p.department !== 0 || p.id % 5 === 0) })) as G;
    const t0 = g.ls!.teams.find(t => t.d === 0 && t.x === undefined)!;
    const before = { ...t0, tot: [...t0.tot], fo: [...t0.fo] }, count0 = ym(g);
    const others = g.ls!.teams.filter(t => t.id !== t0.id).reduce((n, t) => n + teamPlayed(t), 0);
    g = advance(g, PERIOD) as G;
    const t1 = g.ls!.teams.find(t => t.id === t0.id)!;
    assert.equal(t1.fo[0], before.fo[0] + 1, 'walkover conceded');
    assert.equal(t1.tot[2], before.tot[2] + 1, 'counts as a defeat in the table');
    assert.equal(teamPlayed(t1), teamPlayed(before), 'but not as a played match');
    const othersAfter = g.ls!.teams.filter(t => t.id !== t0.id).reduce((n, t) => n + teamPlayed(t), 0);
    assert.equal(ym(g) - count0, othersAfter - others, 'club counter grows by played matches only');
    const v = teamDetail(g, t0.id)!;
    assert.equal(v.totals.played, teamPlayed(t1));
    assert.equal(v.totals.walkovers, t1.fo[0] + t1.fo[1]);
    assert.equal(v.totals.w + v.totals.d + v.totals.l, v.totals.played + v.totals.walkovers!, 'W/D/L keep the walkovers');
  }

  // 4. A-FIX-13: "Club history" counts senior seasons; a tier reached under the old rule (youth
  //    seasons) stays reached; nothing is paid (badges carry no money).
  {
    const g = parseSave(json({ ...clubWith(4, [20, 25, 25, 30, 20], { senior: true }), clk: { rev: 1 } })) as G;
    const old = { ...g, league: { ...g.league, season: 9 }, ls: { ...g.ls!, arc: { ...g.ls!.arc, seasons: 30 } } } as G;
    const filled = advance(old, 0) as G;
    assert.equal((filled.clk as ClkFilled).hs, 30, 'old value kept at the backfill');
    const badge = trophyCabinet(filled)!.badges.find(b => b.key === 'seasons')!;
    assert.equal(badge.value, 8, 'value = finished senior seasons');
    assert.equal(clubHistorySeasons(filled), 8);
    assert.equal(badge.tier, 2, 'tier 25 reached with 30 youth seasons stays reached');
    const rc = withWp05Flags('none', () => advance(old, 0));
    assert.equal(filled.cash, rc.cash, 'no extra payout');
    assert.deepEqual(filled.claimed, rc.claimed, 'milestone flags exactly as in RC');
    const off = withWp05Flags('none', () => trophyCabinet(filled)!.badges.find(b => b.key === 'seasons')!);
    assert.equal(off.value, 30, 'flag off: RC value');
  }
});

// 5. Review R1 probe: counter flags ON but no `clk` (save.partASections off / not integrated):
//    the same 2000-matchday churn. The cabinet's counter is then exactly the RC value on every
//    matchday (whatever drops RC has, WP05 adds none); with a `clk` it never drops.
function churn(withClk: boolean, onStep: (g: G) => void) {
  let g = parseSave(json({ ...clubWith(2, [40, 45, 45, 45, 0]), ...(withClk ? { clk: { rev: 1 } } : {}) })) as G;
  let seed = 12345;
  const rnd = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
  for (let md = 0; md < 2000; md++) {
    if (md % 15 === 0) {
      const teams = [...g.teams];
      let players = [...g.players], nextId = g.nextId;
      for (let d = 0; d < 4; d++) {
        const k = 1 + rnd(3), size = g.config.teamSize[d];
        const dept = players.filter(p => p.department === d).sort((a, b) => b.level - a.level || a.id - b.id);
        const keep = new Set(dept.slice(0, k * size).map(p => p.id));
        players = players.filter(p => p.department !== d || keep.has(p.id));
        for (let i = dept.length; i < k * size; i++) players.push({ ...dept[0], id: nextId, name: `Recruit ${nextId++}` });
        teams[d] = k;
      }
      g = { ...g, teams, players, nextId } as G;
    }
    g = withWp05Flags(['calendar.clubCalendar', 'fix.matchCounters'], () => advance(g, PERIOD)) as G;
    onStep(g);
  }
}
{
  let rcDrops = 0, last = -1, steps = 0;
  churn(false, g => {
    if (steps++ % 4 !== 0) return; // the cabinet is a full view: sample every 4th matchday
    const on = withWp05Flags(['fix.matchCounters'], () => trophyCabinet(g)!.matches);
    const rc = withWp05Flags('none', () => trophyCabinet(g)!.matches);
    assert.equal(on, rc, 'no clk: exact RC value');
    if (rc < last) rcDrops++;
    last = rc;
  });
  assert.ok(rcDrops > 0, `probe really churns (RC value dropped ${rcDrops} times)`);
  let prev = -1, drops = 0;
  churn(true, g => {
    const v = withWp05Flags(['fix.matchCounters'], () => (steps++ % 4 === 0 ? trophyCabinet(g)!.matches : -2));
    if (v === -2) return;
    if (v < prev) drops++;
    prev = v;
  });
  assert.equal(drops, 0, 'with clk the matches counter never drops');
}

// 6. Review R2: catch-up after play elsewhere with FEWER played matches on today's teams than at
//    the mark (1.2.0 pruned teams): the counter stays, it never goes down.
{
  const g = parseSave(json({ ...clubWith(5, [20, 25, 25, 30, 0]), clk: { rev: 1 } })) as G;
  const played = withWp05Flags(['fix.matchCounters'], () => { let x = advance(g, 0) as G; for (let i = 0; i < 30; i++) x = advance(x, PERIOD) as G; return x; });
  const c = played.clk as ClkFilled;
  assert.ok(c.ym > 0);
  const pruned = { ...played, ls: { ...played.ls!, cal: { ...played.ls!.cal, md: played.ls!.cal.md + 5 }, teams: played.ls!.teams.slice(0, 1) } } as G;
  assert.ok(youthPlayedTotal(pruned.ls!) < c.yb, 'today\'s teams played less than at the mark');
  const up = clkCatchUp(c, pruned);
  assert.equal(up.ym, c.ym, 'ym unchanged (Math.max(0, ...))');
  assert.equal(up.yb, youthPlayedTotal(pruned.ls!));
}

// 7. Review R3 (coordinator decision): "Matchday regular" never drops a tier when walkovers stop
//    counting; no payout.
{
  const g = parseSave(json({ ...clubWith(6, [20, 25, 25, 30, 0]), clk: { rev: 1 } })) as G;
  // 150 results, 120 of them walkovers: RC counts 150, the corrected counter 30.
  const t = g.ls!.teams.find(x => x.d === 0)!;
  const ls = { ...g.ls!, teams: g.ls!.teams.map(x => (x.id === t.id ? { ...x, tot: [90, 0, 60, 300, 300] as typeof x.tot, fo: [60, 60] as typeof x.fo } : x)) };
  const old = { ...g, ls } as G;
  const rcBadge = withWp05Flags('none', () => trophyCabinet(old)!.badges.find(b => b.key === 'matches')!);
  assert.equal(rcBadge.tier, 1, 'tier 1 (100 matches) reached under RC counting');
  const filled = withWp05Flags(['fix.matchCounters'], () => advance(old, 0)) as G;
  assert.equal((filled.clk as ClkFilled).hm, rcMatchesTotal(old));
  const on = withWp05Flags(['fix.matchCounters'], () => trophyCabinet(filled)!);
  const badge = on.badges.find(b => b.key === 'matches')!;
  assert.ok(badge.value < 100, `corrected value ${badge.value} is below the tier`);
  assert.equal(badge.tier, rcBadge.tier, 'tier kept');
  const rc = withWp05Flags('none', () => advance(old, 0));
  assert.equal(filled.cash, rc.cash, 'no payout'); assert.deepEqual(filled.claimed, rc.claimed);
  // A filled section written before `hm` existed gets it on the next catch-up (once).
  const noHm = { ...(filled.clk as ClkFilled) }; delete noHm.hm;
  const fixed = clkCatchUp(noHm, filled);
  assert.equal(fixed.hm, rcMatchesTotal(filled)); assert.equal(clkCatchUp(fixed, filled), fixed);
}

console.log('calendar-counters: senior formula, 2000-matchday fuzz (never decreases), walkovers, club history ok');
