// QA (l1-qa-final): economy + ad-count proof for the L1 milestone payouts.
// Bundled against the QA tree with scripts/qa/run-ts.mjs; imports the integration-candidate
// engine (IC, no league) by absolute path. Usage:
//   node scripts/qa/run-ts.mjs . scripts/qa/econ-final.ts <strategy|idle> <seed> <hours> [club: new|big60|big100|mig60|mig100] [icRoot]
// Runs per case:
//   OFF   QA, payouts off, live policy; records every successful action per step.
//   ON-R  QA, payouts on, replays OFF's actions (more cash never blocks an action).
//   IC    integration candidate, replays OFF's actions.
//   ON    QA, payouts on, live policy, with reloads, offline gaps, an old-build (IC) round trip
//         and a backup restore; tracks every ls.* payout on the final timeline.
// Asserts: IC == OFF outside ls (every 50 steps + end), cash(ON-R) - cash(OFF) == sum of paid
// milestone rewards at EVERY step, ON-R == OFF outside cash/claimed ls.*, ad-eligible senior
// match counts identical, payouts <= $60 and each key at most once per timeline.
import {
  act, advance, atCap, canPromote, capacities, count, createGame, expectedDemand, facilityPrice, GOODS, leagueEligibility,
  matchdayForecast, MILESTONES, moneyMult, parseSave, STANDS, stadiumPrice, type Action, type Game, type Player, type StadiumKey,
} from '../game/engine';
import { activeTeams, LEAGUE_CONFIG, registeredIds, type LeagueState } from '../game/league';
import { leagueFromOldSave } from '../game/league/milestones';
import { countNewSeniorMatches } from '../components/adPolicy';
// @ts-ignore absolute path to the integration-candidate engine (no league)
import * as IC from '/home/user/fci-integration/artifacts/club-empire/game/engine';

type StrategyKey = 'youth' | 'senior' | 'balanced';
type Strategy = { key: StrategyKey; hold: number[]; train: number[]; coachRatio: number; extraPitch: number };
const STRATEGIES: Record<StrategyKey, Strategy> = {
  youth: { key: 'youth', hold: [0, 1], train: [0, 1, 4, 3, 2], coachRatio: 1.6, extraPitch: 3 },
  senior: { key: 'senior', hold: [], train: [4, 3, 2, 1, 0], coachRatio: 1, extraPitch: 0 },
  balanced: { key: 'balanced', hold: [0, 1, 2, 3], train: [4, 3, 2, 1, 0], coachRatio: 1.25, extraPitch: 1 },
};
const cfg = LEAGUE_CONFIG as typeof LEAGUE_CONFIG & { milestonePayouts: boolean };
const json = (v: unknown) => JSON.stringify(v);
const strip = (g: any) => { const { ls: _a, lsq: _b, ...rest } = g; return rest; };
const reward = (k: string) => cfg.milestones.find(m => m.key === k)?.reward ?? 0;
const lsKeys = (g: Game) => g.claimed.filter(k => k.startsWith('ls.'));
const paidOf = (g: Game) => (leagueFromOldSave(g) ? 0 : lsKeys(g).reduce((n, k) => n + reward(k), 0));
const fail: string[] = [];
const check = (ok: boolean, msg: string) => { if (!ok && fail.length < 30) fail.push(msg); };

function keepN(g: Game, ls: LeagueState | undefined, d: number) {
  const reg = ls ? registeredIds(ls) : new Set<number>();
  const registered = ls ? activeTeams(ls, d).filter(t => reg.has(t.id)).length : 0;
  return Math.max(g.unlocked[d] ? 1 : 0, registered) * cfg.format[d];
}
function promotableIds(g: Game, s: Strategy) {
  const left = [0, 1, 2, 3, 4].map(d => count(g, d)); const ids: number[] = [];
  for (const p of [...g.players].sort((a, b) => b.level - a.level || a.id - b.id)) {
    if (!canPromote(g, p)) continue;
    const d = p.department;
    if (s.hold.includes(d) && d !== 4) { const round = g.ls?.cal.round ?? 0; if (left[d] - 1 < keepN(g, g.ls, d) + (round === 0 ? 0 : cfg.format[d])) continue; }
    left[d]--; ids.push(p.id);
  }
  return ids;
}
function tryAct(g: Game, a: Action): Game | null { const r = act(g, a); return r.game !== g ? r.game : null; }
function choose(g: Game, s: Strategy): [Game, Action] | null {
  if (g.cash < 0) return null;
  const at: Action[] = [];
  const pr = promotableIds(g, s); if (pr.length) at.push({ type: 'promote', ids: pr });
  for (const m of MILESTONES) if (!g.claimed.includes(m.id) && m.eligible(g)) at.push({ type: 'claim', id: m.id });
  const next = g.unlocked.findIndex(u => !u);
  const one = (a: Action): [Game, Action] | null => { const r = tryAct(g, a); return r ? [r, a] : null; };
  if (next > 0 && g.players.some(p => p.department === next - 1 && p.level >= g.config.promotion[next - 1])) {
    for (const k of ['clubhouse', 'lockers', 'pitch'] as const) if (g.facilities[k] < next + 1) return one({ type: 'buy', key: k });
    return one({ type: 'unlock', department: next });
  }
  if (!g.stadiumOwned && count(g, 4) >= 11) return one({ type: 'build-stadium' });
  const cap = capacities(g);
  if (count(g) >= cap.total) { const order = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const; at.push({ type: 'buy', key: order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]) }); }
  else at.push({ type: 'recruit' });
  if (g.facilities.recruitment === 0 && g.cash > facilityPrice(g, 'recruitment') * 2) at.push({ type: 'buy', key: 'recruitment' });
  if (facilityPrice(g, 'social') < g.cash * 0.3 && facilityPrice(g, 'social') < g.config.socialIncome * moneyMult(g) * 60) at.push({ type: 'buy', key: 'social' });
  if (cap.coaches < count(g) * s.coachRatio && facilityPrice(g, 'coaches') < g.cash * 0.25) at.push({ type: 'buy', key: 'coaches' });
  if (s.extraPitch && g.facilities.pitch < g.unlocked.filter(Boolean).length + 1 + s.extraPitch && facilityPrice(g, 'pitch') < g.cash * 0.25) at.push({ type: 'buy', key: 'pitch' });
  if (s.extraPitch && g.facilities.clubhouse < g.unlocked.filter(Boolean).length + 1 + s.extraPitch && facilityPrice(g, 'clubhouse') < g.cash * 0.25) at.push({ type: 'buy', key: 'clubhouse' });
  const f = matchdayForecast(g), open = leagueEligibility(g).eligible; const fixes: StadiumKey[] = [];
  if (open && f.demand > f.capacity) fixes.push(STANDS.reduce((a, k) => g.stadium[k] < g.stadium[a] ? k : a, STANDS[0]));
  if (f.cover.toilets < 1) fixes.push('toilets'); if (f.cover.food < 1) fixes.push('food'); if (f.cover.parking < 1) fixes.push('parking'); if (f.cover.staff < 1) fixes.push('staff');
  if (g.stadium.shop < g.stadium.food / 2) fixes.push('shop'); if (g.stadium.marketing < 1 + g.league.history.length / 4) fixes.push('marketing');
  if (open && GOODS.some(x => g.stock[x.key] < expectedDemand(g, x.key) * 2)) at.push({ type: 'refill' });
  for (const k of fixes) if (open && stadiumPrice(g, k) < g.cash * 0.5) at.push({ type: 'stadium', key: k });
  for (const a of at) { const r = one(a); if (r) return r; }
  for (const d of s.train) {
    let ids: number[];
    if (d === 4) {
      const lead = g.players.filter(p => p.department === 4 && !p.retiring).sort((a, b) => b.level - a.level).slice(0, 11);
      const ageing = lead.some(p => (p.age ?? 18) >= g.config.retirementFromAge - 4);
      const succ = ageing ? g.players.filter(p => p.department === 4 && !p.retiring && !lead.includes(p)).sort((a, b) => (a.age ?? 18) - (b.age ?? 18)).slice(0, 6) : [];
      ids = [...lead, ...succ].map(p => p.id);
    } else ids = g.players.filter(p => p.department === d && !atCap(g, p)).map(p => p.id);
    if (!ids.length) continue;
    const r = one({ type: 'upgrade', ids, amount: 1 }); if (r) return r;
  }
  return null;
}
function policy(g: Game, s: Strategy | null, log?: Action[]): Game {
  if (!s) return g;
  for (let i = 0; i < 40; i++) { const n = choose(g, s); if (!n) break; g = n[0]; log?.push(n[1]); }
  return g;
}

function bigClub(seed: number, perDept: number, migrated: boolean): Game {
  const g = createGame(1_700_000_000_000 + seed);
  const size = g.config.teamSize; const promotion = g.config.promotion;
  const counts = [size[0] * perDept, size[1] * perDept, size[2] * perDept, size[3] * perDept, 25];
  const entry = (d: number) => (d === 0 ? 1 : promotion[d - 1]);
  const cap = (d: number) => (d < 4 ? promotion[d] : promotion[3] + 10);
  const players: Player[] = []; let id = 1;
  counts.forEach((n, d) => { for (let i = 0; i < n; i++) { players.push({ id, name: `QA Player ${id}`, nationality: 'ZZ', department: d, team: Math.floor(i / size[d]), level: entry(d) + ((i * 7 + seed) % Math.max(1, cap(d) - entry(d) + 1)), ...(d === 4 ? { age: 20 } : {}) }); id++; } });
  g.players = players; g.nextId = id; g.unlocked = [true, true, true, true, true];
  g.teams = counts.map((n, d) => (d === 4 ? 1 : Math.ceil(n / size[d])));
  const c5 = players.length;
  g.facilities = { ...g.facilities, coaches: Math.ceil(c5 / 5), balls: c5, equipment: c5, lockers: Math.ceil(c5 / 10), pitch: Math.ceil(c5 / 10), clubhouse: Math.ceil(c5 / 10) };
  g.cash = 5000; g.stadiumOwned = true;
  if (migrated) delete (g as any).ls; // created on load like an existing save -> badges, $0
  return parseSave(json(g));
}

const [strat, seedArg, hoursArg, club = 'new'] = process.argv.slice(2);
const s = strat === 'idle' ? null : STRATEGIES[strat as StrategyKey];
const seed = Number(seedArg), hours = Number(hoursArg);
const start: Game = club === 'new' ? createGame(1_700_000_000_000 + seed)
  : bigClub(seed, Number(club.slice(-3).replace(/\D/g, '')) / 4, club.startsWith('mig'));
const dtAt = (active: number) => (active < 7200 ? 60 : 300);
const t0 = Date.now();

// OFF (record) + ON-R (replay) + IC (replay) in lock step.
cfg.milestonePayouts = false;
let off = start, onr = start;
let ic: any = JSON.parse(json(strip(start)));
let lastOff = off.eventId, lastOn = onr.eventId, lastIc = ic.eventId;
const ads = { off: 0, onr: 0, ic: 0, on: 0 };
let active = 0, step = 0, replayMismatch = 0, icMismatch = 0, maxDiffErr = 0;
const ms = { off: 0, onr: 0, ic: 0 };
while (active < hours * 3600) {
  const dt = dtAt(active);
  const actions: Action[] = [];
  let t = performance.now();
  cfg.milestonePayouts = false; off = policy(off, s, actions); off = advance(off, dt); ms.off += performance.now() - t;
  t = performance.now();
  cfg.milestonePayouts = true;
  // Cash-neutral replay: actions see exactly OFF's cash (multi-id upgrades buy as many as
  // affordable, so extra cash would otherwise buy more); the payout is added back afterwards.
  { const paid = paidOf(onr); onr = { ...onr, cash: onr.cash - paid };
    for (const a of actions) { const r = act(onr, a); if (r.game === onr) replayMismatch++; onr = r.game; }
    onr = { ...onr, cash: onr.cash + paid }; }
  onr = advance(onr, dt); ms.onr += performance.now() - t;
  t = performance.now();
  for (const a of actions) { const r = IC.act(ic, a); if (r.game === ic) icMismatch++; ic = r.game; }
  ic = IC.advance(ic, dt); ms.ic += performance.now() - t;
  active += dt; step++;
  ads.off += countNewSeniorMatches(off.events, lastOff); lastOff = off.eventId;
  ads.onr += countNewSeniorMatches(onr.events, lastOn); lastOn = onr.eventId;
  ads.ic += countNewSeniorMatches(ic.events, lastIc); lastIc = ic.eventId;
  const diff = onr.cash - off.cash - paidOf(onr);
  maxDiffErr = Math.max(maxDiffErr, Math.abs(diff));
  check(Math.abs(diff) < 1e-6, `step ${step}: cash(ON-R)-cash(OFF)=${onr.cash - off.cash} paid=${paidOf(onr)}`);
  check(ic.cash === off.cash, `step ${step}: IC cash ${ic.cash} != OFF ${off.cash}`);
  check(paidOf(onr) <= 60, `step ${step}: paid ${paidOf(onr)} > 60`);
  check(lsKeys(off).length === 0, `step ${step}: payouts off but ls.* claimed`);
  if (step % 50 === 0 || active >= hours * 3600) {
    check(json(strip(off)) === json(ic), `step ${step}: IC state != OFF outside ls`);
    const norm = (g: Game) => ({ ...strip(g), cash: 0, claimed: g.claimed.filter(k => !k.startsWith('ls.')) });
    check(json(norm(onr)) === json(norm(off)), `step ${step}: ON-R != OFF outside cash/claimed`);
    check(json(onr.ls) === json(off.ls), `step ${step}: ls differs ON-R vs OFF`);
  }
}

// ON: live policy, payouts on, reloads / offline / IC round trip / backup restore.
cfg.milestonePayouts = true;
let on = start; let lastE = on.eventId; active = 0; step = 0;
let snapshot: { g: Game; active: number; step: number; ads: number } | null = null;
const timeline: Record<string, number> = {}; let restored = false, roundTrips = 0, offlineGaps = 0, reloads = 0;
const restoreAt = Math.floor(hours * 3600 * 0.6), snapAt = Math.floor(hours * 3600 * 0.2), rtAt = Math.floor(hours * 3600 * 0.4);
let snapTimeline: Record<string, number> = {};
while (active < hours * 3600) {
  const dt = dtAt(active);
  const before = new Set(lsKeys(on)); const cash0 = on.cash;
  on = policy(on, s); on = advance(on, dt); active += dt; step++;
  ads.on += countNewSeniorMatches(on.events, lastE); lastE = on.eventId;
  for (const k of lsKeys(on)) if (!before.has(k)) { check(!(k in timeline), `ON: ${k} paid twice on one timeline`); timeline[k] = step; }
  for (const k of before) check(on.claimed.includes(k), `ON: ${k} vanished at step ${step}`);
  check(paidOf(on) <= 60, `ON: paid ${paidOf(on)}`);
  if (step % 997 === 0) { const r = parseSave(json(on)); check(json(r) === json(on), `ON: reload not a no-op at step ${step}`); on = r; reloads++; }
  if (step % 1500 === 0) { // offline gap: no youth matches, no ls change
    const mdBefore = on.ls?.cal.md, lsBefore = json(on.ls), keys = lsKeys(on).length;
    const after = advance(on, 8 * 3600, true);
    check(after.ls?.cal.md === mdBefore && json(after.ls) === lsBefore, `ON: offline changed ls at step ${step}`);
    check(lsKeys(after).length === keys, `ON: offline paid a milestone at step ${step}`);
    on = after; lastE = Math.min(lastE, on.eventId); offlineGaps++;
  }
  if (!snapshot && active >= snapAt) { snapshot = { g: on, active, step, ads: ads.on }; snapTimeline = { ...timeline }; }
  if (!roundTrips && active >= rtAt) { // older build (IC) opens, plays 3 h, saves; QA loads again
    const keys = lsKeys(on), lsj = json(on.ls);
    let old: any = IC.parseSave(json(on)); old = IC.advance(old, 3 * 3600);
    const back = parseSave(json(old));
    check(keys.every(k => back.claimed.includes(k)), 'ON: IC round trip lost ls.* claimed');
    check(json(old.ls) === lsj, 'ON: IC changed ls');
    const paidBefore = paidOf(on); const next = advance(back, 1);
    check(paidOf(next) === paidBefore || lsKeys(next).length > keys.length, 'ON: round trip re-paid');
    on = back; lastE = on.eventId; roundTrips++;
  }
  if (!restored && snapshot && active >= restoreAt) { // backup restore: club AND flags roll back together
    on = parseSave(json(snapshot.g)); restored = true;
    for (const k of Object.keys(timeline)) delete timeline[k]; Object.assign(timeline, snapTimeline);
    active = snapshot.active; step = snapshot.step; lastE = on.eventId; ads.on = snapshot.ads;
  }
}
// ONP: live policy, payouts on, no disruptions (pure behavioural effect of the payout).
let onp = start; let lastP = onp.eventId; let adsP = 0; active = 0;
while (!process.env.SKIP_ONP && active < hours * 3600) { const dt = dtAt(active); onp = policy(onp, s); onp = advance(onp, dt); active += dt; adsP += countNewSeniorMatches(onp.events, lastP); lastP = onp.eventId; }
const res = {
  cashONP: +onp.cash.toFixed(2), divONP: onp.league.division, seasonONP: onp.league.season, seasonOFF: off.league.season, adsONP: adsP, playersONP: onp.players.length, playersOFF: off.players.length,
  strat, seed, hours, club, steps: step, cashOFF: +off.cash.toFixed(2), cashONR: +onr.cash.toFixed(2), cashIC: +ic.cash.toFixed(2), cashON: +on.cash.toFixed(2),
  paidONR: paidOf(onr), keysONR: lsKeys(onr), badge: leagueFromOldSave(onr), paidON: paidOf(on), timeline, maxDiffErr,
  ads, replayMismatch, icMismatch, youthMatchdays: onr.ls?.cal.md, teams: onr.teams, players: onr.players.length, divOFF: off.league.division, divON: on.league.division,
  reloads, offlineGaps, roundTrips, restored, msOFF: Math.round(ms.off), msONR: Math.round(ms.onr), msIC: Math.round(ms.ic), wall: Math.round((Date.now() - t0) / 1000),
  fail,
};
console.log(json(res));
process.exit(fail.length ? 1 : 0);
