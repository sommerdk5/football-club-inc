import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { act, createGame, type Game, type OfflineSummary } from './engine';
import { visualStages } from './grounds';
import { isFeatureEnabled } from './contracts';
import { getTuning } from './contracts/tuning';
import { clubSteps, nextStepCard, sinceYouLeft } from '../components/club/clubModel';
import { STADIUM_STAGE_NAMES, floorFor, nextStageState, raiseFloor, stadiumStage, stageRaised, stageRules } from '../components/club/stadiumStage';

// WP15: stadium stages 1-5 (A-UX-40-43, A-CFG-11), Club screen models (A-UX-36/38), layout
// rule (A-UX-37) and flag-off identity. Headless: pure models and source scans only.

const rules = stageRules();
assert.ok(rules, 'stadium.visualStageRules has a valid TUNING value');
assert.deepEqual(rules, getTuning('stadium.visualStageRules'));
const json = (v: unknown) => JSON.stringify(v);
const freeze = <T>(o: T): T => { if (o && typeof o === 'object') { Object.freeze(o); for (const v of Object.values(o)) freeze(v); } return o; };
const rich = (g: Game): Game => ({ ...g, cash: 1e15 });
const withStands = (g: Game, owned: boolean, n: number, s = n, e = n, w = n): Game => ({ ...g, stadiumOwned: owned, stadium: { ...g.stadium, north: n, south: s, east: e, west: w } });

// 1. Table 6.5.1 (provisional, owner §15 nr. 2): 1 not owned, 2-5 = visualStages().stadium 1-4.
{
  const g = createGame(1);
  assert.equal(stadiumStage(withStands(g, false, 0)).stage, 1);
  assert.equal(stadiumStage(withStands(g, false, 40)).stage, 1, 'stands without a stadium do not count');
  const cases: [number, number][] = [[0, 2], [1, 2], [2, 2], [3, 3], [5, 3], [6, 4], [11, 4], [12, 5], [999, 5]];
  for (const [avg, stage] of cases) {
    const v = stadiumStage(withStands(g, true, avg));
    assert.equal(v.stage, stage, `average stand level ${avg}`);
    assert.equal(v.name, STADIUM_STAGE_NAMES[v.stage]);
    assert.equal(v.reachable, 5, 'stage 6 is Part B');
  }
  assert.equal(stadiumStage(withStands(g, true, 12, 12, 12, 11)).stage, 4, 'average is floored (RC visualStages)');
  // Equals RC visualStages(g).stadium on random states.
  let seed = 7;
  const rnd = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
  for (let i = 0; i < 2000; i++) {
    const x = withStands(g, rnd(4) > 0, rnd(20), rnd(20), rnd(20), rnd(20));
    const vs = visualStages(x).stadium;
    assert.equal(stadiumStage(x).stage, x.stadiumOwned ? vs + 1 : 1, json(x.stadium));
  }
  // Next-stage hints name existing state only; stage 6 is never offered as reachable.
  assert.equal(stadiumStage(withStands(g, false, 0)).next!.hint, 'Build your Senior stadium.');
  assert.equal(stadiumStage(withStands(g, true, 4)).next!.hint, 'Raise the average stand level to 6 (now 4).');
  const top = stadiumStage(withStands(g, true, 50));
  assert.deepEqual([top.next!.stage, top.next!.reachable], [6, false]);
  // Without a valid table: base stage only (the flag also stays off then, A-CFG-03).
  assert.equal(stadiumStage(withStands(g, true, 50), null).stage, 1);
}

// 2. A-UX-43: a stage never goes back - through real actions, and on screen via the floor.
{
  let g = rich(createGame(2));
  let last = stadiumStage(g).stage;
  g = rich(act(g, { type: 'build-stadium' }).game);
  for (let i = 0; i < 400; i++) {
    const key = (['north', 'south', 'east', 'west', 'food', 'staff'] as const)[i % 6];
    g = rich(act(g, { type: 'stadium', key }).game);
    const s = stadiumStage(g).stage;
    assert.ok(s >= last, `step ${i}: ${s} >= ${last}`);
    last = s;
  }
  assert.equal(last, 5, 'stage 5 is reached by buying stands');
  assert.equal(stadiumStage(withStands(g, true, 0), rules, 5).stage, 5, 'floor keeps a stage already shown');
  assert.equal(stageRaised(null, 3), false, 'first render opens no sheet');
  // Review R1: the floor belongs to the club. After Reset / a new club (new identitySeed) a
  // fresh club shows stage 1, not the old club's stage 5.
  const floor = raiseFloor(null, g.identitySeed, 5);
  assert.equal(stadiumStage(withStands(g, true, 0), rules, floorFor(floor, g.identitySeed)).stage, 5, 'same club keeps its floor');
  const fresh = createGame(99);
  assert.notEqual(fresh.identitySeed, g.identitySeed);
  assert.equal(stadiumStage(fresh, rules, floorFor(floor, fresh.identitySeed)).stage, 1, 'new club starts at stage 1');
  assert.deepEqual(raiseFloor(floor, fresh.identitySeed, 2), { club: fresh.identitySeed, stage: 2 }, 'the old floor does not carry over');
  assert.deepEqual(raiseFloor(floor, g.identitySeed, 3), floor, 'never lowered for the same club');
  const hook = readFileSync('components/club/useStadiumStage.ts', 'utf8');
  assert.ok(/floorFor\(sessionFloor, club\)/.test(hook) && /nextStageState\(\{ seen: seen\.current, floor: sessionFloor \}, club, view\.stage\)/.test(hook), 'hook keys the floor to identitySeed via nextStageState');
  // Review rest (8f52160): the React glue around nextStageState - the club in the effect deps,
  // the sheet opened from next.sheet, and the session floor stored (comments stripped first).
  const glue = hook.replace(/\/\/[^\n]*/g, '');
  assert.ok(/\}, \[view\?\.stage, club\]\)/.test(glue), 'effect re-runs when the club changes');
  assert.ok(/if \(next\.sheet\) setSheet\(view\);/.test(glue), 'the sheet opens from next.sheet');
  assert.ok(/seen\.current = next\.seen;/.test(glue) && /sessionFloor = next\.floor;/.test(glue), 'seen and the session floor are stored');
  // Review N1: the hook's transition as a sequence. Old club at 1 then 3 (sheet), Reset -> new
  // club at 1 (no sheet, floor not inherited), then 2 (sheet), same club 2 again (no sheet).
  type Step = [club: number, stage: number, sheet: boolean, shown: number];
  const A = g.identitySeed, B = fresh.identitySeed;
  const seq: Step[] = [[A, 1, false, 1], [A, 3, true, 3], [B, 1, false, 1], [B, 2, true, 2], [B, 2, false, 2], [A, 3, false, 3]];
  let st: { seen: { club: number; stage: number } | null; floor: { club: number; stage: number } | null } = { seen: null, floor: null };
  for (const [i, [club, raw, sheet, shown]] of seq.entries()) {
    const stage = Math.max(raw, floorFor(st.floor, club)); // what the hook renders (stadiumStage floor)
    assert.equal(stage, shown, `seq ${i}: shown stage`);
    const n = nextStageState(st, club, stage);
    assert.equal(n.sheet, sheet, `seq ${i}: sheet`);
    st = { seen: n.seen, floor: n.floor };
  }
  // Both clubs at stage 1, reset in between: the first rise of the new club opens the sheet.
  let s2 = nextStageState({ seen: null, floor: null }, A, 1);
  s2 = nextStageState(s2, B, 1); assert.equal(s2.sheet, false, 'new club at 1: no sheet');
  s2 = nextStageState(s2, B, 2); assert.equal(s2.sheet, true, 'new club 1 -> 2: sheet');
  assert.equal(nextStageState(nextStageState({ seen: null, floor: null }, A, 1), B, 2).sheet, false, 'first render of a new club opens no sheet, even above the old club');
  assert.equal(stageRaised(2, 3), true); assert.equal(stageRaised(3, 3), false); assert.equal(stageRaised(4, 3), false);
}

// 3. Club models: same guide as FirstSteps.tsx; pure (frozen game); "Since you left" shows only
//    what happened (A-UX-38: never a match line, no zero lines).
{
  const g = freeze(createGame(3));
  const steps = clubSteps(g);
  const first = readFileSync('components/FirstSteps.tsx', 'utf8');
  for (const s of steps) assert.ok(first.includes(`id: '${s.id}'`), `step ${s.id} exists in FirstSteps`);
  const card = nextStepCard(g, stadiumStage(g));
  assert.equal(card!.title, steps.find(s => !s.done)!.title, 'next step = first open guide step');
  const done = { ...g, stadiumOwned: true, players: g.players.map(p => ({ ...p, level: 9 })), league: { ...g.league, reports: [{} as never] } } as Game;
  const allDone = clubSteps(done).every(s => s.done);
  if (allDone) assert.match(nextStepCard(done, stadiumStage(done))!.title, /^Next: /);
  const base: OfflineSummary = { seconds: 3600, elapsedSeconds: 3600, amount: 0, clockChanged: false, income: 0, expenses: 0, recruitmentCost: 0, recruited: 0, waived: 0, discardedSeconds: 0 };
  const fmt = (s: number) => `${Math.round(s / 60)}m`;
  const quiet = sinceYouLeft(base, 'server', fmt);
  assert.equal(quiet.lines.length, 2, 'only the time and the no-matches note');
  const busy = sinceYouLeft({ ...base, income: 10, expenses: 4, recruited: 2, recruitmentCost: 6, waived: 1, discardedSeconds: 5, clockChanged: true }, 'device', fmt);
  assert.equal(busy.lines.length, 7);
  for (const l of [...quiet.lines, ...busy.lines]) assert.ok(!/\b(won|lost|drew|match result|goals?|season \d)/i.test(l), `no match line: ${l}`);
  assert.ok(quiet.lines.at(-1)!.includes('No matches or seasons run offline.'));
}

// 4. Flag off = RC: both flags are off by default; nothing outside components/club and the new
//    route imports the new screen, so RC screens render exactly as before; the route redirects.
{
  assert.equal(isFeatureEnabled('club.stadiumCard'), false);
  assert.equal(isFeatureEnabled('club.stadiumStages'), false);
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
  for (const file of [...walk('app'), ...walk('components'), ...walk('context')]) {
    if (file.startsWith(join('components', 'club')) || file === join('app', 'stadium.tsx') || file === join('app', '(tabs)', 'index.tsx')) continue;
    assert.ok(!/components\/club/.test(readFileSync(file, 'utf8')), `${file} must not import components/club (entry hook goes through wp15-entry.md)`);
  }
  const route = readFileSync('app/stadium.tsx', 'utf8');
  assert.ok(/if \(!flags\.card\) return <Redirect href="\/" \/>/.test(route), 'route redirects with the flag off');
  // A-UX-37: no absolute overlays in the new screen (nothing drawn over pressables). Review R2:
  // any quote style and the StyleSheet shorthands.
  const OVERLAY = /position\s*:\s*['"`]absolute['"`]|absoluteFill(Object)?\b/;
  for (const bad of [`position: 'absolute'`, `position: "absolute"`, 'position:`absolute`', 'StyleSheet.absoluteFill', '...StyleSheet.absoluteFillObject', '{ position :"absolute" }']) assert.ok(OVERLAY.test(bad), bad);
  for (const ok of [`position: 'relative'`, 'absoluteValue', '// nothing absolute here']) assert.ok(!OVERLAY.test(ok), ok);
  for (const file of [...walk(join('components', 'club')), 'app/stadium.tsx']) {
    assert.ok(!OVERLAY.test(readFileSync(file, 'utf8')), `${file}: no absolute overlays`);
  }
}

console.log('club-stages: table 6.5.1 mapping (2000 random states), never back, models, flag off, no overlays ok');
