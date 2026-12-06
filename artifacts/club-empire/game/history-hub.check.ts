import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MILESTONES, act, createGame, type Game } from './engine';
import { isFeatureEnabled } from './contracts';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { topScorers, trophyCabinet } from './league/views';
import { clubWith, playActive } from './league/testSupport';
import { historyHub, milestoneRows, seasonArchive } from './history/hub';

// WP14a: History hub basis (A-NAV-05/06). Headless: pure models over existing save data, empty
// states, ring coverage, claim through the existing action, flag-off identity (source scans).

const json = (v: unknown) => JSON.stringify(v);
const freeze = <T>(o: T): T => { if (o && typeof o === 'object') { Object.freeze(o); for (const v of Object.values(o)) freeze(v); } return o; };

// 1. New club: honest empty states, nothing invented, milestones all locked.
{
  const g = freeze(clubWith(1, [10, 0, 0, 0, 0]));
  const before = json(g);
  const h = historyHub(g);
  assert.equal(json(g), before, 'pure: the game is not changed');
  assert.ok(h.trophies.empty, 'empty trophy state');
  assert.equal(h.trophies.firsts.length, 0);
  assert.equal(h.seasons.rows.length, 0);
  assert.equal(h.seasons.empty, 'Your first finished Senior season appears here.');
  assert.equal(h.seasons.coverage, null);
  assert.ok(h.records.empty);
  assert.deepEqual(h.trophies.milestones.map(m => m.id), MILESTONES.map(m => m.id), 'every existing milestone, in order');
  for (const m of h.trophies.milestones) assert.equal(m.reward, MILESTONES.find(x => x.id === m.id)!.reward, 'reward read from MILESTONES');
  for (const m of h.trophies.milestones) {
    const def = MILESTONES.find(x => x.id === m.id)!;
    assert.equal(m.state, g.claimed.includes(m.id) ? 'claimed' : def.eligible(g) ? 'ready' : 'locked', `${m.id} state`);
  }
  assert.deepEqual(h.records.races, []); assert.deepEqual(h.records.scorers, []);
  // Review low: a brand-new club (createGame) has claimed nothing and has nothing to claim yet.
  const nu = freeze(createGame(1));
  const nh = historyHub(nu);
  for (const m of nh.trophies.milestones) assert.equal(m.state, 'locked', `new club: ${m.id} locked`);
  assert.equal(nh.trophies.ready, 0);
}

// 2. Played club: Trophy Room / Records equal the existing cabinet and record book exactly.
{
  const g = freeze(playActive(clubWith(3, [40, 45, 45, 45, 0]), 260));
  const before = json(g);
  const h = historyHub(g);
  assert.equal(json(g), before);
  assert.deepEqual(json(historyHub(g)), json(h), 'deterministic');
  const t = trophyCabinet(g)!;
  assert.ok(t.titles + t.promotions > 0, 'the run produced trophies');
  assert.deepEqual(h.trophies.cabinet, { titles: t.titles, promotions: t.promotions, matches: t.matches, latest: t.latest, shelves: t.shelves, empty: t.empty });
  assert.deepEqual(h.trophies.goals, t.goals); assert.deepEqual(h.trophies.badges, t.badges);
  assert.deepEqual(h.records.items, t.records);
  // Review R1: Records carries exactly the Top Scorer races, winners and rule of topScorers(g).
  const ts = topScorers(g)!;
  assert.deepEqual({ races: h.records.races, winners: h.records.scorers, rule: h.records.rule }, ts);
  assert.ok(ts.winners.length > 0, 'the run has season winners');
  assert.ok(h.records.rule && h.records.rule.length > 0);
  // Mid-season: the current races are there too (same equality).
  const mid = freeze(playActive(clubWith(3, [40, 45, 45, 45, 0]), 275));
  const mts = topScorers(mid)!;
  const mr = historyHub(mid).records;
  assert.ok(mts.races.length > 0, 'mid-season run has a current-season race');
  assert.deepEqual({ races: mr.races, winners: mr.scorers, rule: mr.rule }, mts);
  assert.equal(h.records.youthSeasons, t.seasons);
  assert.ok(h.trophies.firsts.length > 0 && h.trophies.firsts.length <= Object.keys(g.ls!.ms).length, 'club firsts from ls.ms');
  assert.ok(h.trophies.firsts.every(f => Object.prototype.hasOwnProperty.call(g.ls!.ms, f.key)));
  assert.equal(h.trophies.empty, null);
  // Part B stays out: no former players / legends anywhere in the model.
  assert.ok(!/alumni|former player|legend/i.test(json(h)), 'no former players or legends');
}

// 3. Season Archive: newest first from g.league.history; the ring is reported honestly.
{
  const base = clubWith(4, [10, 0, 0, 0, 0]);
  const rec = (season: number, position: number, promoted = false, relegated = false) => ({ season, division: 20 - Math.min(season, 19), position, promoted, relegated, prize: 0 });
  // Review low: frozen inputs + JSON compare, so sorting the ring in place would throw or show.
  const few = freeze({ ...base, league: { ...base.league, history: [rec(3, 14, false, true), rec(1, 3), rec(2, 1, true)] } } as Game);
  const fewBefore = json(few);
  const a = seasonArchive(few);
  assert.equal(json(few), fewBefore, 'season history not reordered');
  assert.deepEqual(a.rows.map(r => [r.season, r.tag, r.tone]), [[3, 'Relegated', 'down'], [2, 'Champions', 'gold'], [1, null, null]]);
  assert.equal(a.rows[1].detail, 'Division 18 · 1st · promoted');
  assert.equal(a.coverage, null, 'all seasons kept: no coverage note');
  const ring = freeze({ ...base, league: { ...base.league, history: Array.from({ length: 120 }, (_, i) => rec(i + 11, 5)) } } as Game);
  const ringBefore = json(ring);
  const b = seasonArchive(ring);
  assert.equal(json(ring), ringBefore);
  assert.equal(b.rows.length, 120);
  assert.equal(b.coverage, 'Showing the latest 120 seasons (Season 11–130). Older seasons are no longer kept.');
}

// 4. Milestones: state follows g.claimed / eligibility; claiming uses the existing action and
//    then reads 'claimed' (no new state is stored).
{
  let g = clubWith(5, [10, 0, 0, 0, 0]);
  g = { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, level: 2 } : p)) };
  const row = () => milestoneRows(g).find(m => m.id === 'first-level')!;
  assert.equal(row().state, 'ready');
  assert.equal(historyHub(g).trophies.ready, milestoneRows(g).filter(m => m.state === 'ready').length);
  const keys = Object.keys(g).sort();
  g = act(g, { type: 'claim', id: 'first-level' }).game;
  assert.equal(row().state, 'claimed');
  assert.deepEqual(Object.keys(g).sort(), keys, 'no new save keys');
}

// 5. Flag off = RC: `history.hub` is in the WP04 register and OFF by default; only the new route
//    and components/history import the new code; the route redirects with the flag off; no
//    existing screen is touched.
{
  assert.ok(FLAG_REGISTRY['history.hub'], 'flag registered (WP04)');
  assert.equal(isFeatureEnabled('history.hub'), false);
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
  const own = (f: string) => f.startsWith(join('components', 'history')) || f.startsWith(join('game', 'history')) || f === join('app', 'history.tsx') || f === join('app', '(tabs)', 'more.tsx') || f === join('game', 'history-hub.check.ts') || f === join('game', 'history-r3.check.ts');
  for (const file of [...walk('app'), ...walk('components'), ...walk('context'), ...walk('game')]) {
    if (own(file)) continue;
    assert.ok(!/(components|game)\/history\//.test(readFileSync(file, 'utf8')), `${file} must not import the History hub (entry hook: wp14a-entry.md)`);
  }
  const route = readFileSync('app/history.tsx', 'utf8');
  assert.ok(/if \(!on\) return <Redirect href="\/" \/>/.test(route), 'route redirects with the flag off');
  // Existing data only: the model never writes (no assignment into g / ls, no new section).
  const src = readFileSync('game/history/hub.ts', 'utf8');
  assert.ok(!/\bg\.[\w.]+\s*=[^=]|\bls\.[\w.]+\s*=[^=]|\.push\(|\.splice\(|\b(?:g|ls)\.[\w.]+\.(?:sort|reverse)\(/.test(src.replace(/\[\.\.\.g\.league\.history\]/, '')), 'hub.ts never mutates (incl. in-place sort/reverse)');
  assert.ok(!/\balu\b|\balg\b/.test(src), 'former players are Part B');
  for (const file of walk(join('components', 'history'))) assert.ok(!/position:\s*'absolute'/.test(readFileSync(file, 'utf8')), `${file}: no absolute overlays`);
}

console.log('history-hub: empty states, trophy room/records = existing cabinet, season ring coverage, milestones via claim, flag off ok');
