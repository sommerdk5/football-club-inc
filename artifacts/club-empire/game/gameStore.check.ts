import assert from 'node:assert/strict';
import { act, advance, createGame, leagueEligibility, type Game } from './engine';
import { createSelection, createStore, shallowEqual, shareStructure, subscribeSelected } from './gameStore';
import { groundsViewEqual, sameIgnoringTick, stockViewEqual, TICK_FIELDS } from './gameViews';
import { officePrice } from './offices';
import { simulateSeasonsCarry } from './sim';

// The live-game store behind useGameSelector: per-second ticks must only reach
// subscribers whose selected slice changed, and structural sharing must never
// change what is saved.

const start = 1_700_000_000_000;

/** Mirrors GameProvider.commit: share unchanged subtrees, then publish. */
function commit(store: ReturnType<typeof createStore<Game | null>>, next: Game) {
  const shared = shareStructure(store.getState(), next) as Game;
  assert.equal(JSON.stringify(shared), JSON.stringify(next), 'shared state serializes exactly like the engine output');
  store.setState(shared);
  return shared;
}

function counter<T>(store: ReturnType<typeof createStore<Game | null>>, selector: (g: Game) => T, isEqual?: (a: T, b: T) => boolean) {
  const c = { renders: 0 };
  subscribeSelected(store, (g) => selector(g!), () => { c.renders++; }, isEqual);
  return c;
}

// 1. Store basics: same value does not notify; unsubscribe works.
{
  const s = createStore(1);
  let n = 0;
  const off = s.subscribe(() => n++);
  s.setState(1);
  assert.equal(n, 0);
  s.setState(2);
  assert.equal(n, 1);
  off();
  s.setState(3);
  assert.equal(n, 1);
}

// 2. shareStructure keeps identity of unchanged parts and returns prev when nothing changed.
{
  const g = createGame(start);
  const next = advance(g, 1);
  assert.notEqual(next.players, g.players, 'the engine clones everything on a tick');
  const shared = shareStructure(g, next);
  assert.equal(shared.players, g.players, 'unchanged roster keeps its identity');
  assert.equal(shared.club, g.club);
  assert.equal(shared.stadium, g.stadium);
  assert.notEqual(shared, g, 'the root changes because cash/time moved');
  assert.deepEqual(shared, next);
  const clone = JSON.parse(JSON.stringify(g)) as Game;
  assert.equal(shareStructure(g, clone), g, 'deep-equal input returns the previous object');
  // Key added/removed and array length changes are detected.
  assert.deepEqual(shareStructure({ a: 1 } as Record<string, number>, { a: 1, b: 2 }), { a: 1, b: 2 });
  assert.deepEqual(shareStructure({ a: 1, b: 2 } as Record<string, number>, { a: 1 }), { a: 1 });
  assert.deepEqual(shareStructure([1, 2], [1, 2, 3]), [1, 2, 3]);
  assert.deepEqual(shareStructure([1, 2, 3], [1, 2]), [1, 2]);
}

// 3. createSelection: memoized per (state, selector); equal results keep the previous reference.
{
  const sel = createSelection<{ n: number }, { even: boolean }>(shallowEqual);
  const f = (s: { n: number }) => ({ even: s.n % 2 === 0 });
  const s1 = { n: 2 };
  const a = sel.get(s1, f);
  assert.equal(sel.get(s1, f), a, 'same state and selector: cached');
  assert.equal(sel.get({ n: 4 }, f), a, 'equal result keeps the previous reference');
  assert.notEqual(sel.get({ n: 5 }, f), a);
}

// 4. One simulated minute of ticks: only tick-driven subscribers re-render.
{
  const store = createStore<Game | null>(null);
  let g = commit(store, createGame(start));
  const cash = counter(store, (x) => x.cash);
  const club = counter(store, (x) => x.club);
  const roster = counter(store, (x) => x.players);
  const screen = counter(store, (x) => x, sameIgnoringTick);
  const grounds = counter(store, (x) => x, groundsViewEqual);
  const stock = counter(store, (x) => x, stockViewEqual);
  const whole = counter(store, (x) => x); // what every useGame() consumer used to do
  for (let i = 0; i < 60; i++) g = commit(store, advance(g, 1));
  console.log(`60 ticks: whole-game ${whole.renders}, cash ${cash.renders}, screen ${screen.renders}, grounds ${grounds.renders}, stock ${stock.renders}, club ${club.renders}, roster ${roster.renders}`);
  assert.equal(whole.renders, 60, 'old behaviour: every tick re-rendered every consumer');
  assert.equal(cash.renders, 60, 'the cash readout follows every tick');
  assert.equal(club.renders, 0);
  assert.equal(roster.renders, 0);
  assert.equal(screen.renders, 0, 'screens that ignore tick fields do not re-render on ticks');
  assert.equal(grounds.renders, 0, 'the grounds map does not re-render on quiet ticks');

  // A real change reaches them exactly once.
  const before = screen.renders;
  g = commit(store, act(g, { type: 'club', club: { ...g.club, name: 'Renamed FC' } }).game);
  assert.equal(g.club.name, 'Renamed FC');
  assert.equal(screen.renders, before + 1);
  assert.equal(club.renders, 1);
  assert.equal(roster.renders, 0, 'the roster subtree keeps its identity');

  // A no-op commit (failed action returns its input) notifies nobody.
  const cashBefore = cash.renders;
  g = commit(store, act(g, { type: 'sell', id: -1 }).game);
  assert.equal(cash.renders, cashBefore);
}

// 5. The grounds map does follow cash where it shows it: an office lot turning buildable.
{
  const g = createGame(start);
  const price = officePrice(g, 'recruitment');
  const poor = { ...g, cash: price - 1 }, rich = { ...g, cash: price + 1 }, richer = { ...g, cash: price + 2 };
  assert.equal(groundsViewEqual(poor, rich), false, 'affordability flip re-renders the map');
  assert.equal(groundsViewEqual(rich, richer), true, 'more cash alone does not');
  assert.equal(sameIgnoringTick(poor, rich), true);
  assert.equal(sameIgnoringTick(g, { ...g, league: { ...g.league, matchTimer: g.league.matchTimer + 1 } }), true, 'matchTimer is a tick field');
  assert.equal(sameIgnoringTick(g, { ...g, league: { ...g.league, round: g.league.round + 1 } }), false);
  assert.equal(sameIgnoringTick(g, { ...g, fans: g.fans + 1 }), false);
}

// 6. A developed club with league matches running: ten minutes of ticks. Screens
//    re-render exactly when a non-tick field changed (a match, a recruit, ...).
{
  let g = simulateSeasonsCarry(createGame(start), 2, 'manager').game;
  assert.ok(leagueEligibility(g).eligible, 'the simulated club plays league matches');
  const store = createStore<Game | null>(null);
  g = commit(store, g);
  const screen = counter(store, (x) => x, sameIgnoringTick);
  const grounds = counter(store, (x) => x, groundsViewEqual);
  const whole = counter(store, (x) => x);
  const strip = (x: Game) => {
    const o: Record<string, unknown> = { ...x, league: { ...x.league, matchTimer: 0 } };
    for (const k of TICK_FIELDS) delete o[k];
    return JSON.stringify(o);
  };
  let expected = 0;
  for (let i = 0; i < 600; i++) {
    const before = strip(g);
    g = commit(store, advance(g, 1));
    if (strip(g) !== before) expected++;
  }
  console.log(`600 ticks, developed club (${g.players.length} players): whole-game ${whole.renders}, screen ${screen.renders} (expected ${expected}), grounds ${grounds.renders}`);
  assert.equal(screen.renders, expected, 'screens re-render exactly on real (non-tick) changes');
  assert.ok(screen.renders < whole.renders / 5, 'far fewer re-renders than one per tick');
  assert.ok(grounds.renders < whole.renders / 5, 'grounds map re-renders far less than once per tick');
}

console.log('gameStore checks passed');
