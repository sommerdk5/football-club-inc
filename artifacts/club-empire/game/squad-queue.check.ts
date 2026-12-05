import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { act, advance, canPromote, saleValue, type Game } from './engine';
import { isFeatureEnabled } from './contracts';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { getTuning } from './contracts/tuning';
import { clubWith } from './league/testSupport';
import { EMPTY_QUEUE, applyActions, commit, consequence, dueCount, lapseKey, previewGame, stage, undo, undoWindowMs, type PendingQueue, type SquadAction } from './squad/queue';
import { advanceLapses, applySquadPreTick, flushSquadQueue, preTick, registerSquadQueue } from './squad/preTick';
import { promoteBest, rowActions, selectionActions, sortPlayers } from './squad/directActions';

// WP16-lite: pending queue (Undo never reverses money), direct and combined actions on the
// existing engine actions, flag-off identity. Headless.

const json = (v: unknown) => JSON.stringify(v);
let seed = 4242;
const rnd = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
const club = (s: number): Game => {
  const g = clubWith(s, [12 + (s % 9), 8 + (s % 5), 6, 6, 14], { senior: true, level: (d, i) => (d < 4 ? 1 + ((i * 5 + s) % 30) : 5 + ((i + s) % 20)) });
  return { ...g, cash: 50 + (s * 7919) % 20000, unlocked: [true, true, true, true, true] };
};
const randomAction = (view: Game): SquadAction => {
  const ps = view.players;
  const pick = () => ps[rnd(ps.length)].id;
  const k = rnd(3);
  if (k === 0) return { type: 'sell', id: pick() };
  if (k === 1) return { type: 'upgrade', ids: Array.from({ length: 1 + rnd(4) }, pick), amount: ([1, 5, 10, 'max'] as const)[rnd(4)] };
  return { type: 'promote', ids: Array.from({ length: 1 + rnd(5) }, pick) };
};

// 1. Window = TUNING ui.undoWindowSeconds (A-CFG-12: 5 s).
assert.equal(getTuning('ui.undoWindowSeconds'), 5);
assert.equal(undoWindowMs(), 5000);

// 2. Committing N staged actions = the N existing actions one by one, same order, on the state at
//    commit time (incl. rng, cash, players, league). Staging and Undo never touch the game.
{
  let staged = 0, undone = 0, committed = 0;
  for (let s = 1; s <= 60; s++) {
    let g = club(s);
    let q: PendingQueue = EMPTY_QUEUE;
    let now = 1_000_000;
    const before = json(g);
    for (let i = 0; i < 12; i++) {
      const view = previewGame(g, q);
      const actions = Array.from({ length: 1 + rnd(3) }, () => randomAction(view));
      const r = stage(g, q, `group ${i}`, actions, now);
      if (!r.error) staged++;
      q = r.queue;
      now += rnd(2000);
      if (q.groups.length && rnd(4) === 0) { q = undo(q, q.groups[rnd(q.groups.length)].id); undone++; }
    }
    assert.equal(json(g), before, 'staging and Undo never change the game');
    // Time passes before the window ends (ticks run as usual), then the queue commits.
    g = advance(g, rnd(4));
    const expected = q.groups.flatMap(x => x.actions).reduce((x, a) => act(x, a).game, g);
    const c = commit(g, q);
    assert.equal(json(c.game), json(expected), `seed ${s}: commit = one by one`);
    assert.equal(c.game.rng, expected.rng); assert.equal(c.game.cash, expected.cash);
    assert.equal(c.queue.groups.length, 0);
    committed += c.actions.length;
    // Undone groups never reach the engine; the preview showed exactly the committed state.
    assert.equal(json(previewGame(g, q)), json(c.game));
    // A-UX-23: Σ per-action cash flows = Δcash.
    let x = g, flows = 0;
    for (const a of c.actions) { const y = act(x, a).game; flows += y.cash - x.cash; x = y; }
    assert.ok(Math.abs(flows - (c.game.cash - g.cash)) < 1e-9);
    assert.equal(consequence(g, c.game).cash, c.game.cash - g.cash);
  }
  assert.ok(staged > 200 && undone > 50 && committed > 200, `fuzz covers staging (${staged}), undo (${undone}), commits (${committed})`);
}

// 3. Window end commits a prefix in staging order; partial commits equal the full sequence.
{
  const g = club(7);
  let q: PendingQueue = EMPTY_QUEUE;
  const sen = g.players.filter(p => p.department === 4).slice(0, 3);
  for (const [i, p] of sen.entries()) q = stage(g, q, `sell ${p.id}`, [{ type: 'sell', id: p.id }], 1000 * i).queue;
  assert.equal(q.groups.length, 3);
  assert.equal(dueCount(q, 5999, 5000), 1); assert.equal(dueCount(q, 6000, 5000), 2); assert.equal(dueCount(q, 4999, 5000), 0);
  const first = commit(g, q, dueCount(q, 6000, 5000));
  const rest = commit(first.game, first.queue);
  assert.equal(json(rest.game), json(commit(g, q).game));
  assert.equal(rest.game.cash, g.cash + sen.reduce((n, p) => n + saleValue(g, p), 0));
}

// 4. Undo is atomic (A-UX-24) and no double sale / double spend can be staged (A-UX-21).
{
  const g = club(9);
  const sen = g.players.filter(p => p.department === 4).slice(0, 4);
  let q = stage(g, EMPTY_QUEUE, 'sell 4', sen.map(p => ({ type: 'sell', id: p.id }) as SquadAction), 0).queue;
  const again = stage(g, q, 'sell again', [{ type: 'sell', id: sen[0].id }], 1);
  assert.equal(again.queue, q); assert.equal(again.error, 'Player not found.');
  assert.ok(stage(g, q, 'bad', [{ type: 'campaign' } as never], 1).error);
  q = undo(q, q.groups[0].id);
  assert.equal(commit(g, q).game, g, 'undone group: nothing performed, same object');
  // Training staged against the preview cannot spend cash twice.
  const poor = { ...g, cash: 0 };
  const t = stage(poor, EMPTY_QUEUE, 'train', [{ type: 'upgrade', ids: [poor.players[0].id], amount: 1 }], 0);
  assert.ok(t.error, 'no cash: refused');
}

// 5. Undo lapses on a matchday / season change (A-UX-22): the lapse key changes then.
{
  let g = club(11);
  const k = lapseKey(g);
  let changed = false;
  for (let i = 0; i < 400 && !changed; i++) { g = advance(g, 5); changed = lapseKey(g) !== k; }
  assert.ok(changed, 'a matchday changes the lapse key');
  const g2 = club(11);
  assert.equal(lapseKey(act(g2, { type: 'upgrade', ids: [g2.players[0].id], amount: 1 }).game), lapseKey(g2), 'squad actions do not');
}

// 5b. Coordinator fix 1: the queue commits BEFORE a matchday / season tick. stage -> matchday
//     trigger -> state equals the direct actions, then the same matchday tick.
{
  let hits = 0;
  for (let s = 40; s < 70; s++) {
    let g = club(s);
    // Walk to just before a matchday.
    let step = 1 + rnd(5);
    for (let i = 0; i < 600 && !advanceLapses(g, step); i++) g = advance(g, step);
    if (!advanceLapses(g, step)) continue;
    hits++;
    let q: PendingQueue = EMPTY_QUEUE;
    for (let i = 0; i < 4; i++) q = stage(g, q, `g${i}`, [randomAction(previewGame(g, q))], i).queue;
    const actions = q.groups.flatMap(x => x.actions);
    const direct = advance(actions.reduce((x, a) => act(x, a).game, g), step);
    // Through the GameContext call point, with a registered owner.
    let owner = q;
    const off = registerSquadQueue({ get: () => owner, set: (n) => { owner = n; } });
    const viaHook = advance(applySquadPreTick(g, step), step);
    off();
    assert.equal(json(viaHook), json(direct), `seed ${s}: committed before the matchday`);
    assert.equal(owner.groups.length, 0, 'queue emptied');
    assert.equal(json(advance(preTick(g, q, step).game, step)), json(direct));
    // No matchday in the tick: nothing is committed, the same object goes on.
    const quiet = preTick(g, q, 0);
    assert.equal(quiet.game, g); assert.equal(quiet.queue, q);
  }
  assert.ok(hits >= 20, `matchday reached in ${hits} seeds`);
  // Fix 2: background flush returns the committed game for the immediate save; no owner = identity.
  const g = club(3);
  const sen = g.players.find(p => p.department === 4)!;
  let owner = stage(g, EMPTY_QUEUE, 'sell', [{ type: 'sell', id: sen.id }], 0).queue;
  assert.equal(flushSquadQueue(g), g, 'no registered owner: identity');
  assert.equal(applySquadPreTick(g, 5), g);
  const off = registerSquadQueue({ get: () => owner, set: (n) => { owner = n; } });
  const flushed = flushSquadQueue(g);
  off();
  assert.equal(json(flushed), json(act(g, { type: 'sell', id: sen.id }).game));
  assert.equal(owner.groups.length, 0);
}

// 6. Direct and combined actions: availability, reasons and amounts from the engine/providers.
{
  for (let s = 20; s < 30; s++) {
    const g = club(s);
    for (const p of g.players.slice(0, 20)) {
      for (const a of rowActions(g, p)) {
        const r = applyActions(g, a.actions);
        assert.equal(a.available, r.failed < a.actions.length, `${a.kind} ${p.id}`);
        if (!a.available) assert.equal(a.reason, act(g, a.actions[0]).message);
        else assert.deepEqual(a.consequence, consequence(g, r.game));
      }
      const sell = rowActions(g, p).find(a => a.kind === 'sell')!;
      assert.ok(sell.confirm && (p.department === 4 ? sell.confirm.includes('Sell') : sell.confirm.includes('Release')), 'sell needs a confirm with the amount');
      const promote = rowActions(g, p).find(a => a.kind === 'promote')!;
      if (!canPromote(g, p)) assert.equal(promote.available, false);
    }
    const ids = g.players.filter((_, i) => i % 3 === 0).map(p => p.id);
    const sel = selectionActions(g, ids);
    const sellAll = sel.find(a => a.kind === 'sell')!;
    assert.equal(sellAll.actions.length, ids.length);
    assert.equal(sellAll.consequence!.cash, g.players.filter(p => ids.includes(p.id)).reduce((n, p) => n + saleValue(g, p), 0));
    const best = promoteBest(g, 0);
    assert.deepEqual(best.ids, g.players.filter(p => p.department === 0 && canPromote(g, p)).sort((a, b) => b.level - a.level || a.id - b.id).map(p => p.id));
    const sorted = sortPlayers(g, g.players, 'saleValue');
    for (let i = 1; i < sorted.length; i++) assert.ok(saleValue(g, sorted[i - 1]) >= saleValue(g, sorted[i]));
    assert.deepEqual(sortPlayers(g, g.players).map(p => p.id), sortPlayers(g, [...g.players].reverse()).map(p => p.id), 'stable');
  }
}

// 7. Flag off = RC, nothing persisted: both flags OFF; multiSelectUndo requires directActions and
//    the TUNING window; only the new files import the new code; the queue never reaches the save.
{
  assert.equal(isFeatureEnabled('squad.directActions'), false);
  assert.equal(isFeatureEnabled('squad.multiSelectUndo'), false);
  assert.deepEqual(FLAG_REGISTRY['squad.multiSelectUndo'].requiresFlags, ['squad.directActions']);
  assert.deepEqual(FLAG_REGISTRY['squad.multiSelectUndo'].requiresTuning, ['ui.undoWindowSeconds']);
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
  const own = (f: string) => f.startsWith(join('components', 'squad')) || f.startsWith(join('game', 'squad')) || f === join('game', 'squad-queue.check.ts');
  for (const file of [...walk('app'), ...walk('components'), ...walk('context'), ...walk('game')]) {
    if (own(file)) continue;
    assert.ok(!/(components|game)\/squad\//.test(readFileSync(file, 'utf8')), `${file} must not import the WP16-lite code (entry: wp16-entry.md)`);
  }
  for (const file of [...walk(join('game', 'squad')), ...walk(join('components', 'squad'))]) {
    const src = readFileSync(file, 'utf8');
    assert.ok(!/savePersistence|AsyncStorage|setItem|saveCheckpoint/.test(src), `${file}: the queue is never persisted`);
    assert.ok(!/position:\s*'absolute'/.test(src), `${file}: no absolute overlays`);
  }
}

console.log('squad-queue: commit = one by one (60 seeds), window prefix, atomic undo, no double spend, lapse key, direct/combined actions, flag off ok');
