// F1 (round 3, flag onboarding.roadFirst): the ONE next goal on the Club screen, why an action is
// locked and what unlocks it. Pure: no React, no writes, no economy values of its own. Every goal
// is an EXISTING action at its EXISTING price (the same actions the HUD quick chips and Business
// already dispatch) or a route to an existing screen. Starting cash, prices and rules are untouched.
//
// Flag OFF: roadSteps(game, false) is the RC "Road to league football" list exactly (same steps,
// texts, order and routes as FirstSteps.tsx / clubModel.clubSteps); nothing else here is used.

import {
  act, atCap, canPromote, capacities, capacityBottlenecks, count, economy, facilityPrice, leagueEligibility, moneyMult, recruitPrice, unlockPrice, upgradeCost,
  type Action, type Game, type Player,
} from '../game/engine';
import { DEPARTMENTS } from '../game/config';
import { formatMoney as money } from '../game/money';
import { coachPrice, managerOn } from '../game/manager';

export type GoalRoute = { pathname: string; params?: Record<string, string> };
export type RoadStepId = 'space' | 'training' | 'stadium' | 'senior' | 'match';
export type RoadStep = { id: RoadStepId; title: string; detail: string; done: boolean; action: string; route: GoalRoute };

/** Minimum Senior squad for league football (engine leagueEligibility). */
const SENIOR_MIN = 11;

/**
 * "Road to league football". OFF (roadFirst false): the RC list, unchanged. ON: the same five steps,
 * but the Senior squad comes before the stadium (the order leagueEligibility checks them in), so
 * the guide never asks for a stadium that earns nothing until a Senior side exists.
 */
export function roadSteps(game: Game, roadFirst: boolean): RoadStep[] {
  const el = leagueEligibility(game);
  const used = count(game), cap = capacities(game).total;
  const space: RoadStep = { id: 'space', title: 'Training ground fits your squad', detail: `${used}/${cap} places used. Upgrade a training-ground facility to add capacity.`,
    done: used <= cap, action: 'Open Training Ground', route: { pathname: '/business', params: { tab: 'club' } } };
  const training: RoadStep = { id: 'training', title: 'Train your first player', detail: 'Open Squad, pick a player and train them to level 2.',
    done: game.players.some(p => p.level >= 2), action: 'Open Squad', route: { pathname: '/squad' } };
  const stadium: RoadStep = { id: 'stadium', title: 'Build your Senior stadium', detail: 'A one-time game-cash investment, with stands purchased separately.',
    done: game.stadiumOwned, action: 'Open stadium', route: { pathname: '/business', params: { tab: 'stadium' } } };
  const senior: RoadStep = { id: 'senior', title: `Build a Senior squad of ${el.minimum}`,
    detail: el.eligible ? 'Your Senior team is registered for league football.' : `${el.seniorCount}/${el.minimum} Senior players. ${el.reason}`,
    done: el.eligible, action: 'Open Squad', route: { pathname: '/squad' } };
  const match: RoadStep = { id: 'match', title: 'Watch your first league result',
    detail: el.eligible ? 'Your Senior team kicks off while the app is open.' : 'Unlocks once your Senior team is registered.',
    done: el.eligible && game.league.reports.length > 0, action: 'Open League', route: { pathname: '/league' } };
  // ON: "Senior squad" is done once 11 Seniors are registered-ready (all but the stadium), so the
  // stadium step that follows is the real next goal and not shown as finished out of order.
  if (!roadFirst) return [space, training, stadium, senior, match];
  const seniorReady = el.seniorCount >= el.minimum && game.unlocked[4];
  // N-2: title-case button text on the flag-ON path only (the OFF list above stays RC text).
  return [space, training, { ...senior, done: seniorReady || el.eligible }, { ...stadium, action: 'Open Stadium' }, match];
}

export type GoalCta =
  | { kind: 'action'; label: string; action: Action; cost: number }
  | { kind: 'route'; label: string; route: GoalRoute };

export type GoalId =
  | 'restore-space' | 'train-first' | 'promote' | 'grow-sign' | 'make-room' | 'dept-train' | 'dept-facility' | 'dept-open'
  | 'develop' | 'stadium' | 'first-match' | 'stage' | 'league';

export type NextGoal = {
  id: GoalId;
  /** Road step this goal serves (null after the road). */
  step: RoadStepId | null;
  kicker: string;
  title: string;
  /** Why this matters / what it leads to. One sentence. */
  detail: string;
  progress: { done: number; total: number } | null;
  cta: GoalCta;
  /** A non-cash reason the action cannot run (cash is checked live, see cashLock). */
  blocked: string | null;
};

/** Stadium stage summary the goal needs after the road (the WP15 stadiumStage view). */
export type StageHint = { stage: number; next: { name: string; hint: string; reachable: boolean } | null } | null;

const FACILITY_LABEL: Record<keyof Game['facilities'], string> = {
  coaches: 'Coaches', balls: 'Balls', equipment: 'Kit', lockers: 'Lockers', pitch: 'Pitch', clubhouse: 'Clubhouse', recruitment: 'Recruitment', social: 'SoMe center',
};
/** Same order and tie-break as the engine's capacity suggestion (engine.suggestions 'cap'). */
const CAP_ORDER = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const;
export type CapKey = typeof CAP_ORDER[number];

/** The facility that limits the squad (the engine's own pick for its "+ X" quick chip). */
export function bottleneck(game: Game): CapKey {
  const cap = capacities(game);
  return CAP_ORDER.reduce((a, k) => (cap[k] < cap[a] ? k : a), CAP_ORDER[0]);
}

/** Squad places after buying one level of `key` (what the purchase unlocks). */
export function capacityAfter(game: Game, key: CapKey): number {
  const step = key === 'balls' || key === 'equipment' ? 5 : 1;
  return capacities({ ...game, facilities: { ...game.facilities, [key]: game.facilities[key] + step } }).total;
}

/** Owner rule (round 3): "Make room" only ever BUYS capacity; it never sells, releases or downsizes
 *  anyone, so it needs no confirmation. The action it returns is always { type: 'buy', key: <capacity facility> }. */
export const makeRoomAction = (game: Game): Action => ({ type: 'buy', key: makeRoom(game).key });

export type RoomInfo = { key: CapKey; label: string; cost: number; now: number; after: number; limits: string[] };
/** "Make room": the bottleneck purchase, the places it unlocks and every facility at the limit. */
export function makeRoom(game: Game): RoomInfo {
  const key = bottleneck(game);
  const limits = capacityBottlenecks(game).map(k => FACILITY_LABEL[k].toLowerCase());
  return { key, label: `+ ${FACILITY_LABEL[key]}`, cost: facilityPrice(game, key), now: capacities(game).total, after: capacityAfter(game, key), limits };
}
/** "raises the limit to 10" or, when several facilities share the limit, which ones. */
export function roomText(r: RoomInfo): string {
  if (r.after > r.now) return `${r.label} raises the limit to ${r.after}.`;
  return `${r.limits.length > 1 ? `${listText(r.limits)} all` : r.limits[0] ?? 'Facilities'} limit the squad to ${r.now}: raise each one.`;
}
const listText = (xs: string[]) => {
  const cap = xs.map((x, i) => (i === 0 ? x[0].toUpperCase() + x.slice(1) : x));
  return cap.length <= 1 ? cap.join('') : `${cap.slice(0, -1).join(', ')} and ${cap[cap.length - 1]}`;
};

/** Why "Sign a player" is locked and what unlocks it (null = it can be used). */
export function signLock(game: Game): { why: string; unlock: string } | null {
  const used = count(game), cap = capacities(game).total;
  if (used < cap) return null;
  const r = makeRoom(game);
  return { why: `Squad full: ${used}/${cap} places.`, unlock: roomText(r) };
}

/**
 * Live cash lock of a goal or button: null when affordable. Says how much is missing and, from the
 * current net income, roughly when it unlocks. Pure presentation of existing numbers.
 */
export function cashLock(cost: number, cash: number, netPerMin: number): string | null {
  if (cost <= 0) return null; // free actions (promotion, a rescue recruit) never wait for cash
  if (cash >= 0 && cash >= cost) return null;
  if (cash < 0) return 'Cash is below $0. Purchases unlock once income brings it back above zero.';
  const short = cost - cash;
  if (!(netPerMin > 0)) return `Needs ${money(short)} more. Income is not positive right now: reduce costs in Business.`;
  const sec = Math.ceil((short / netPerMin) * 60);
  const eta = sec < 60 ? `${Math.max(1, sec)} s` : sec < 3600 ? `${Math.ceil(sec / 60)} min` : `${Math.floor(sec / 3600)} h ${Math.ceil((sec % 3600) / 60)} min`;
  return `Needs ${money(short)} more: about ${eta} at ${money(netPerMin)}/min.`;
}

/** Non-cash reason an action would fail (engine message), with unlimited cash. null = it would run. */
export function actionBlock(game: Game, a: Action): string | null {
  const rich = { ...game, cash: Number.MAX_SAFE_INTEGER };
  const r = act(rich, a);
  return r.game === rich ? (r.message || 'Not available right now.') : null;
}

const deptName = (d: number) => DEPARTMENTS[d];
const article = (word: string) => (/^[AEIOU]/i.test(word) ? 'an' : 'a');
const actionCost = (game: Game, a: Action): number => {
  switch (a.type) {
    case 'upgrade': return game.players.filter(p => a.ids.includes(p.id)).reduce((n, p) => n + upgradeCost(game, p), 0);
    case 'buy': return facilityPrice(game, a.key);
    case 'unlock': return unlockPrice(game, a.department);
    case 'build-stadium': return game.config.prices.stadium;
    case 'recruit': return game.config.recruitCost;
    case 'mgr-coach': return coachPrice(game.mgr?.coach ?? 0, moneyMult(game));
    default: return 0;
  }
};

/** Most advanced trainable player of a department (closest to its promotion level). */
function bestIn(game: Game, d: number): Player | undefined {
  return game.players.filter(p => p.department === d && !atCap(game, p)).sort((a, b) => b.level - a.level || a.id - b.id)[0];
}

/**
 * The one next goal for the Club screen (flag ON). Never depends on cash, so it does not flicker
 * while money ticks in; affordability is shown live by the view (cashLock). Always returns a goal:
 * after the road it points at the next stadium stage, then the Senior league ambition.
 */
export function nextGoal(game: Game, stage: StageHint = null): NextGoal {
  const steps = roadSteps(game, true);
  const done = steps.filter(s => s.done).length;
  const open = steps.find(s => !s.done);
  const progress = { done, total: steps.length };
  const kicker = `Road to league football · ${done}/${steps.length}`;
  const goal = (id: GoalId, title: string, detail: string, cta: GoalCta): NextGoal => ({
    id, step: open?.id ?? null, kicker, title, detail, progress, cta,
    blocked: cta.kind === 'action' ? actionBlock(game, cta.action) : null,
  });
  const doIt = (label: string, action: Action): GoalCta => ({ kind: 'action', label, action, cost: actionCost(game, action) });
  // 3.0 prototype (manager.prototype): Children train at the training ground, not for cash.
  const childGoal = (p: Player, id: GoalId, title: string): NextGoal | null => {
    if (!managerOn() || p.department !== 0) return null;
    const m = game.mgr;
    if (!m || m.pos !== 'train0') return goal(id, title, 'Children train at the training ground. Send your manager there, or hire a coach so they also train while you are away.', doIt('Send manager to training · Free', { type: 'mgr-move', to: 'train0' }));
    if (!m.coach) return goal(id, title, 'Your manager is training the children while the app is open. A coach keeps them training while you are away.', doIt(`Hire Children coach · ${money(coachPrice(0, moneyMult(game)))}`, { type: 'mgr-coach' }));
    return goal(id, title, 'Your coach and manager are training the children. They level up by themselves.', { kind: 'route', label: 'Open Squad', route: { pathname: '/squad' } });
  };
  const used = count(game), cap = capacities(game).total;

  if (open) {
    // Over capacity blocks training and promotion: restore it first (step "space").
    if (used > cap) {
      const r = makeRoom(game);
      return goal('restore-space', 'Restore room for your squad', `${used}/${cap} places used. Training and promotions wait until the squad fits.`, doIt(`${r.label} · ${money(r.cost)}`, { type: 'buy', key: r.key }));
    }
    if (open.id === 'training') {
      const p = [...game.players].filter(x => !atCap(game, x)).sort((a, b) => upgradeCost(game, a) - upgradeCost(game, b) || a.id - b.id)[0];
      const cg = p && childGoal(p, 'train-first', `Train ${p.name} to level 2`);
      if (cg) return cg;
      if (p) return goal('train-first', `Train ${p.name} to level 2`, 'Training makes players better and moves them towards the next department.', doIt(`Train · ${money(upgradeCost(game, p))}`, { type: 'upgrade', ids: [p.id], amount: 1 }));
      return goal('train-first', 'Train your first player', open.detail, { kind: 'route', label: 'Open Squad', route: { pathname: '/squad' } });
    }
    if (open.id === 'senior') {
      const ready = game.players.filter(p => canPromote(game, p));
      if (ready.length) {
        const to = deptName(Math.min(4, Math.min(...ready.map(p => p.department)) + 1));
        return goal('promote', `Promote ${ready.length} player${ready.length === 1 ? '' : 's'}`, `They reached their department's top level. Promotion moves them up${ready.length === 1 ? '' : ', starting'} to ${to}. Free.`, doIt(`Promote ${ready.length} · Free`, { type: 'promote', ids: ready.map(p => p.id) }));
      }
      // A Senior XI needs at least 11 players in the club: grow the squad first.
      if (used < SENIOR_MIN) {
        if (used < cap) return goal('grow-sign', `Sign players: ${used}/${SENIOR_MIN}`, `A Senior team needs ${SENIOR_MIN} players. Every junior also pays membership fees.`, doIt(`Sign a player · ${money(game.config.recruitCost)}`, { type: 'recruit' }));
        const r = makeRoom(game);
        return goal('make-room', `Make room for more players`, `Squad full: ${used}/${cap} places. ${roomText(r)}`, doIt(`${r.label} · ${money(r.cost)}`, { type: 'buy', key: r.key }));
      }
      const d = game.unlocked.findIndex(u => !u);
      if (d > 0) {
        const lvl = game.config.promotion[d - 1];
        const reached = game.players.some(p => p.department === d - 1 && p.level >= lvl);
        if (!reached) {
          const p = bestIn(game, d - 1);
          const cg = p && childGoal(p, 'dept-train', `Train ${article(deptName(d - 1))} ${deptName(d - 1)} player to level ${lvl}`);
          if (cg) return cg;
          if (p) return goal('dept-train', `Train ${article(deptName(d - 1))} ${deptName(d - 1)} player to level ${lvl}`, `${p.name} is level ${p.level}. Level ${lvl} lets you open ${deptName(d)}.`, doIt(`Train ${p.name} · ${money(upgradeCost(game, p))}`, { type: 'upgrade', ids: [p.id], amount: 1 }));
        } else {
          const missing = (['clubhouse', 'lockers', 'pitch'] as const).find(k => game.facilities[k] < d + 1);
          if (missing) return goal('dept-facility', `Build ${FACILITY_LABEL[missing]} level ${d + 1}`, `${deptName(d)} needs clubhouse, lockers and pitch at level ${d + 1}.`, doIt(`${FACILITY_LABEL[missing]} · ${money(facilityPrice(game, missing))}`, { type: 'buy', key: missing }));
          return goal('dept-open', `Open ${deptName(d)}`, `A new department with its first team. Players at level ${lvl} can then be promoted.`, doIt(`Open ${deptName(d)} · ${money(unlockPrice(game, d))}`, { type: 'unlock', department: d }));
        }
      }
      // Every department is open: develop players towards Senior.
      const seniors = count(game, 4);
      for (let dd = 3; dd >= 0; dd--) {
        const p = bestIn(game, dd);
        const cg = p && childGoal(p, 'develop', `Senior squad: ${seniors}/${SENIOR_MIN}`);
        if (cg) return cg;
        if (p) return goal('develop', `Senior squad: ${seniors}/${SENIOR_MIN}`, `Train ${p.name} (${deptName(dd)}, level ${p.level}) to level ${game.config.promotion[dd]}, then promote.`, doIt(`Train ${p.name} · ${money(upgradeCost(game, p))}`, { type: 'upgrade', ids: [p.id], amount: 1 }));
      }
      if (used < cap) return goal('grow-sign', `Senior squad: ${seniors}/${SENIOR_MIN}`, 'Sign new players and develop them towards Senior.', doIt(`Sign a player · ${money(game.config.recruitCost)}`, { type: 'recruit' }));
      const r = makeRoom(game);
      return goal('make-room', 'Make room for more players', `Squad full: ${used}/${cap} places. ${roomText(r)}`, doIt(`${r.label} · ${money(r.cost)}`, { type: 'buy', key: r.key }));
    }
    if (open.id === 'stadium') {
      return goal('stadium', 'Build your Senior stadium', 'Your Senior squad is ready. The stadium registers it for league football.', doIt(`Build stadium · ${money(game.config.prices.stadium)}`, { type: 'build-stadium' }));
    }
    if (open.id === 'space') {
      const r = makeRoom(game);
      return goal('restore-space', 'Restore room for your squad', open.detail, doIt(`${r.label} · ${money(r.cost)}`, { type: 'buy', key: r.key }));
    }
    // 'match': registered; the first match kicks off while the app is open.
    return goal('first-match', 'Watch your first league match', 'Your Senior team is registered. Kick-off follows the matchday clock while the app is open.', { kind: 'route', label: 'Open League', route: { pathname: '/league' } });
  }
  if (stage?.next?.reachable) {
    return { id: 'stage', step: null, kicker: `Stadium · stage ${stage.stage} of 6`, title: `Next: ${stage.next.name}`, detail: stage.next.hint, progress: null,
      cta: { kind: 'route', label: 'Open Stadium', route: { pathname: '/business', params: { tab: 'stadium' } } }, blocked: null };
  }
  const div = game.league.division;
  return { id: 'league', step: null, kicker: `Senior league · Division ${div}`, title: div <= 1 ? 'Win Division 1' : `Finish 1st to reach Division ${div - 1}`,
    detail: 'Matches play while the app is open. A stronger squad and a fuller stadium help.', progress: null,
    cta: { kind: 'route', label: 'Open League', route: { pathname: '/league' } }, blocked: null };
}

/** Signing price shown on a goal button: the engine's live recruitPrice (a rescue recruit while
 *  in debt is free), so the card never shows "$2.00" for a free signing (review R2). */
export function withRecruitPrice(cta: GoalCta, price: number): GoalCta {
  if (cta.kind !== 'action' || cta.action.type !== 'recruit') return cta;
  return { ...cta, cost: price, label: `Sign a player · ${price === 0 ? 'Free rescue' : money(price)}` };
}
export const liveCta = (cta: GoalCta, game: Game): GoalCta => withRecruitPrice(cta, recruitPrice(game));

/** Review R1: the dock button changes meaning in place (Sign a player ↔ Make room); taps are
 *  ignored for this long after a change, so a fast double tap cannot buy a facility unseen. */
export const DOCK_SWITCH_GUARD_MS = 1000;
export const dockTapAllowed = (changedAt: number, now: number): boolean => !(now - changedAt < DOCK_SWITCH_GUARD_MS);
/** What a button does now; the guard restarts whenever it changes (final review M1). */
export type TapGuard = { key: string; at: number };
export function guardSeen(prev: TapGuard | null, key: string, now: number): TapGuard {
  if (!prev) return { key, at: -Infinity }; // first render: nothing changed under the finger
  return prev.key === key ? prev : { key, at: now };
}
/** Identity of the goal button's action: goal and engine action type (route = navigation). */
/**
 * Final review N2: the key names the button's full meaning: the goal, the exact action with its
 * target (facility key, player id, ...) and the price. "+ Kit · $5.00" → "+ Lockers · $10.00" under
 * the same goal is a new key, so a double tap never buys the second target unguarded.
 */
export const goalKey = (n: Pick<NextGoal, 'id' | 'cta'>): string =>
  n.cta.kind === 'action' ? `${n.id}:${JSON.stringify(n.cta.action)}:${n.cta.cost}` : `${n.id}:route:${JSON.stringify(n.cta.route)}`;
/** Dock guard key (N2): "Make room" names its facility and price; a signing names its price. */
export const dockKey = (mode: 'sign' | 'room', cost: number, room: { key: string; cost: number } | null): string =>
  mode === 'room' && room ? `room:${room.key}:${room.cost}` : `sign:${cost}`;

/**
 * Visual review I-6: with the stadium goal card on Club (flag club.stadiumGoal), stadium guidance is
 * that card's alone. The next-goal card then never suggests a stadium stage (it could say "raise the
 * stands" while the stadium card says "Not needed yet"); after the road it shows the league goal.
 */
export const goalStageHint = (stage: StageHint, stadiumGoalCard: boolean): StageHint => (stadiumGoalCard ? null : stage);

/** Net income per minute (for cashLock), from the engine. */
export const netPerMinute = (game: Game): number => economy(game).net;
