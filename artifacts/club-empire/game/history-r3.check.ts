// Round 3, track C2: F6 Trophy Room (history.trophyRoomV2), L2 Division 1 records
// (history.div1Records), L4 longer badge ladders (badges.extended). Headless:
//  1. engine-generated careers (sim.ts autopilot) checked at Senior seasons 1, 10, 25, 50, 100, 200:
//     Division 1 records = an independent recount of g.league.history; the "since Season X" rule;
//     every archive trophy shown exactly once; badge tiers never below the RC ladders and never
//     falling over a career;
//  2. a migrated save whose ring no longer reaches back is never called complete;
//  3. an RC 1.2.0 save (frozen RC engine) and a TF-A-shaped save (WP05 flags on) load with every
//     trophy and badge tier kept;
//  4. flags OFF: compiled OFF, trophyCabinet identical to the RC ladders, the hub model untouched.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as cur from './engine';
import { autopilot } from './sim';
import * as rc from './fixtures/rc120/game/engine';
import { autopilot as rcAutopilot } from './fixtures/rc120/game/sim';
import { withWp05Flags } from './calendarFlags';
import { fillClk } from './save';
import { isFeatureEnabled } from './contracts';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { BADGE_TIERS, BADGE_TIERS_EXTENDED, trophyCabinet, type BadgeItem } from './league/views';
import { TROPHY_KIND } from './league/types';
import { historyHub } from './history/hub';
import { div1Records, div1StreakAt, div1View, recordItemsBesideDiv1 } from './history/div1';
import { trophyRoomV2 } from './history/trophyRoom';

type Game = cur.Game;
const json = (v: unknown) => JSON.stringify(v);
const CHECKPOINTS = [1, 10, 25, 50, 100, 200];
let checks = 0;
const ok = (c: unknown, m: string) => { checks++; assert.ok(c, m); };

/** Plays a career with the given engine until `last` Senior seasons are finished; snapshots (cloned
 *  JSON) after each checkpoint season. */
function career<G extends { league: { season: number; history: unknown[] } }>(e: { createGame(n: number): G; advance(g: G, s: number): G; matchSeconds(g: G): number }, pilot: (g: G) => G, seed: number, points: number[]): Map<number, string> {
  let g = e.createGame(1_700_000_000_000 + seed * 7919);
  const step = e.matchSeconds(g);
  const out = new Map<number, string>();
  const last = Math.max(...points);
  let guard = 0;
  while (g.league.season <= last && guard++ < 400000) {
    g = pilot(g);
    const s0 = g.league.season;
    g = e.advance(g, step);
    if (g.league.season !== s0 && points.includes(s0)) out.set(s0, JSON.stringify(g));
  }
  assert.equal(out.size, points.length, `career reached season ${last}`);
  return out;
}

/** Independent recount of the Division 1 numbers straight from the season rows. */
function recount(g: Game) {
  const h = [...g.league.history].sort((a, b) => a.season - b.season);
  let seasons = 0, longest = 0, run = 0, fastest = Infinity;
  for (const s of h) { if (s.division === 1) { seasons++; run++; longest = Math.max(longest, run); } else run = 0; }
  for (let i = 0; i < h.length; i++) {
    if (h[i].division !== 1 || !h[i].relegated) continue;
    let j = i + 1; while (j < h.length && h[j].division !== 1) j++;
    const back = j < h.length ? h[j].season : g.league.division === 1 ? g.league.season : null;
    if (back !== null) fastest = Math.min(fastest, back - h[i].season - 1);
  }
  const bestPos = Math.min(Infinity, ...h.filter(s => s.division === 1).map(s => s.position));
  return { seasons, longest, fastest: fastest === Infinity ? null : fastest, bestPos: bestPos === Infinity ? null : bestPos, oldest: h[0]?.season ?? null };
}

function badgeInvariants(g: Game, label: string, prev?: Map<string, number>) {
  const base = trophyCabinet(g, { extendedBadges: false })!;
  const ext = trophyCabinet(g, { extendedBadges: true })!;
  const keys = ['titles', 'promotions', 'matches', 'seasons'];
  ok(json(base.badges.map(b => b.key)) === json(keys), `${label}: base ladders unchanged`);
  ok(base.badges.every(b => b.group === undefined && !('group' in b)), `${label}: OFF badges carry no new field`);
  ok(json(ext.badges.slice(0, 4).map(b => b.key)) === json(keys), `${label}: extended keeps the 4 ladders first`);
  for (const k of keys) {
    const b = base.badges.find(x => x.key === k)!, e = ext.badges.find(x => x.key === k)!;
    ok(e.value === b.value, `${label} ${k}: same counter`);
    ok(e.tier >= b.tier, `${label} ${k}: extended tier ${e.tier} >= RC tier ${b.tier}`);
    ok(b.tier < b.tiers ? e.tier === b.tier : e.tier >= b.tiers, `${label} ${k}: tiers below the old top are identical`);
    const T = (BADGE_TIERS_EXTENDED as Record<string, readonly number[]>)[k];
    ok(json(T.slice(0, (BADGE_TIERS as Record<string, readonly number[]>)[k].length)) === json((BADGE_TIERS as Record<string, readonly number[]>)[k]), `${label} ${k}: tiers only appended`);
  }
  const sen = g.ls!.arc.tro.filter(c => c[2] === 4);
  const n = (kind: number, div?: number) => sen.filter(c => c[1] === kind && (div === undefined || c[3] === div)).reduce((x, c) => x + c[4], 0);
  const want: Record<string, number> = { seniorTitles: n(TROPHY_KIND.title), div1Titles: n(TROPHY_KIND.title, 1), div1Arrivals: n(TROPHY_KIND.promotion, 2) };
  for (const [k, v] of Object.entries(want)) {
    const b = ext.badges.find(x => x.key === k)!;
    ok(b && b.group === 'senior' && b.value === v, `${label} ${k}: Senior ladder counts the archive (${v})`);
    ok(b.tier === (BADGE_TIERS_EXTENDED as Record<string, readonly number[]>)[k].filter(t => v >= t).length, `${label} ${k}: tier`);
  }
  // Monotonic over a career: a tier once shown is never lost (both modes).
  if (prev) for (const b of [...base.badges.map(x => ({ ...x, key: `b:${x.key}` })), ...ext.badges.map(x => ({ ...x, key: `e:${x.key}` }))]) {
    ok((prev.get(b.key) ?? 0) <= b.tier, `${label} ${b.key}: tier never falls (${prev.get(b.key)} -> ${b.tier})`);
  }
  const m = new Map<string, number>();
  for (const b of base.badges) m.set(`b:${b.key}`, b.tier);
  for (const b of ext.badges) m.set(`e:${b.key}`, b.tier);
  return m;
}

function roomInvariants(g: Game, label: string) {
  const t = trophyCabinet(g, { extendedBadges: false })!;
  const v = trophyRoomV2(g)!;
  const all = [...v.senior.titles, ...v.senior.promotions, ...v.youth.groups.flatMap(x => x.honours)];
  ok(v.club.titles === t.titles && v.club.promotions === t.promotions, `${label}: room totals = cabinet totals (${t.titles}/${t.promotions})`);
  ok(all.reduce((n, h) => n + h.count, 0) === t.titles + t.promotions, `${label}: every trophy shown exactly once`);
  ok(new Set(all.map(h => h.key)).size === all.length, `${label}: no duplicate trophy`);
  ok(v.senior.titles.every(h => h.d === 4 && h.kind === 'title') && v.senior.promotions.every(h => h.d === 4 && h.kind === 'promotion'), `${label}: Senior shelf holds Senior only`);
  ok(v.youth.groups.every(gr => gr.d < 4 && gr.honours.every(h => h.d === gr.d)), `${label}: youth grouped per department`);
  ok(v.senior.titles.every((h, i, a) => i === 0 || a[i - 1].div < h.div), `${label}: Senior titles by prestige`);
  ok(all.every(h => !/trophy line|☆/.test(h.title + h.when)), `${label}: no spreadsheet wording`);
  ok(v.senior.div1Titles === g.ls!.arc.tro.filter(c => c[2] === 4 && c[1] === TROPHY_KIND.title && c[3] === 1).reduce((n, c) => n + c[4], 0), `${label}: Division 1 titles`);
}

function div1Invariants(g: Game, label: string) {
  const r = div1Records(g), x = recount(g), v = div1View(g);
  ok(r.seasons === x.seasons, `${label}: Division 1 seasons ${r.seasons} = recount ${x.seasons}`);
  ok((r.longest?.seasons ?? 0) === x.longest, `${label}: longest stay ${r.longest?.seasons} = ${x.longest}`);
  ok((r.fastestReturn?.away ?? null) === x.fastest, `${label}: fastest return ${r.fastestReturn?.away} = ${x.fastest}`);
  ok(r.reached === (g.league.best <= 1), `${label}: reached`);
  if (r.best && !r.best.allTime) ok(r.best.position === x.bestPos, `${label}: best Division 1 finish from the kept rows`);
  if (r.best?.allTime) ok(r.best.position <= (x.bestPos ?? Infinity), `${label}: all-time best is at least the kept best`);
  // Honesty: complete only when the ring starts at Season 1 or the first arrival is inside it.
  if (x.oldest !== null && x.oldest > 1) {
    const arrivals = g.ls!.arc.tro.filter(c => c[2] === 4 && c[1] === TROPHY_KIND.promotion && c[3] === 2).map(c => c[5]);
    const first = arrivals.length ? Math.min(...arrivals) : null;
    ok(r.coverage.complete === (first === null ? g.league.best > 1 : first >= x.oldest), `${label}: coverage rule`);
    if (!r.coverage.complete && r.reached) {
      ok(v.rows[0].sub.includes(`since Season ${x.oldest}`) && v.note !== null && v.note.includes(`Season ${x.oldest}`), `${label}: says "since Season ${x.oldest}"`);
      ok(!v.rows.some(row => /all time/i.test(row.sub)), `${label}: never "all time" when incomplete`);
      ok(r.firstSeason === null, `${label}: no guessed debut season`);
    }
  } else ok(r.coverage.complete, `${label}: a ring from Season 1 is complete`);
  // Review S1/N1 (independent of the production logic): when the kept rows do not start at Season 1
  // and the club played Division 1 before them (or may have), no stay/return/best row may read as an
  // all-time fact: it carries "≥" or "since Season <oldest>".
  if (r.reached && !r.coverage.complete) {
    const q = (key: string) => { const row = v.rows.find(x => x.key === key); return !row || row.value.startsWith('≥') || row.sub.includes(`since Season ${x.oldest}`); };
    ok(q('d1-longest') && q('d1-return') && q('d1-seasons'), `${label}: truncated rows are qualified`);
    const b = v.rows.find(x => x.key === 'd1-best');
    ok(!b || r.best!.allTime || b.sub.includes(`since Season ${x.oldest}`), `${label}: kept best says since`);
  }
  if (r.reached && r.coverage.complete) ok(v.note === null && v.rows[0].sub.includes('all time'), `${label}: complete says all time`);
  if (!r.reached) ok(v.rows.length === 0 && v.empty!.includes(`Division ${g.league.best}`), `${label}: honest empty state`);
  // Archive streaks: only for stays fully inside the kept rows.
  const st = div1StreakAt(g);
  for (const [s, n] of st) ok(n >= 1 && g.league.history.find(h => h.season === s)?.division === 1, `${label}: streak at Season ${s}`);
  if (r.current) ok(r.inDiv1Now && r.current.season >= 1, `${label}: current stay`);
}

const freeze = <T>(o: T): T => { if (o && typeof o === 'object') { Object.freeze(o); for (const v of Object.values(o)) freeze(v); } return o; };

// 0. Registration: compiled OFF, display flags under the hub.
for (const f of ['history.trophyRoomV2', 'history.div1Records', 'badges.extended'] as const) {
  ok(isFeatureEnabled(f) === false, `${f} compiled OFF`);
  ok(FLAG_REGISTRY[f].owner === 'R3-C2' && FLAG_REGISTRY[f].serverMayDisable, `${f}: R3-C2, server may disable`);
}
ok(json(FLAG_REGISTRY['history.trophyRoomV2'].requiresFlags) === json(['history.hub']) && json(FLAG_REGISTRY['history.div1Records'].requiresFlags) === json(['history.hub']) && json(FLAG_REGISTRY['badges.extended'].requiresFlags) === json(['history.hub']), 'C2 flags require history.hub (N3)');

// 1. Careers with the current engine (2 seeds; seed 1 to Season 200).
for (const [seed, points] of [[1, CHECKPOINTS], [2, [1, 10, 25, 50, 100]]] as const) {
  const snaps = career(cur, g => autopilot(g), seed, [...points]);
  let prev: Map<string, number> | undefined;
  for (const s of points) {
    const g = freeze(cur.parseSave(snaps.get(s)!));
    const label = `seed ${seed} s${s}`;
    const before = json(g);
    // 4. Flags OFF: compiled default = RC ladders; the WP14a hub model is unchanged by this work.
    ok(json(trophyCabinet(g)) === json(trophyCabinet(g, { extendedBadges: false })), `${label}: default cabinet = OFF cabinet`);
    ok(json(historyHub(g).trophies.badges) === json(trophyCabinet(g, { extendedBadges: false })!.badges), `${label}: hub badges OFF = RC ladders`);
    prev = badgeInvariants(g, label, prev);
    roomInvariants(g, label);
    div1Invariants(g, label);
    ok(json(g) === before, `${label}: pure (nothing written)`);
    if (s === 200) {
      ok(g.league.history.length === 120 && g.league.history[0].season === 81, `${label}: the ring keeps Season 81–200`);
      const r = div1Records(g);
      console.log(`  ${label}: Div1 seasons ${r.seasons} (complete ${r.coverage.complete}), longest ${r.longest?.seasons}, fastest return ${r.fastestReturn?.away}, best ${r.best?.position}`);
    }
  }
  // 2. The same late career as a migrated save (Senior team from before the league system): the
  //    archive may then miss seasons that fell off the ring, so nothing is called complete/all time.
  const late = cur.parseSave(snaps.get(points[points.length - 1])!);
  if (late.league.history[0].season > 1) {
    for (const t of late.ls!.teams) if (t.d === 4) t.cm = -1;
    const r = div1Records(late);
    ok(!r.coverage.complete && r.firstSeason === null && (!r.best || !r.best.allTime), `seed ${seed}: migrated + trimmed ring is never complete`);
    ok(div1StreakAt(late).size <= late.league.history.filter(h => h.division === 1).length, `seed ${seed}: streaks within kept rows`);
  }
}

// 1b. Synthetic ring that starts mid-stay: longest stay marked "at least", archive streak omitted.
{
  const base = cur.parseSave(career(cur, g => autopilot(g), 3, [1]).get(1)!);
  const rows = Array.from({ length: 120 }, (_, i) => {
    const season = 81 + i;
    const division = season <= 90 ? 1 : season <= 92 ? 2 : 1;
    return { season, division, position: division === 1 ? (season === 85 ? 2 : 9) : 1, promoted: division === 2 && season === 92, relegated: season === 90, prize: 0 };
  });
  const g = { ...base, league: { ...base.league, season: 201, division: 1, best: 1, history: rows } } as Game;
  for (const t of g.ls!.teams) if (t.d === 4) t.cm = -1;
  const r = div1Records(g);
  ok(!r.coverage.complete && r.coverage.since === 81, 'synthetic: since Season 81');
  ok(r.longest!.seasons === 108 && !r.longest!.atLeast && r.longest!.from === 93, 'synthetic: longest stay inside the ring');
  ok(r.fastestReturn!.away === 2 && r.fastestReturn!.down === 90 && r.fastestReturn!.back === 93, 'synthetic: fastest return');
  ok(r.current!.season === 109 && r.current!.from === 93 && !r.current!.atLeast, 'synthetic: current stay');
  ok(r.best!.position === 2 && !r.best!.allTime, 'synthetic: best kept finish, not all time');
  const st = div1StreakAt(g);
  ok(!st.has(85) && st.get(93) === 1 && st.get(200) === 108, 'synthetic: no streak for the stay cut by the ring');
  const v = div1View(g);
  ok(v.rows.find(x => x.key === 'd1-best')!.sub === 'Season 85 · best since Season 81', 'synthetic: best finish says "since"');
  const cut = { ...g, league: { ...g.league, history: rows.map(x => ({ ...x, division: x.season <= 90 ? 1 : 2, relegated: x.season === 90 })), division: 2 } } as Game;
  const rc2 = div1Records(cut);
  ok(rc2.longest!.atLeast && rc2.longest!.seasons === 10 && div1View(cut).rows.find(x => x.key === 'd1-longest')!.value === '≥ 10 seasons', 'synthetic: a stay cut by the ring is "at least"');
}

// 1c. Review S1: a short stay cut off at the oldest kept season and a longer stay inside the ring.
//     Expected values are written out by hand (not recomputed by the production code).
{
  const base = cur.parseSave(career(cur, g => autopilot(g), 3, [1]).get(1)!);
  const rows = Array.from({ length: 120 }, (_, i) => {
    const season = 81 + i;
    const division = season <= 85 ? 1 : season <= 99 ? 2 : season <= 120 ? 1 : 2;
    return { season, division, position: 8, promoted: season === 99, relegated: season === 85 || season === 120, prize: 0 };
  });
  const g = { ...base, league: { ...base.league, season: 201, division: 2, best: 1, history: rows } } as Game;
  for (const t of g.ls!.teams) if (t.d === 4) t.cm = -1;
  const v = div1View(g);
  const row = (k: string) => v.rows.find(x => x.key === k)!;
  ok(row('d1-seasons').value === '26' && row('d1-seasons').sub === 'Finished seasons since Season 81', 'S1: 5 + 21 kept Division 1 seasons, since 81');
  ok(row('d1-longest').value === '21 seasons' && row('d1-longest').sub === 'Season 100–120 · longest since Season 81', `S1: longest qualified (${row('d1-longest').sub})`);
  ok(row('d1-return').value === '14 seasons' && row('d1-return').sub === 'Down after Season 85 · back in Season 100 · fastest since Season 81', `S1: return qualified (${row('d1-return').sub})`);
  ok(row('d1-best').value === '8th' && row('d1-best').sub === 'Season 81 · best since Season 81', `N1: best wording (${row('d1-best').sub})`);
  ok(!v.rows.some(x => /all time/i.test(x.sub)) && v.note !== null, 'S1: nothing claims all time');
  // Edge stay longer than the interior one: shown as "≥".
  const g2 = { ...g, league: { ...g.league, history: rows.map(x => ({ ...x, division: x.season <= 110 ? 1 : 2, relegated: x.season === 110, promoted: false })) } } as Game;
  const l2 = div1View(g2).rows.find(x => x.key === 'd1-longest')!;
  ok(l2.value === '≥ 30 seasons' && l2.sub === 'Season 81–110 · began before Season 81', `S1: edge stay is "at least" (${l2.value}, ${l2.sub})`);
}

// 1d. Review S2: right after the first promotion to Division 1 (no Division 1 season finished yet)
//     Records keeps "Highest Senior finish"; once a Division 1 season is finished the card has it.
{
  const base = cur.parseSave(career(cur, g => autopilot(g), 3, [1]).get(1)!);
  const rows = Array.from({ length: 40 }, (_, i) => ({ season: i + 1, division: Math.max(2, 20 - i), position: 1, promoted: true, relegated: false, prize: 0 }));
  const g = { ...base, league: { ...base.league, season: 41, division: 1, best: 1, history: rows } } as Game;
  const items = [{ key: 'bigWin' }, { key: 'senior' }];
  const v = div1View(g);
  ok(v.empty === null && !v.rows.some(x => x.key === 'd1-best') && v.rows.some(x => x.key === 'd1-current'), 'S2: just promoted: no Division 1 best yet');
  ok(json(recordItemsBesideDiv1(items, v)) === json(items), 'S2: Highest Senior finish stays in Records');
  ok(json(recordItemsBesideDiv1(items, null)) === json(items), 'S2: flag off: unchanged');
  const after = { ...g, league: { ...g.league, season: 42, history: [...rows, { season: 41, division: 1, position: 6, promoted: false, relegated: false, prize: 0 }] } } as Game;
  const va = div1View(after);
  ok(va.rows.some(x => x.key === 'd1-best') && json(recordItemsBesideDiv1(items, va)) === json([{ key: 'bigWin' }]), 'S2: after a Division 1 season the card carries the best finish');
}

// 3a. RC 1.2.0 save: played by the frozen RC engine, loaded by this build.
{
  const raw = career(rc, g => rcAutopilot(g), 4, [60]).get(60)!;
  const old = JSON.parse(raw) as { ls: { arc: unknown } };
  const g = freeze(cur.parseSave(raw));
  ok(json(g.ls!.arc) === json(old.ls.arc), 'RC 1.2.0: the permanent archive loads unchanged');
  ok(json(g.league.history) === json((JSON.parse(raw) as Game).league.history), 'RC 1.2.0: season history unchanged');
  badgeInvariants(g, 'RC 1.2.0');
  roomInvariants(g, 'RC 1.2.0');
  div1Invariants(g, 'RC 1.2.0');
  ok(trophyCabinet(g, { extendedBadges: false })!.badges.every((b: BadgeItem) => b.tiers === 4), 'RC 1.2.0: OFF shows the RC ladders');
}

// 3b. TF-A-shaped save (WP05 save sections and counters on, as in the tf-a profile).
withWp05Flags('all', () => {
  // The save framework adds the `clk` section on first load (as in TF-A); fill it at once here.
  const withClk = { ...cur, createGame: (n: number) => { const g = cur.createGame(n); g.clk = fillClk(g); return g; } };
  const raw = career(withClk, g => autopilot(g), 5, [60]).get(60)!;
  const g = freeze(cur.parseSave(raw));
  ok(g.clk !== undefined, 'TF-A: save carries clk');
  ok(json(g.ls!.arc) === json((JSON.parse(raw) as Game).ls!.arc), 'TF-A: archive loads unchanged');
  badgeInvariants(g, 'TF-A');
  roomInvariants(g, 'TF-A');
  div1Invariants(g, 'TF-A');
});

// 4b. Flag OFF in the UI: the new views are only rendered behind their flags (source scan).
{
  const src = readFileSync(join('components', 'history', 'HistoryScreen.tsx'), 'utf8');
  ok(/useFeatureFlag\('history\.trophyRoomV2'\)/.test(src) && /roomV2 \? <TrophiesV2/.test(src), 'Trophy Room V2 behind its flag');
  ok(/useFeatureFlag\('history\.div1Records'\)/.test(src) && /game=\{div1 \? game : null\}/.test(src) && /streaks=\{div1 \?/.test(src), 'Division 1 records behind their flag');
  ok(/<Screen key=\{jump\}/.test(src) && /onOpenDiv1=\{div1 \? openDiv1 : undefined\}/.test(src) && /setSection\('records'\); setJump/.test(src), 'I-8: the Division 1 link opens Records at the top');
  const room = readFileSync(join('components', 'history', 'TrophyRoomV2.tsx'), 'utf8');
  ok(!/adjustsFontSizeToFit|numberOfLines/.test(room), 'I-7/S3: Trophy Room text wraps, never truncates or relies on shrinking');
  const views = readFileSync(join('game', 'league', 'views.ts'), 'utf8');
  ok(/opts\.extendedBadges \?\? badgesExtendedOn\(\)/.test(views), 'badge ladders behind badges.extended');
}

console.log(`history-r3: ${checks} checks passed`);
