import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import {
  clubCalendar, clubClock, clubSeasonAtMd, clubSeasonOfYouthAt, currentClubSeason, hubSeasonLabel, seasonLabel, PRE_SEASON,
} from './calendar';
import { withWp05Flags } from './calendarFlags';
import { CLK_SECTION, CLK_MAX_CHECKPOINTS, clkCatchUp, clkFilled, fillClk, migrateSave, type ClkFilled } from './save';
import { departmentLeague, teamDetail, topScorers, trophyCabinet } from './league/views';
import { clubWith, json, PERIOD } from './league/testSupport';
import { wp05Views } from './calendarScenario';

// WP05 club calendar: `clk` rev 1 (A-FIX-05), season labels (A-FIX-01-04), calendar list
// (A-UX-50-52). Plan/12 §1.6 tests 1, 2 and 5.

type G = Game & { clk?: unknown };
const ON = ['calendar.clubCalendar', 'fix.matchCounters'] as const;
const clk = (g: G) => g.clk as ClkFilled;

/** Plays `n` youth periods one by one and records, per youth matchday, the club season it was
 *  really played in (senior season of the match just played, else the current club season). */
function playRecorded(g: G, n: number, truth: Map<number, number>): G {
  for (let i = 0; i < n; i++) {
    const md = g.ls!.cal.md, rep = g.league.reports.at(-1)?.id;
    const next = advance(g, PERIOD) as G;
    const played = next.league.reports.at(-1)?.id !== rep;
    for (let m = md; m < next.ls!.cal.md; m++) truth.set(m, played ? next.league.reports.at(-1)!.season : currentClubSeason(next));
    g = next;
  }
  return g;
}

const fresh = (seed: number, seniors = 20): G => {
  const g = clubWith(seed, [20, 25, 25, 30, seniors], { senior: true }) as G;
  return parseSave(json({ ...g, stadiumOwned: false, clk: { rev: 1 } })) as G;
};

withWp05Flags(ON, () => {
  // 1. Backfill is idempotent and bounded; a bare frame is filled on the first advance (also
  //    offline), and offline time changes nothing after that.
  {
    const g = fresh(1);
    assert.deepEqual(g.clk, { rev: 1 }, 'parseSave keeps the section');
    const a = fillClk(g), b = fillClk(g);
    assert.deepEqual(a, b);
    assert.ok(CLK_SECTION.valid(a) && clkFilled(a));
    assert.equal(clkCatchUp(a, g), a, 'catch-up at the same position: same object');
    const off = advance(g, 3 * 3600, true) as G;
    assert.deepEqual(off.clk, a, 'first load fills the frame');
    const off2 = advance(off, 7200, true) as G;
    assert.deepEqual(off2.clk, off.clk, 'offline changes nothing (A-UX-52)');
    assert.equal(off2.ls, off.ls, 'offline plays no matchday');
    assert.ok(json(a).length < 1000, 'section < 1 KB');
  }

  // 2. Exact mapping and checkpoints: pre-season -> senior start -> pause -> restart. Every
  //    youth matchday maps to the club season it was really played in.
  {
    const truth = new Map<number, number>();
    let g = fresh(2);
    g = playRecorded(g, 15, truth);
    assert.equal(currentClubSeason(g), 0, 'pre-season before the senior league plays');
    assert.equal(hubSeasonLabel(g), `${PRE_SEASON} · Youth round 6/10`);
    g = parseSave(json({ ...g, stadiumOwned: true })) as G;
    g = playRecorded(g, 40, truth);
    const seniors = g.players.filter(p => p.department === 4).map(p => p.id).slice(0, 10);
    const away = g.players.filter(p => seniors.includes(p.id));
    g = parseSave(json({ ...g, players: g.players.filter(p => !seniors.includes(p.id)) })) as G;
    g = playRecorded(g, 17, truth);
    g = parseSave(json({ ...g, players: [...g.players, ...away] })) as G;
    g = playRecorded(g, 30, truth);
    const modes = clk(g).cp.map(c => c[3]);
    assert.deepEqual(modes, [0, 1, 0, 1], 'checkpoints: pre-season, start, pause, restart');
    const clock = clubClock(g);
    for (const [m, season] of truth) assert.equal(clubSeasonAtMd(clock, m), season, `youth matchday ${m}`);
    assert.ok(g.ls!.cal.season > g.league.season, `youth key ${g.ls!.cal.season} runs ahead of senior ${g.league.season}`);
    // Youth season -> club season of its last matchday.
    const R = clock.rounds;
    for (let ys = 1; ys < g.ls!.cal.season; ys++) assert.equal(clubSeasonOfYouthAt(clock, ys), truth.get(clock.youthBase + ys * R - 1), `youth season ${ys}`);
    // Reload in the middle changes nothing; the save never grows past the cap.
    const again = advance(parseSave(json(g)) as G, 0) as G;
    assert.deepEqual(again.clk, g.clk);
    // Views: "Season N" is never the youth key.
    const L = g.league.season;
    for (let d = 0; d < 4; d++) { const v = departmentLeague(g, d); if (v) { assert.equal(v.season, L); assert.equal(v.seasonText, `Season ${L} · Youth round ${g.ls!.cal.round + 1}/10`); } }
    for (const t of g.ls!.teams) {
      const v = teamDetail(g, t.id)!;
      assert.equal(v.season, L);
      for (const h of [...v.history, ...v.honours, ...v.events]) assert.ok(h.season <= L, `team ${t.id}: season ${h.season} <= ${L}`);
    }
    const tc = trophyCabinet(g)!;
    for (const s of tc.shelves) for (const it of s.items) for (const n of it.sub.match(/S(\d+)/g) ?? []) assert.ok(Number(n.slice(1)) <= L, it.sub);
    for (const w of topScorers(g)!.winners) assert.ok(w.season <= L);
    // The club calendar: newest first, only played matchdays, one timeline.
    const cal = clubCalendar(g, { limit: 12, youthRounds: 4 });
    assert.ok(cal.length > 0 && cal.every((e, i) => i === 0 || e.at <= cal[i - 1].at), 'sorted on the club timeline');
    assert.ok(cal.some(e => e.type === 'seniorMatchday') && cal.some(e => e.type === 'youthRound'));
    assert.ok(cal.every(e => e.season <= L));
    assert.deepEqual(clubCalendar(g), clubCalendar(parseSave(json(g)) as G), 'derived, deterministic');
  }

  // 3. The cap: many pauses keep at most CLK_MAX_CHECKPOINTS checkpoints, newest kept.
  {
    let g = fresh(3);
    g = parseSave(json({ ...g, stadiumOwned: true })) as G;
    for (let i = 0; i < CLK_MAX_CHECKPOINTS + 5; i++) {
      g = parseSave(json({ ...g, stadiumOwned: i % 2 === 1 })) as G;
      for (let k = 0; k < 2; k++) g = advance(g, PERIOD) as G;
    }
    assert.equal(clk(g).cp.length, CLK_MAX_CHECKPOINTS);
    assert.ok(CLK_SECTION.valid(g.clk));
    assert.ok(json(g.clk).length < 1000, `${json(g.clk).length} bytes < 1 KB`);
  }

  // 4. A corrupt section is quarantined and recreated by the framework, then filled again; the
  //    engine never reads an invalid one (and does not crash on it).
  {
    const g = fresh(4);
    for (const bad of [{ rev: 1, cp: 'x' }, { rev: 1, cp: [[1, 1, 0]] }, { rev: 1, ym: -1 }, { rev: 1, wm: { md: 'a' } }, 7]) {
      assert.equal(CLK_SECTION.valid(bad), false, json(bad));
      const r = migrateSave({ ...g, sch: { id: 'TF1', n: 1, min: 0 }, clk: bad } as unknown as Record<string, unknown>);
      assert.deepEqual(r.applied, ['repair:clk']); assert.deepEqual(r.quarantine, [{ name: 'clk', value: bad }]);
      assert.deepEqual(r.save.clk, { rev: 1 });
      const played = advance(parseSave(json({ ...g, clk: bad, stadiumOwned: true })) as G, PERIOD * 3) as G;
      assert.deepEqual(played.clk, bad, 'invalid section untouched by the engine');
      assert.ok(clkFilled((advance(parseSave(json(r.save)) as G, 0) as G).clk), 'repaired frame is filled');
    }
    assert.deepEqual(migrateSave({ ...g, clk: { rev: 2, x: 1 } } as unknown as Record<string, unknown>).save.clk, { rev: 2, x: 1 }, 'newer rev kept');
  }

  // 5. Round trip new -> RC 1.2.0 -> new. RC 1.2.0 = this engine with every WP05 flag off
  //    (proven byte for byte in calendar-flags-off.check.ts): it keeps `clk` untouched while it
  //    plays. Back in the new build the watermark sees the gap and the counter catches up
  //    exactly (no team was pruned); labels stay within the senior season.
  {
    let g = fresh(5);
    g = parseSave(json({ ...g, stadiumOwned: true })) as G;
    for (let i = 0; i < 20; i++) g = advance(g, PERIOD) as G;
    const before = json(g.clk);
    let rc = withWp05Flags('none', () => { let x = parseSave(json(g)) as G; for (let i = 0; i < 25; i++) x = advance(x, PERIOD) as G; return parseSave(json(x)) as G; });
    assert.equal(json(rc.clk), before, '1.2.0 keeps clk byte-identical');
    let stayed = g;
    for (let i = 0; i < 25; i++) stayed = advance(stayed, PERIOD) as G;
    rc = advance(rc, 0) as G;
    assert.equal(clk(rc).ym, clk(stayed).ym, 'youth counter catches up exactly');
    assert.deepEqual(clk(rc).wm, clk(stayed).wm);
    assert.ok(clk(rc).ym >= JSON.parse(before).ym, 'never decreases');
    const again = advance(rc, 0) as G;
    assert.deepEqual(again.clk, rc.clk, 'idempotent');
    // After the round trip the labels are still senior seasons.
    for (let d = 0; d < 4; d++) { const v = departmentLeague(rc, d); if (v) assert.equal(v.season, rc.league.season); }
  }

  // 6. Long saves without a section (labels from the on-the-fly backfill): "10 h" and "1000 h"
  //    show the senior season, never the youth key (plan/12 §1.1: 13 vs 8, 1201 vs 999).
  {
    let g = fresh(6);
    for (let i = 0; i < 24; i++) g = advance(g, PERIOD) as G;
    g = parseSave(json({ ...g, stadiumOwned: true })) as G;
    for (let i = 0; i < 96; i++) g = advance(g, PERIOD) as G;
    assert.equal(g.ls!.cal.season, 13); assert.equal(g.league.season, 9);
    for (const v of [g, { ...g, clk: undefined } as G]) {
      const text = json(wp05Views(v));
      assert.ok(!/Season 13|S13\b/.test(text), '10 h: youth key 13 never shown as a season');
      assert.equal(departmentLeague(v, 0)!.season, 9);
    }
    const big = { ...g, clk: undefined, league: { ...g.league, season: 999, round: 4 }, ls: { ...g.ls!, cal: { ...g.ls!.cal, season: 1201, round: 3, md: 12003 } } } as G;
    assert.equal(hubSeasonLabel(big), 'Season 999 · Youth round 4/10');
    assert.equal(departmentLeague(big, 0)!.season, 999);
    assert.ok(clubSeasonOfYouthAt(clubClock(big), 1200) <= 999);
    assert.ok(!/Season 1201|S1201\b|Season 1200|S1200\b/.test(json(wp05Views(big))), '1000 h: no youth key');
    assert.equal(seasonLabel(0), PRE_SEASON);
  }
});

console.log('calendar-clk: backfill, checkpoints, exact labels, cap, repair, 1.2.0 round trip, 10 h / 1000 h ok');
