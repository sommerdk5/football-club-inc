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
import { currentClubSeason, hubSeasonLabel, hubSeasonLabels, seasonLabel, seniorStarted } from './calendar';
import { KICKER_LETTER_SPACING, linesNeeded } from '../components/headerFit';
import { KICKER_MAX_LINES, pickSeasonKicker, seasonKickerA11y } from '../components/seasonKicker';
import { LEAGUE_NAMES } from './league/config';
import { formatLabel } from './league/views';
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
  const shortOn = withWp05Flags(TFA_ON, () => withYouthSeasonLabel(true, () => ({ hub: hubSeasonLabels(g).short, depts: [0, 1, 2, 3].map(d => departmentLeague(g, d)?.seasonTextShort) })));
  const shortOff = withWp05Flags(TFA_ON, () => withYouthSeasonLabel(false, () => ({ labels: hubSeasonLabels(g), depts: [0, 1, 2, 3].map(d => departmentLeague(g, d)) })));
  ok(shortOn.hub === `${head} · Y${stored.youth} · Round ${round}`, `${id}: short hub "${shortOn.hub}" (owner decision 6 "Y31" form)`);
  for (const [d, t] of shortOn.depts.entries()) if (t !== undefined) ok(t === `${head} · Y${stored.youth} · Round ${round}`, `${id}: dept ${d} short "${t}"`);
  ok(shortOff.labels.short === shortOff.labels.full, `${id}: OFF has no short form`);
  for (const v of shortOff.depts) if (v) ok(v.seasonTextShort === v.seasonText, `${id}: OFF dept short = full`);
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

// 4. Review R2 + visual finding I-2 (71ff7f0): the season kicker stays within 2 lines with the
//    youth season label ON. Header-fit width estimate, Inter Bold 12 pt (fs(11) with the 12 pt
//    floor) and 1.3× (Dynamic Type cap), letter-spacing 1.6; text rooms for 320 / 375 / 430 pt
//    windows (hub: card text column beside the kick-off ring; department card). Order of fallbacks:
//    prefix + full, prefix + short ("Y13"), then (hub only) the short label without "MATCHDAY n · ".
{
  const lines = (t: string, size: number, room: number) => linesNeeded(t, size, room, KICKER_LETTER_SPACING);
  const cases = [
    { senior: 8, youth: 13, round: 0 }, { senior: 0, youth: 1, round: 0 }, { senior: 44, youth: 61, round: 3 }, { senior: 44, youth: 613, round: 9 },
  ].map(w => {
    const head = w.senior > 0 ? `Season ${w.senior}` : 'Pre-season', r = `Round ${w.round + 1}/10`;
    return { full: `${head} · Youth season ${w.youth} · ${r}`, short: `${head} · Y${w.youth} · ${r}`, off: `${head} · Youth round ${w.round + 1}/10` };
  });
  const hub = ['MATCHDAY 1 · ', 'MATCHDAY 121 · ', 'MATCHDAY 1234 · '];
  const depts = LEAGUE_NAMES.slice(0, 4).map((l, d) => `${l.toUpperCase()} · ${formatLabel(d)} · `);
  let dropped = 0;
  for (const width of [320, 375, 430]) {
    for (const scale of [1, 1.3]) {
      const size = 12 * scale;
      for (const labels of cases) {
        for (const [isHub, prefixes] of [[true, hub], [false, depts]] as const) {
          const room = width - (isHub ? 156 : 74); // hub: scroll 2×14 + card 2×14 + border 2 + ring 84 + gap 14
          for (const prefix of prefixes) {
            const fallbacks = isHub ? [''] : [`${prefix.split(' · ')[0]} · `, ''];
            const text = pickSeasonKicker(prefix, labels, room, size, KICKER_LETTER_SPACING, fallbacks);
            const full = `${prefix}${labels.full.toUpperCase()}`, short = `${prefix}${labels.short.toUpperCase()}`;
            const tries = [full, short, ...fallbacks.map(f => `${f}${labels.short.toUpperCase()}`), `${fallbacks[fallbacks.length - 1]}${labels.short.toUpperCase().replace(/ · ROUND \d+\/\d+$/, '')}`];
            const at = `${width} pt ×${scale} "${prefix}${labels.full}"`;
            const want = tries.find(t => lines(t, size, room) <= KICKER_MAX_LINES) ?? tries[tries.length - 1];
            const bare = tries[2];
            ok(text === want, `${at}: first form that fits in 2 lines (got "${text}")`);
            ok(lines(text, size, room) <= KICKER_MAX_LINES, `${at}: at most ${KICKER_MAX_LINES} lines ("${text}" needs ${lines(text, size, room)})`);
            if (isHub && !text.startsWith('MATCHDAY')) dropped++;
          }
        }
      }
    }
  }
  ok(dropped > 0, 'the matchday prefix is dropped where needed (320 pt)');
  // The finding itself: "MATCHDAY 121 · SEASON 8 · Y13 · ROUND 1/10" needs 3 lines at 320 pt.
  {
    const labels = { full: 'Season 8 · Youth season 13 · Round 1/10', short: 'Season 8 · Y13 · Round 1/10' };
    for (const scale of [1, 1.3]) {
      const t = pickSeasonKicker('MATCHDAY 121 · ', labels, 320 - 156, 12 * scale, KICKER_LETTER_SPACING, ['']);
      ok(!t.startsWith('MATCHDAY') && t.startsWith('SEASON 8 · Y13') && lines(t, 12 * scale, 320 - 156) <= 2, `I-2 at 320 pt ×${scale}: "${t}"`);
    }
    ok(seasonKickerA11y('Matchday 121 · ', labels) === 'Matchday 121 · Season 8 · Youth season 13 · Round 1/10', 'I-2: VoiceOver still reads matchday and the full label');
    ok(pickSeasonKicker('MATCHDAY 121 · ', labels, 430 - 156, 12, KICKER_LETTER_SPACING, ['']).startsWith('MATCHDAY 121 · '), 'wide screens keep the matchday');
  }
  const worstFull = 'Season 44 · Youth season 613 · Round 10/10';
  const labels = { full: worstFull, short: 'Season 44 · Y613 · Round 10/10' };
  ok(pickSeasonKicker('MATCHDAY 3 · ', { full: 'Season 2 · Youth round 1/10', short: 'Season 2 · Youth round 1/10' }, 10, 12) === 'MATCHDAY 3 · SEASON 2 · YOUTH ROUND 1/10', 'no short form: the text as before, whatever the width');
  ok(seasonKickerA11y('Matchday 3 · ', labels) === `Matchday 3 · ${worstFull}`, 'VoiceOver reads the full label');
  ok(seasonKickerA11y('Matchday 3 · ', { full: 'x', short: 'x' }) === undefined, 'no a11y override without a short form (flag OFF = as before)');
}

console.log(`calendar-youth-label checks passed (${n} assertions; rc120 league saves ${rcWithLeague}, tf-a-shaped ${tfaWithLeague})`);
