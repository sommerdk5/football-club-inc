import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { act, advance, capacities, count, createGame, economy, recruitPrice, suggestions, unlockPrice, type Action, type Game } from './engine';
import { isFeatureEnabled } from './contracts';
import { clubWith } from './league/testSupport';
import { formatMoney } from './money';
import { CAPACITY_KEYS } from './engine';
import { clubSteps } from '../components/club/clubModel';
import {
  actionBlock, bottleneck, goalStageHint, makeRoomAction, dockTapAllowed, dockKey, goalKey, guardSeen, DOCK_SWITCH_GUARD_MS, liveCta, capacityAfter, cashLock, makeRoom, nextGoal, roadSteps, roomText, signLock, type GoalId, type NextGoal,
} from '../components/onboardingGoal';

// F1 (round 3, flag onboarding.roadFirst): next goal, locked reasons, no dead ends, and scripted
// naive players over the first 5/15/30/60 minutes with flag OFF and ON (fake clock: the engine is
// advanced second by second; nothing waits on real time). Results: CLAUDE_REVIEW/impl/runde3/f1-foerste-time.md.

let passed = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); passed++; };
const eq = <T>(a: T, b: T, msg: string) => { assert.deepEqual(a, b, msg); passed++; };
const START = 1_700_000_000_000;

ok(!isFeatureEnabled('onboarding.roadFirst'), 'onboarding.roadFirst compiled OFF');

// 1. Flag OFF: the RC road list exactly (same as clubModel.clubSteps / FirstSteps.tsx).
const offParity = (g: Game, where: string) => eq(JSON.parse(JSON.stringify(roadSteps(g, false))), JSON.parse(JSON.stringify(clubSteps(g))), `OFF road = RC list (${where})`);
offParity(createGame(START), 'new club');

// 2. Next goal across onboarding states.
const goalOf = (g: Game) => nextGoal(g);
const runs = (g: Game, n: NextGoal) => n.cta.kind !== 'action' || act({ ...g, cash: 1e9 }, n.cta.action).game !== g;
{
  let g = createGame(START);
  let n = goalOf(g);
  eq([n.id, n.step, n.kicker], ['train-first', 'training', 'Road to league football · 1/5'], 'new club: train the first player, 1/5 (space already fits)');
  ok(n.cta.kind === 'action' && n.cta.action.type === 'upgrade' && n.cta.cost === 2 && n.blocked === null, 'one tap, existing price $2');
  ok(/^Train .+ to level 2$/.test(n.title), `title names the player (${n.title})`);
  g = act(g, (n.cta as { action: Action }).action).game;
  n = goalOf(g);
  eq([n.id, n.step, n.progress], ['make-room', 'senior', { done: 2, total: 5 }], 'trained: squad full 5/5 → make room (not a grey "Sign a player")');
  ok(n.cta.kind === 'action' && n.cta.action.type === 'buy' && n.cta.action.key === 'coaches' && n.cta.cost === 8, 'make room = the engine\'s own capacity pick (+ Coach $8, as the HUD chip)');
  ok(n.detail.includes('5/5') && n.detail.includes('limit the squad to 5'), `make-room says why (${n.detail})`);
  g = act(act(act(g, { type: 'buy', key: 'coaches' }).game, { type: 'buy', key: 'balls' }).game, { type: 'buy', key: 'equipment' }).game;
  n = goalOf(g);
  eq(n.id, 'grow-sign', 'room again: sign players towards 11');
  ok(n.cta.kind === 'action' && n.cta.action.type === 'recruit' && n.title === 'Sign players: 5/11', n.title);
}
{
  // 12 Youth, one at level 6, clubhouse still at level 2 → build it, then open Talent.
  let g = clubWith(1, [0, 12, 0, 0, 0], { level: (_d, i) => (i === 0 ? 6 : 4) });
  g.facilities = { ...g.facilities, clubhouse: 2, lockers: 3, pitch: 3 };
  let n = goalOf(g);
  eq([n.id, n.title], ['dept-facility', 'Build Clubhouse level 3'], 'Talent needs clubhouse 3');
  g.facilities = { ...g.facilities, clubhouse: 3 };
  n = goalOf(g);
  eq([n.id, n.title], ['dept-open', 'Open Talent'], 'facilities ready: open Talent');
  ok(n.cta.kind === 'action' && n.cta.cost === unlockPrice(g, 2) && runs(g, n), `Open Talent at its existing price (${n.cta.kind === 'action' ? n.cta.cost : ''})`);
  g = clubWith(1, [12, 0, 0, 0, 0], { level: () => 2 });
  n = goalOf(g);
  eq([n.id, n.title], ['dept-train', 'Train a Children player to level 3'], 'nobody at level 3 yet: train one');
  ok(n.detail.includes('lets you open Youth'), n.detail);
  g = clubWith(1, [0, 12, 4, 0, 0], { level: (d) => (d === 2 ? 10 : 7) });
  g.unlocked = [true, true, true, true, false];
  g.facilities = { ...g.facilities, clubhouse: 3, lockers: 3, pitch: 3 };
  n = goalOf(g);
  eq(n.id, 'promote', 'Talent players at level 10 and Academy open: promote (free)');
  ok(n.cta.kind === 'action' && n.cta.cost === 0 && runs(g, n), 'promotion runs');
  n = goalOf(clubWith(1, [0, 12, 4, 0, 0], { level: (d) => (d === 2 ? 9 : 5) }));
  eq(n.title, 'Train a Talent player to level 10', 'Academy locked: train a Talent player to 10');
  const aca = clubWith(2, [0, 0, 0, 12, 0], { level: () => 14 });
  aca.unlocked = [true, true, true, true, false];
  n = goalOf(aca);
  eq(n.title, 'Train an Academy player to level 15', 'article before a vowel');
  const all = clubWith(3, [0, 0, 4, 6, 3], { level: (d) => (d === 4 ? 20 : d === 3 ? 12 : 8) });
  all.unlocked = [true, true, true, true, true];
  n = goalOf(all);
  eq([n.id, n.title], ['develop', 'Senior squad: 3/11'], 'all open, 3 Seniors: develop the most advanced player');
  ok(n.cta.kind === 'action' && n.cta.action.type === 'upgrade' && runs(all, n), 'develop is one training tap');
  const xi = clubWith(4, [0, 0, 0, 0, 12], { level: () => 20 });
  n = goalOf(xi);
  eq([n.id, n.step, n.progress?.done], ['stadium', 'stadium', 3], 'ON: Senior XI first, then the stadium (3/5)');
  ok(n.cta.kind === 'action' && n.cta.action.type === 'build-stadium' && n.cta.cost === 150, 'stadium at its existing price');
  eq(roadSteps(xi, false).find((s) => s.id === 'senior')!.done, false, 'OFF keeps the RC meaning of the senior step (eligibility incl. stadium)');
  const reg = clubWith(5, [0, 0, 0, 0, 12], { level: () => 20, senior: true });
  n = goalOf(reg);
  eq([n.id, n.cta.kind], ['first-match', 'route'], 'registered: watch the first match (League)');
  const played = advance(reg, 6 * 60);
  ok(played.league.reports.length > 0, 'a match was played');
  n = goalOf(played);
  eq([n.id, n.title], ['league', 'Finish 1st to reach Division 19'], 'after the road: the Senior league ambition');
  eq(nextGoal(played, { stage: 2, next: { name: 'Enclosed stadium', hint: 'Raise the average stand level to 3 (now 1).', reachable: true } }).id, 'stage', 'with stadium stages: the next stage first');
  const over = clubWith(6, [12, 0, 0, 0, 0], { level: () => 1 });
  over.facilities = { ...over.facilities, balls: 8 };
  n = goalOf(over);
  eq([n.id, n.step], ['restore-space', 'space'], 'over capacity: restore room first (step 1 of the road)');
  for (const g of [all, xi, reg, played, over]) offParity(g, 'state');
}

// 3. Locked reasons: why, and what unlocks it.
eq(cashLock(3, 1, 4.45), 'Needs $2.00 more: about 27 s at $4.45/min.', 'short of cash: amount and ETA from net income');
eq(cashLock(150, 10, 6), 'Needs $140 more: about 24 min at $6.00/min.', 'minutes');
eq(cashLock(500, 0, 3), 'Needs $500 more: about 2 h 47 min at $3.00/min.', 'hours');
eq(cashLock(20, 5, -1), 'Needs $15.00 more. Income is not positive right now: reduce costs in Business.', 'no ETA without positive income');
eq(cashLock(5, -2, 3), 'Cash is below $0. Purchases unlock once income brings it back above zero.', 'debt');
eq(cashLock(2, 5, 1), null, 'affordable: no lock');
{
  const g = createGame(START);
  eq(signLock(g), { why: 'Squad full: 5/5 places.', unlock: 'Coaches, balls and kit all limit the squad to 5: raise each one.' }, 'sign locked at start: why + which facilities');
  const g2 = act(act(g, { type: 'buy', key: 'coaches' }).game, { type: 'buy', key: 'balls' }).game;
  eq(bottleneck(g2), 'equipment', 'kit is the last limit');
  eq(capacityAfter(g2, 'equipment'), 10, 'kit +5 → 10 places');
  eq(roomText(makeRoom(g2)), '+ Kit raises the limit to 10.', 'single limit: says the new limit');
  eq(signLock(act(g2, { type: 'buy', key: 'equipment' }).game), null, 'room: sign is not locked');
  eq(actionBlock(g, { type: 'unlock', department: 1 }), 'A player at level 3 in the previous department is required.', 'non-cash lock: engine reason');
  eq(actionBlock(g, { type: 'buy', key: 'balls' }), null, 'cash is never a block (shown live instead)');
}

// 4. Scripted naive players, first 60 minutes, fake clock. Taps every 30 s.
type Persona = 'A' | 'B';
type Row = { min: number; players: string; depts: string; seniors: number; road: string; goal: string; lock: string; idle: number; dead: number };
const DEPT = ['C', 'Y', 'T', 'A', 'S'];
function play(persona: Persona, on: boolean, minutes = 60): { rows: Row[]; maxIdle: number; dead: number; stuckAt: number | null; blockedSeen: number } {
  let g = createGame(START);
  let lastProgress = 0, maxIdle = 0, dead = 0, blockedSeen = 0;
  let stuckAt: number | null = null;
  const rows: Row[] = [];
  const tap = (a: Action | null): boolean => {
    if (!a) { dead++; return false; }
    const r = act(g, a);
    if (r.game === g) { dead++; return false; }
    g = r.game; return true;
  };
  /** Dock left: OFF = "Sign a player" (grey and dead when full); ON = Sign, or "Make room" when full. */
  const dockLeft = (): Action | null => {
    const full = count(g) >= capacities(g).total;
    if (!full) return { type: 'recruit' };
    return on ? { type: 'buy', key: makeRoom(g).key } : null;
  };
  for (let s = 1; s <= minutes * 60; s++) {
    g = advance(g, 1);
    if (s % 30 === 0) {
      let progressed = false;
      if (persona === 'A') {
        // Product review method: "Train …", "Sign a player" and "+ Coaches" only.
        const train = suggestions(g).find((q) => q.id === 'train');
        if (train && g.cash >= train.cost) progressed = tap(train.action) || progressed;
        progressed = tap(dockLeft()) || progressed;
        const coach = suggestions(g).find((q) => q.label === '+ Coaches');
        if (coach && g.cash >= coach.cost) progressed = tap(coach.action) || progressed;
        // ON: the next-goal card is the first thing on screen; this player taps it too.
        if (on) { const n = nextGoal(g); if (n.cta.kind === 'action' && g.cash >= n.cta.cost) progressed = tap(n.cta.action) || progressed; }
      } else if (on) {
        // Follows the visible next goal, then the dock button.
        const n = nextGoal(g);
        if (n.blocked) blockedSeen++;
        if (n.cta.kind === 'action' && g.cash >= n.cta.cost) progressed = tap(n.cta.action) || progressed;
        progressed = tap(dockLeft()) || progressed;
      } else {
        // OFF: no goal above the fold; follows the first affordable HUD shortcut, then the dock button.
        const q = suggestions(g).find((x) => g.cash >= x.cost);
        if (q) progressed = tap(q.action) || progressed;
        progressed = tap(dockLeft()) || progressed;
      }
      if (progressed) { maxIdle = Math.max(maxIdle, s - lastProgress); lastProgress = s; }
      if (stuckAt === null && s - lastProgress >= 600) stuckAt = Math.round(s / 60);
    }
    if ([5, 15, 30, 60].includes(s / 60)) {
      const steps = roadSteps(g, on);
      const n = nextGoal(g);
      const offStep = roadSteps(g, false).find((x) => !x.done);
      rows.push({
        min: s / 60, players: `${count(g)}/${capacities(g).total}`, depts: g.unlocked.map((u, i) => (u ? DEPT[i] : '·')).join(''), seniors: count(g, 4),
        road: `${steps.filter((x) => x.done).length}/5`,
        goal: on ? n.title : `(intet over folden) · under kortet: ${offStep?.title ?? '–'}`,
        lock: on ? (n.blocked ?? (n.cta.kind === 'action' ? cashLock(n.cta.cost, g.cash, economy(g).net) : null) ?? '–') : (count(g) >= capacities(g).total ? 'Sign a player grå → toast «… in Business»' : '–'),
        idle: Math.round(Math.max(maxIdle, s - lastProgress) / 60), dead,
      });
    }
  }
  return { rows, maxIdle: Math.max(maxIdle, minutes * 60 - lastProgress), dead, stuckAt, blockedSeen };
}
const results: Record<string, ReturnType<typeof play>> = {};
for (const persona of ['A', 'B'] as const) for (const on of [false, true]) results[`${persona}-${on ? 'ON' : 'OFF'}`] = play(persona, on);

ok(results['A-OFF'].stuckAt !== null && results['A-OFF'].rows[1].players === '5/5', 'baseline reproduced: the review\'s naive player is stuck at 5/5 with the flag OFF');
for (const k of ['A-ON', 'B-ON']) {
  const r = results[k];
  ok(r.stuckAt === null && r.maxIdle < 600, `${k}: never stuck (longest wait ${r.maxIdle} s)`);
  ok(r.blockedSeen === 0, `${k}: the next goal is never a dead end (no non-cash block)`);
  const by = k === 'B-ON' ? 1 : 2; // the goal follower within 15 min, the review's script within 30 min
  ok(r.rows[by].depts.startsWith('CY'), `${k}: Youth is open within ${r.rows[by].min} minutes (${r.rows[by].depts})`);
  ok(r.dead < results['A-OFF'].dead, `${k}: fewer dead taps than the OFF baseline (${r.dead} vs ${results['A-OFF'].dead})`);
}
ok(results['B-ON'].rows[3].depts === 'CYTA·' || results['B-ON'].rows[3].depts === 'CYTAS', `goal follower reaches Academy within 60 minutes (${results['B-ON'].rows[3].depts})`);

// Sampled states of every run: always a goal, its action really runs (with enough cash), OFF parity.
for (const on of [false, true]) {
  let g = createGame(START + 9);
  for (let s = 30; s <= 3600; s += 30) {
    g = advance(g, 30);
    const n = nextGoal(g);
    ok(!!n && n.title.length > 0 && (n.blocked !== null || runs(g, n)), `goal at ${s}s is actionable or says why`);
    offParity(g, `t=${s}s`);
    const q = suggestions(g).find((x) => g.cash >= x.cost);
    if (q) g = act(g, q.action).game;
  }
}

// 4b. Owner rules (round 3): Make room never removes a player; every action button shows its price.
{
  const priced = (n: NextGoal) => n.cta.kind !== 'action' || (n.cta.cost === 0 ? /· Free( rescue)?$/.test(n.cta.label) : n.cta.label.includes(formatMoney(n.cta.cost)));
  const states: Game[] = [];
  for (const on of [false, true]) {
    let g = createGame(START + 21);
    for (let s = 30; s <= 3600; s += 30) {
      g = advance(g, 30);
      states.push(g);
      const n = nextGoal(g);
      if (n.cta.kind === 'action' && g.cash >= n.cta.cost) g = act(g, n.cta.action).game;
      if (on) g = act(g, count(g) >= capacities(g).total ? makeRoomAction(g) : { type: 'recruit' }).game;
    }
  }
  states.push(clubWith(1, [0, 12, 4, 0, 0], { level: (d) => (d === 2 ? 10 : 7) }), clubWith(4, [0, 0, 0, 0, 12], { level: () => 20 }));
  for (const g of states) {
    const a = makeRoomAction(g);
    ok(a.type === 'buy' && (CAPACITY_KEYS as readonly string[]).includes(a.key), 'Make room is always a capacity purchase');
    const r = act({ ...g, cash: 1e9 }, a).game;
    ok(r.players.length === g.players.length && r.players.every((p, i) => p.id === g.players[i].id), 'Make room never sells, releases or moves a player');
    const n = nextGoal(g);
    ok(priced(n), `goal button shows its price before the action ("${n.cta.label}")`);
    ok(n.cta.kind !== 'action' || !['sell', 'downsize'].includes(n.cta.action.type), 'the goal button never sells or downsizes');
  }
  const fsrc = readFileSync('components/FirstSteps.tsx', 'utf8');
  const dock = fsrc.slice(fsrc.indexOf('export function DockSignButton'));
  ok(!/'sell'|'downsize'|confirm/.test(dock) && dock.includes('onPress={guarded(() => dispatch(makeRoomAction(game)))}'), 'dock Make room dispatches only the capacity purchase');
  ok(dock.includes('sub={`${r.label} ${money(r.cost)} · ${total}/${cap}`}') && dock.includes("sub={`${cost === 0 ? 'Free rescue' : money(cost)} · ${total}/${cap}`}"), 'dock buttons show their price on the button');
}

// 4c. Review fixes R1/R2 (r3-onboarding @ 5cc6e02).
{
  // R1: Make room dispatches exactly the engine's capacity purchase (buy, bottleneck key, its price).
  for (const g of [createGame(START), act(createGame(START), { type: 'buy', key: 'coaches' }).game, clubWith(8, [10, 0, 0, 0, 0], { level: () => 1 })]) {
    const full = { ...g, facilities: { ...g.facilities } };
    const r = makeRoom(full);
    eq(makeRoomAction(full), { type: 'buy', key: r.key }, `Make room = buy ${r.key}`);
    const hud = suggestions(full).find((q) => q.id === 'cap');
    if (count(full) >= capacities(full).total) eq([hud?.action, hud?.cost, hud?.label], [{ type: 'buy', key: r.key }, r.cost, r.label], 'same purchase, price and label as the HUD chip');
    const paid = act({ ...full, cash: 1000 }, makeRoomAction(full)).game;
    eq(1000 - paid.cash, r.cost, 'engine charges the shown price');
  }
  // R1: tap guard after the dock button changes meaning.
  const t0 = 50_000;
  ok(dockTapAllowed(-Infinity, t0), 'no change seen: taps allowed');
  ok(!dockTapAllowed(t0, t0) && !dockTapAllowed(t0, t0 + DOCK_SWITCH_GUARD_MS - 1), 'taps ignored right after Sign → Make room');
  ok(dockTapAllowed(t0, t0 + DOCK_SWITCH_GUARD_MS), 'taps work again after the guard');
  eq(DOCK_SWITCH_GUARD_MS, 1000, 'guard ≈ 1 s');
  const fsrc = readFileSync('components/FirstSteps.tsx', 'utf8');
  const dock = fsrc.slice(fsrc.indexOf('export function DockSignButton'));
  ok(dock.includes('seen.current = guardSeen(seen.current, dockKey(mode, cost, r), Date.now());') && dock.includes('if (dockTapAllowed(seen.current!.at, Date.now())) fn();')
    && dock.includes("onPress={guarded(() => dispatch({ type: 'recruit' }))}"), 'both dock actions go through the guard');
  // R2: in debt with room the card prices the signing as the engine charges it (free rescue).
  const base = act(act(act(createGame(START), { type: 'buy', key: 'coaches' }).game, { type: 'buy', key: 'balls' }).game, { type: 'buy', key: 'equipment' }).game;
  const debt = { ...base, cash: -3, players: base.players.map((p, i) => (i === 0 ? { ...p, level: 2 } : p)) };
  const n = nextGoal(debt);
  ok(n.cta.kind === 'action' && n.cta.action.type === 'recruit', 'debt with room: goal is a signing');
  const live = liveCta(n.cta, debt);
  const charged = debt.cash - act(debt, { type: 'recruit' }).game.cash;
  ok(live.kind === 'action' && live.cost === charged && live.cost === recruitPrice(debt) && live.cost === 0, `card price = engine charge (${charged})`);
  eq(live.kind === 'action' ? live.label : '', 'Sign a player · Free rescue', 'shown as Free rescue, like the dock');
  eq(cashLock(live.kind === 'action' ? live.cost : 1, debt.cash, 1), null, 'no "below $0" lock on a free signing');
  const paidSign = liveCta(n.cta, { ...debt, cash: 10 });
  ok(paidSign.kind === 'action' && paidSign.cost === 2 && paidSign.label === 'Sign a player · $2.00', 'with cash the normal price');
  ok(fsrc.includes('const cta = signPrice >= 0 ? withRecruitPrice(goal.cta, signPrice) : goal.cta;') && fsrc.includes('const lock = useCashLock(cta);'), 'card uses the live price for button and lock');
}

// 4d. Final review M1: the next-goal card has the same tap guard as the dock.
{
  // Squad 9/10: "Sign a player" fills the squad; the same button then becomes "+ Coaches".
  const base = clubWith(31, [9, 0, 0, 0, 0], { level: (_d, i) => (i === 0 ? 2 : 1) });
  base.facilities = { ...base.facilities, coaches: 2, balls: 10, equipment: 10, lockers: 1, pitch: 1, clubhouse: 1 };
  base.cash = 100;
  /** Double tap on the card: tap 1 at t, re-render, tap 2 at t + gap. `guard` false = the mutation (no guard). */
  const doubleTap = (gap: number, guard: boolean) => {
    let g = base, seen: ReturnType<typeof guardSeen> | null = null;
    const t = 10_000;
    const render = (now: number) => { const n = nextGoal(g); seen = guardSeen(seen, goalKey(n), now); return n; };
    const tap = (now: number) => {
      const n = render(now);
      if (guard && !dockTapAllowed(seen!.at, now)) return null;
      if (n.cta.kind === 'action') g = act(g, n.cta.action).game;
      return n.cta.label;
    };
    render(t - 5000);
    const first = tap(t);
    render(t + 16); // the store update re-renders the card
    const second = tap(t + gap);
    return { first, second, g };
  };
  const shown = nextGoal(base);
  eq([shown.id, shown.cta.label], ['grow-sign', 'Sign a player · $2.00'], '9/10: the card offers a signing');
  const guarded = doubleTap(150, true);
  ok(guarded.first === 'Sign a player · $2.00' && guarded.second === null, 'double tap: the second tap is ignored');
  eq(guarded.g.facilities, base.facilities, 'no facility bought by the double tap');
  eq(count(guarded.g), 10, 'only the signing happened');
  const mutant = doubleTap(150, false);
  ok(/^\+ Coaches · /.test(mutant.second ?? '') && mutant.g.facilities.coaches === 3, `without the guard the second tap buys a coach (${mutant.second}): the guard is what prevents it`);
  const later = doubleTap(DOCK_SWITCH_GUARD_MS + 20, true);
  ok(/^\+ Coaches · /.test(later.second ?? ''), 'a deliberate tap after the guard works');
  eq(guardSeen(null, 'a', 5), { key: 'a', at: -Infinity }, 'first render does not arm the guard');
  const src = readFileSync('components/FirstSteps.tsx', 'utf8');
  const card = src.slice(src.indexOf('export function NextGoalCard'), src.indexOf('export function DockSignButton'));
  ok(card.includes('seen.current = guardSeen(seen.current, goalKey({ id: goal.id, cta }), Date.now());') && card.includes('if (!dockTapAllowed(seen.current!.at, Date.now())) return;')
    && /onPress=\{run\}/.test(card) && (card.match(/dispatch\(/g) ?? []).length === 1, 'card: every press goes through the guard');
}

// 4f. Final review N2: the guard key changes whenever the button's target or price changes in place.
// Probe as in the review: 20 seeds, a goal follower tapping card and dock every few seconds; the card
// and dock are "rendered" every second and each change of what the button does (label, action with
// its target, price) between two renders must come with a new key. The old keys (goal id + action
// type, dock mode) are counted too, to show the probe sees the gap.
{
  type View = { key: string; old: string; what: string };
  const cardView = (g: Game): View => {
    const n = nextGoal(g);
    const cta = liveCta(n.cta, g);
    return { key: goalKey({ id: n.id, cta }), old: `${n.id}:${cta.kind === 'action' ? cta.action.type : 'route'}`,
      what: cta.kind === 'action' ? `${cta.label}|${JSON.stringify(cta.action)}|${cta.cost}` : `${cta.label}|${JSON.stringify(cta.route)}` };
  };
  const dockView = (g: Game): View => {
    const total = count(g), cap = capacities(g).total, cost = recruitPrice(g);
    const mode = total < cap ? 'sign' : 'room';
    const r = mode === 'room' ? makeRoom(g) : null;
    return { key: dockKey(mode, cost, r), old: mode, what: r ? `room|${r.label}|${JSON.stringify(makeRoomAction(g))}|${r.cost}` : `sign|${cost}` };
  };
  let changes = 0, unguarded = 0, oldUnguarded = 0, dockChanges = 0, dockUnguarded = 0, dockOld = 0;
  for (let seed = 1; seed <= 20; seed++) {
    let g = createGame(START + seed * 7919);
    const every = 5 + (seed % 7) * 4; // 5..29 s between taps
    let pc = cardView(g), pd = dockView(g);
    for (let s = 1; s <= 30 * 60; s++) {
      g = advance(g, 1);
      if (s % every === 0) {
        const n = nextGoal(g);
        const cta = liveCta(n.cta, g);
        if (cta.kind === 'action' && g.cash >= cta.cost) g = act(g, cta.action).game;
        const room = count(g) >= capacities(g).total;
        const a: Action = room ? makeRoomAction(g) : { type: 'recruit' };
        if (g.cash >= (room ? makeRoom(g).cost : recruitPrice(g))) g = act(g, a).game;
      }
      const c = cardView(g), d = dockView(g);
      if (c.what !== pc.what) { changes++; if (c.key === pc.key) unguarded++; if (c.old === pc.old) oldUnguarded++; }
      if (d.what !== pd.what) { dockChanges++; if (d.key === pd.key) dockUnguarded++; if (d.old === pd.old) dockOld++; }
      pc = c; pd = d;
    }
  }
  ok(changes > 100 && oldUnguarded > 0, `probe sees card changes (${changes}) and the old key's gap (${oldUnguarded} unguarded)`);
  eq(unguarded, 0, `card: 0 unguarded target/price changes in 20 seeds (${changes} changes)`);
  ok(dockChanges > 20 && dockOld > 0, `probe sees dock changes (${dockChanges}) and the old key's gap (${dockOld} unguarded)`);
  eq(dockUnguarded, 0, `dock: 0 unguarded target/price changes in 20 seeds (${dockChanges} changes)`);
  // The case from the review: same goal id, facility switches in place → new key, guard armed.
  const kit = { id: 'make-room' as GoalId, cta: { kind: 'action' as const, label: '+ Kit · $5.00', action: { type: 'buy', key: 'equipment' } as Action, cost: 5 } };
  const lockers = { id: 'make-room' as GoalId, cta: { kind: 'action' as const, label: '+ Lockers · $10.00', action: { type: 'buy', key: 'lockers' } as Action, cost: 10 } };
  const g0 = guardSeen(guardSeen(null, goalKey(kit), 0), goalKey(lockers), 100);
  ok(!dockTapAllowed(g0.at, 150), 'Kit → Lockers under one goal id arms the guard');
  ok(goalKey({ ...kit, cta: { ...kit.cta, cost: 6 } }) !== goalKey(kit), 'a price change alone is a new key');
  ok(dockKey('room', 2, { key: 'equipment', cost: 5 }) !== dockKey('room', 2, { key: 'lockers', cost: 10 }) && dockKey('sign', 2, null) !== dockKey('sign', 3, null), 'dock key names facility and price');
  console.log(`  N2 probe: card ${changes} changes (old key: ${oldUnguarded} unguarded, new: ${unguarded}); dock ${dockChanges} changes (old: ${dockOld}, new: ${dockUnguarded})`);
}

// N-2: "Open Stadium" title case only on the flag-ON path; RC text unchanged with the flag OFF.
{
  const g = createGame(START);
  eq(roadSteps(g, true).find((x) => x.id === 'stadium')!.action, 'Open Stadium', 'ON road: "Open Stadium"');
  eq(roadSteps(g, false).find((x) => x.id === 'stadium')!.action, 'Open stadium', 'OFF road: RC text');
  const gu = readFileSync('components/GroundUpgrade.tsx', 'utf8');
  ok(gu.includes("label={roadFirst ? 'Open Stadium' : 'Open stadium'}") && gu.includes("const roadFirst = useFeatureFlag('onboarding.roadFirst');"), 'GroundUpgrade: title case only with the flag ON');
  ok(readFileSync('components/FirstSteps.tsx', 'utf8').includes("done: game.stadiumOwned, action: 'Open stadium',"), 'RC FirstSteps (flag OFF only) keeps its text');
}

// 4e. Visual review I-6: the next-goal card and the stadium goal card never contradict each other.
{
  const built = advance(clubWith(5, [0, 0, 0, 0, 12], { level: () => 20, senior: true }), 6 * 60);
  const stage = { stage: 2, next: { name: 'Enclosed stadium', hint: 'Raise the average stand level to 3 (now 1).', reachable: true } };
  for (const g of [built, advance(built, 3600)]) {
    const n = nextGoal(g, goalStageHint(stage, true));
    ok(n.id !== 'stage' && !/stand|stadium stage/i.test(`${n.kicker} ${n.title} ${n.detail}`), `stadium goal card on: no stadium-stage advice on the next-goal card (${n.title})`);
    eq(nextGoal(g, goalStageHint(stage, false)).id, 'stage', 'stadium goal card off: the WP15 stage goal as before');
  }
  ok(nextGoal(built, stage).cta.label === 'Open Stadium', 'same casing as the stadium goal card');
  const card = readFileSync('components/club/StadiumGoalCard.tsx', 'utf8');
  ok(card.includes('label="Open Stadium"'), 'stadium goal card button: "Open Stadium"');
  ok(readFileSync('components/FirstSteps.tsx', 'utf8').includes("nextGoal(game, goalStageHint(stage, stadiumCard))") && readFileSync('components/FirstSteps.tsx', 'utf8').includes("useFeatureFlag('club.stadiumGoal')"), 'card reads club.stadiumGoal');
}

// 5. Wiring (source scans): flag OFF renders the RC screens unchanged.
{
  const idx = readFileSync('app/(tabs)/index.tsx', 'utf8');
  ok(idx.includes('{onboarded && !roadFirst && <FirstSteps game={game} />}'), 'RC screen: FirstSteps list with the flag OFF');
  ok(idx.includes('{roadFirst && onboarded && <NextGoalCard game={game} />}') && idx.indexOf('<NextGoalCard') < idx.indexOf('<ClubGrounds'), 'RC screen: next goal above the map with the flag ON');
  ok(idx.includes('reason="Squad is at capacity. Add coaches, balls, kit, lockers or pitch in Business."'), 'RC sign button kept for OFF');
  const v2 = readFileSync('components/club/ClubScreenV2.tsx', 'utf8');
  ok(v2.includes('const next = onboarded && !roadFirst ? nextStepCard(game, stage.view) : null;'), 'WP15 next-step card with the flag OFF');
  ok(v2.indexOf('<NextGoalCard') < v2.indexOf('testID="stadium-card"'), 'WP15 screen: next goal above the stadium card with the flag ON');
  ok(v2.includes('{roadFirst ? <DockSignButton game={game} cost={cost} total={total} cap={cap.total} /> : ('), 'dock: RC sign button with the flag OFF');
  const fs = readFileSync('components/FirstSteps.tsx', 'utf8');
  ok(fs.includes("export function FirstSteps({ game }: { game: Game }) {") && fs.includes("title: 'Build your Senior stadium'"), 'RC FirstSteps list untouched');
}

// Optional (F1_LONG=1): the goal follower (B, flag ON) until league football, goal changes only.
if (process.env.F1_LONG) {
  let g = createGame(START);
  let last = '';
  for (let s = 1; s <= 6 * 3600; s++) {
    g = advance(g, 1);
    if (s % 30 === 0) {
      const n = nextGoal(g);
      if (n.cta.kind === 'action' && g.cash >= n.cta.cost) g = act(g, n.cta.action).game;
      const full = count(g) >= capacities(g).total;
      g = act(g, full ? { type: 'buy', key: makeRoom(g).key } : { type: 'recruit' }).game;
    }
    const n = nextGoal(g);
    if (n.title !== last) { console.log(`| ${(s / 60).toFixed(1)} | ${n.kicker} | ${n.title} |`); last = n.title; }
    if (n.id === 'league') break;
  }
}

const fmt = (k: string) => results[k].rows.map((r) => `| ${k} | ${r.min} | ${r.players} | ${r.depts} | ${r.seniors} | ${r.road} | ${r.goal} | ${r.lock} | ${r.idle} | ${r.dead} |`).join('\n');
if (process.env.F1_TABLE) console.log(['| Kørsel | Min | Spillere | Afd. | Senior | Road | Næste mål (synligt) | Låst / hvorfor | Længste stop (min) | Døde tryk |', '|---|---|---|---|---|---|---|---|---|---|', ...Object.keys(results).map(fmt)].join('\n'));
console.log(`onboarding-road: OFF = RC list, ${Object.keys(results).length} scripted runs × 60 min (A-OFF stuck at ${results['A-OFF'].stuckAt} min; ON never stuck), locked reasons, no dead ends — ${passed} assertions ok`);
