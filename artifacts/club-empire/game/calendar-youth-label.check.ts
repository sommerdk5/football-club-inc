// Round 3 D5 (flag calendar.youthSeasonLabel, requires calendar.clubCalendar): "Season N" stays the
// senior season; the League hub header and the youth department league card add the youth season
// ("Season 8 · Youth season 13 · Round 4/10", A-FIX-02 wording). Display only.
// Upgrade paths: the RC 1.2.0 Build A test saves (buildASaves, pinned by sha256 in tests/save/corpus.ts)
// and a TF-A-shaped save (written by this build with save.partASections + the TF-A calendar flags,
// i.e. with `sch`/`clk`) load through the real loadSave and show BOTH numbers exactly as stored;
// no history is lost and computing a label writes nothing.
import assert from 'node:assert/strict';
import { buildASaves } from '../../../tests/save/corpus';
import { FakeStorage, START } from '../../../tests/save/harness';
import { advance, type Game } from './engine';
import { currentClubSeason, hubSeasonLabel, seasonLabel, seniorStarted } from './calendar';
import { withWp05Flags, withYouthSeasonLabel, youthSeasonLabelOn } from './calendarFlags';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { departmentLeague } from './league/views';
import { LS_REV } from './league/types';
import { PERIOD } from './league/testSupport';
import { loadSave, SAVE_KEY } from './savePersistence';
import { SCHEMA_KEY } from './save/schema';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const TFA_ON = ['calendar.clubCalendar', 'fix.matchCounters', 'fix.lastMatchCredit'] as const;
const R = 10;

ok(FLAG_REGISTRY['calendar.youthSeasonLabel'].requiresFlags.includes('calendar.clubCalendar'), 'flag requires calendar.clubCalendar');
ok(withWp05Flags('none', () => withYouthSeasonLabel(true, youthSeasonLabelOn)) === false, 'OFF while calendar.clubCalendar is OFF');
ok(withWp05Flags(TFA_ON, () => youthSeasonLabelOn()) === false, 'default (no build list): OFF');

type Snapshot = { senior: number; youth: number | null; round: number | null; history: unknown; arc: unknown; tro: unknown; rec: unknown };
const snap = (g: any): Snapshot => {
  const ls = g.ls && g.ls.rev === LS_REV ? g.ls : null;
  return { senior: g.league.season, youth: ls ? ls.cal.season : null, round: ls ? ls.cal.round : null, history: g.league.history, arc: ls?.arc, tro: ls?.arc?.tro, rec: ls?.rec };
};

/** Asserts the labels of a loaded game against the stored numbers; returns how many had a league. */
function checkLabels(id: string, g: Game, stored: Snapshot): number {
  const before = JSON.stringify(g);
  eq(snap(g).history, stored.history, `${id}: senior season history kept`);
  eq(snap(g).arc, stored.arc, `${id}: youth archive (trophies, seasons) kept`);
  eq(snap(g).rec, stored.rec, `${id}: record book kept`);
  ok(g.league.season === stored.senior, `${id}: senior season ${g.league.season} = stored ${stored.senior}`);
  const head = seasonLabel(currentClubSeason(g));
  ok(head === (seniorStarted(g) ? `Season ${stored.senior}` : 'Pre-season'), `${id}: "Season N" is the senior season`);
  const on = withWp05Flags(TFA_ON, () => withYouthSeasonLabel(true, () => ({ hub: hubSeasonLabel(g), depts: [0, 1, 2, 3].map(d => departmentLeague(g, d)?.seasonText) })));
  const off = withWp05Flags(TFA_ON, () => withYouthSeasonLabel(false, () => ({ hub: hubSeasonLabel(g), depts: [0, 1, 2, 3].map(d => departmentLeague(g, d)?.seasonText) })));
  if (stored.youth === null) {
    ok(on.hub === head && off.hub === head, `${id}: no league, no youth part`);
    return 0;
  }
  const round = `${Math.min(stored.round! + 1, R)}/${R}`;
  ok(on.hub === `${head} · Youth season ${stored.youth} · Round ${round}`, `${id}: ON hub "${on.hub}"`);
  ok(off.hub === `${head} · Youth round ${round}`, `${id}: OFF hub unchanged "${off.hub}"`);
  for (const [d, t] of on.depts.entries()) if (t !== undefined) ok(t === `${head} · Youth season ${stored.youth} · Round ${round}`, `${id}: dept ${d} ON "${t}"`);
  for (const [d, t] of off.depts.entries()) if (t !== undefined) ok(t === `${head} · Youth round ${round}`, `${id}: dept ${d} OFF unchanged "${t}"`);
  ok(on.hub.length <= off.hub.length + 'Youth season 9999 · '.length, `${id}: compact (adds only "Youth season N")`);
  ok(JSON.stringify(g) === before, `${id}: computing labels changes nothing`);
  return 1;
}

const load = async (raw: string, id: string) => {
  const r = await loadSave(new FakeStorage([[SAVE_KEY, raw]]), START, () => {}, { framework: true });
  assert.equal(r.kind, 'loaded', `${id}: loads`);
  return (r as { game: Game }).game;
};

// 1. RC 1.2.0 test saves -> this build (save.partASections ON, as TF-B/production).
let rcWithLeague = 0, tfaWithLeague = 0;
for (const c of buildASaves()) {
  const raw = JSON.parse(c.raw);
  const stored = snap(raw);
  const g = await load(c.raw, c.id);
  rcWithLeague += checkLabels(`rc120 ${c.id}`, g, stored);

  // 2. TF-A-shaped save: written by this build under the TF-A flag set (framework sections, clk
  //    maintained), played on a little, stored, then loaded again with the label ON.
  const played = withWp05Flags(TFA_ON, () => { let x = g; for (let i = 0; i < 14; i++) x = advance(x, PERIOD); return x; });
  const tfaRaw = JSON.stringify(played);
  const tfa = JSON.parse(tfaRaw);
  ok(SCHEMA_KEY in tfa, `${c.id}: TF-A-shaped save carries the schema section`);
  const tfaStored = snap(tfa);
  if (stored.youth !== null) ok(tfaStored.youth! >= stored.youth && tfaStored.senior >= stored.senior, `${c.id}: play only moves the clocks forward`);
  tfaWithLeague += checkLabels(`tf-a-shaped ${c.id}`, await load(tfaRaw, `tf-a ${c.id}`), tfaStored);
}
ok(rcWithLeague >= 3 && tfaWithLeague >= 3, `league saves covered (rc120 ${rcWithLeague}, tf-a-shaped ${tfaWithLeague})`);

// 3. Pre-season and big numbers: the youth season is shown as stored, never renumbered.
{
  const g = await load(buildASaves().find(c => JSON.parse(c.raw).ls)!.raw, 'synthetic');
  const pre = { ...g, league: { ...g.league, season: 1, round: 0, history: [] } } as Game;
  ok(withWp05Flags(TFA_ON, () => withYouthSeasonLabel(true, () => hubSeasonLabel(pre))).startsWith(`Pre-season · Youth season ${g.ls!.cal.season} · Round `), 'pre-season: "Pre-season · Youth season N · Round x/10"');
  const big = { ...g, league: { ...g.league, season: 999 }, ls: { ...g.ls!, cal: { ...g.ls!.cal, season: 1234, round: 9 } } } as Game;
  ok(withWp05Flags(TFA_ON, () => withYouthSeasonLabel(true, () => hubSeasonLabel(big))) === 'Season 999 · Youth season 1234 · Round 10/10', 'big numbers');
}

console.log(`calendar-youth-label checks passed (${n} assertions; rc120 league saves ${rcWithLeague}, tf-a-shaped ${tfaWithLeague})`);
