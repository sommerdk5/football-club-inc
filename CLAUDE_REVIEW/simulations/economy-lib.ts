// Shared helpers for the economy review simulations (CLAUDE_REVIEW/03-game-economy.md).
// Pure, seeded and headless: reuses the real engine/sim functions, never modifies game source.
import {
  act, advance, reconcile, createGame, economy, clubStrength, count, capacities, matchdayForecast, fanCeiling,
  cashShopReferenceRate, matchSeconds, leagueEligibility, sponsorReady, moneyMult, stadiumCapacity, facilityPrice,
  stadiumPrice, STADIUM_KEYS, sponsorAmount, type Game, type Action, type OfflineAccounting,
} from '../../artifacts/club-empire/game/engine';
import { autopilot } from '../../artifacts/club-empire/game/sim';
import { OFFICES, officeReason, officePrice, ownsOffice } from '../../artifacts/club-empire/game/offices';
import { calculateCashShopReward, CASH_SHOP_PACKS } from '../../lib/api-zod/src/shop';
import type { Config } from '../../artifacts/club-empire/game/config';

export const sponsorAmountOf = (g: Game) => sponsorAmount(g, 0.5);
export { act, advance, reconcile, createGame, economy, clubStrength, count, capacities, matchdayForecast, fanCeiling, cashShopReferenceRate, matchSeconds, leagueEligibility, moneyMult, stadiumCapacity, facilityPrice, stadiumPrice, autopilot, OFFICES, ownsOffice, calculateCashShopReward, CASH_SHOP_PACKS };
export type { Game, Action, Config };

// ---------------------------------------------------------------------------
// Flow accounting (what money came from, where it went)
// ---------------------------------------------------------------------------
export type Flows = {
  passiveIncome: number; passiveExpense: number; recruitAuto: number; matchNet: number; prize: number; claims: number;
  sponsor: number; purchases: number; spend: Record<string, number>; matches: number; inactiveLeagueMinutes: number;
};
export const emptyFlows = (): Flows => ({ passiveIncome: 0, passiveExpense: 0, recruitAuto: 0, matchNet: 0, prize: 0, claims: 0, sponsor: 0, purchases: 0, spend: {}, matches: 0, inactiveLeagueMinutes: 0 });
export function addFlows(a: Flows, b: Flows) {
  for (const k of Object.keys(a) as (keyof Flows)[]) {
    if (k === 'spend') for (const [s, v] of Object.entries(b.spend)) a.spend[s] = (a.spend[s] ?? 0) + v;
    else (a as any)[k] += (b as any)[k];
  }
}

/** Categorise one applied action by diffing the state before/after. */
function category(before: Game, after: Game): string {
  if (after.claimed.length > before.claimed.length) return 'claim';
  if (after.unlocked.some((u, i) => u !== before.unlocked[i])) return 'unlock-dept';
  if (after.stadiumOwned !== before.stadiumOwned) return 'stadium-build';
  for (const k of Object.keys(after.offices ?? {})) if (after.offices[k as keyof Game['offices']] && !before.offices?.[k as keyof Game['offices']]) return `office`;
  if (after.facilities.recruitment !== before.facilities.recruitment) return 'office';
  for (const k of ['coaches', 'balls', 'equipment', 'lockers', 'pitch', 'clubhouse'] as const) if (after.facilities[k] !== before.facilities[k]) return k === 'coaches' ? 'coaches' : 'capacity';
  if (after.facilities.social !== before.facilities.social) return 'social';
  for (const k of STADIUM_KEYS) if (after.stadium[k] !== before.stadium[k]) return ['north', 'south', 'east', 'west'].includes(k) ? 'stands' : k === 'vip' ? 'vip' : k === 'marketing' ? 'marketing' : 'services';
  if (Object.keys(after.stock).some(k => (after.stock as any)[k] !== (before.stock as any)[k])) return 'stock';
  if (after.campaign && !before.campaign) return 'campaign';
  if (after.players.length > before.players.length) return 'recruit';
  return 'training';
}

/** Apply an action and book the cash change. Returns the same object if nothing happened. */
export function apply(g: Game, a: Action, f: Flows): Game {
  const r = act(g, a);
  if (r.game === g) return g;
  book(g, r.game, f);
  return r.game;
}
export function book(before: Game, after: Game, f: Flows) {
  const d = after.cash - before.cash;
  const c = category(before, after);
  if (c === 'claim') f.claims += d;
  else if (d > 0) f.sponsor += d; // sponsor bonus / sale
  else { f.purchases += -d; f.spend[c] = (f.spend[c] ?? 0) - d; }
}

/** Run the unchanged sim.ts manager autopilot one action at a time so purchases can be booked. */
export function managerStep(g: Game, f: Flows, maxActions = 40): Game {
  for (let i = 0; i < maxActions; i++) {
    const next = autopilot(g, 1);
    if (next === g) break;
    book(g, next, f);
    g = next;
  }
  return g;
}

/** Advance active time in match-sized steps, booking passive and match flows. */
export function activeAdvance(g: Game, seconds: number, f: Flows): Game {
  const acc: OfflineAccounting = { income: 0, expenses: 0, recruitmentCost: 0, recruited: 0 };
  const reportsBefore = g.league.reports.length ? g.league.reports[g.league.reports.length - 1].id : -1;
  const histBefore = g.league.history.length ? g.league.history[g.league.history.length - 1].season : -1;
  const eligible = leagueEligibility(g).eligible;
  const next = advance(g, seconds, false, acc);
  f.passiveIncome += acc.income; f.passiveExpense += acc.expenses; f.recruitAuto += acc.recruitmentCost;
  for (const r of next.league.reports) if (r.id > reportsBefore && r.id !== undefined) { f.matchNet += r.net; f.matches++; }
  for (const h of next.league.history) if (h.season > histBefore) f.prize += h.prize;
  if (!eligible && g.league.history.length + g.league.reports.length > 0) f.inactiveLeagueMinutes += seconds / 60;
  return next;
}

/** Offline settlement exactly like the app: lastSeen checkpoint, then reconcile(now). */
export function offlineSettle(g: Game, clock: { now: number }, absenceSeconds: number, f: Flows) {
  g = { ...g, lastSeen: Math.max(g.lastSeen, clock.now) };
  clock.now += absenceSeconds * 1000;
  const r = reconcile(g, clock.now);
  f.passiveIncome += r.income; f.passiveExpense += r.expenses; f.recruitAuto += r.recruitmentCost;
  return { game: r.game, credited: r.amount, seconds: r.seconds };
}

// ---------------------------------------------------------------------------
// Policies (called once before every 5-minute active step)
// ---------------------------------------------------------------------------
export type PolicyName = 'idle' | 'manager' | 'managerPlus' | 'aggressive' | 'bad' | 'headstart' | 'whale' | 'expert';
export type PolicyCtx = { hour: number; minute: number; rng: () => number; lastPackHour: number; packs: number; packCash: number };

export function mulberry(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function buyOffices(g: Game, f: Flows, reserve: number) {
  for (const o of OFFICES) {
    if (ownsOffice(g, o.key) || officeReason(g, o.key)) continue;
    if (g.cash >= officePrice(g, o.key) * reserve) g = apply(g, { type: 'office', key: o.key }, f);
  }
  return g;
}
function claimSponsor(g: Game, f: Flows) {
  return sponsorReady(g) ? apply(g, { type: 'sponsor' }, f) : g;
}
export function buyPack(g: Game, packIndex: number, ctx: PolicyCtx): Game {
  const pack = CASH_SHOP_PACKS[packIndex];
  const reward = calculateCashShopReward(pack.identifier, cashShopReferenceRate(g))!;
  ctx.packs++; ctx.packCash += reward.cashAmount;
  return { ...g, cash: g.cash + reward.cashAmount, shopReceiptIds: [...g.shopReceiptIds, `sim-${ctx.packs}`] };
}

export function policyStep(name: PolicyName, g: Game, f: Flows, ctx: PolicyCtx): Game {
  switch (name) {
    case 'idle': return g;
    case 'manager': return managerStep(g, f);
    case 'managerPlus': {
      // Engaged player: also collects the in-game sponsor bonus and buys offices with a 3x reserve.
      g = claimSponsor(g, f);
      g = buyOffices(g, f, 3);
      return managerStep(g, f);
    }
    case 'expert': {
      // managerPlus + buys VIP boxes whenever they cost < 50 % of cash (the autopilot never buys VIP).
      g = claimSponsor(g, f);
      g = buyOffices(g, f, 3);
      for (let i = 0; i < 20; i++) { if (stadiumPrice(g, 'vip') > g.cash * 0.5) break; const n = apply(g, { type: 'stadium', key: 'vip' }, f); if (n === g) break; g = n; }
      return managerStep(g, f);
    }
    case 'headstart': {
      // Buys the largest pack (Empire, 340 min) once at the very start, then plays like the manager.
      if (ctx.packs === 0) g = buyPack(g, 4, ctx);
      return managerStep(g, f);
    }
    case 'whale': {
      // Buys an Empire pack every active hour (= every play day in the casual profile).
      if (ctx.hour >= ctx.lastPackHour + 1 || ctx.packs === 0) { g = buyPack(g, 4, ctx); ctx.lastPackHour = Math.floor(ctx.hour); }
      g = claimSponsor(g, f);
      g = buyOffices(g, f, 1);
      return managerStep(g, f);
    }
    case 'aggressive': {
      // Manager progression, then drains all remaining cash on random visible upgrades
      // (incl. coaches, staff, marketing, social, campaigns) instead of saving.
      g = managerStep(g, f);
      const keys: Action[] = [
        { type: 'buy', key: 'coaches' }, { type: 'buy', key: 'balls' }, { type: 'buy', key: 'equipment' }, { type: 'buy', key: 'lockers' },
        { type: 'buy', key: 'pitch' }, { type: 'buy', key: 'clubhouse' }, { type: 'buy', key: 'social' }, { type: 'campaign' },
        ...STADIUM_KEYS.map(k => ({ type: 'stadium', key: k }) as Action),
        ...OFFICES.map(o => ({ type: 'office', key: o.key }) as Action),
        { type: 'upgrade', ids: g.players.map(p => p.id), amount: 1 },
      ];
      for (let i = 0; i < 60 && g.cash > 1; i++) {
        const a = keys[Math.floor(ctx.rng() * keys.length)];
        const action = a.type === 'upgrade' ? { ...a, ids: g.players.map(p => p.id) } : a;
        g = apply(g, action, f);
      }
      return g;
    }
    case 'bad': {
      // Bad decisions: puts 40 % of cash into wage-carrying coaches/stewards they do not need,
      // books a marketing campaign every match, then lets the manager autopilot spend the rest.
      let budget = g.cash * 0.4;
      for (let i = 0; i < 20; i++) {
        const key = i % 2 ? 'coaches' : 'staff';
        const p = key === 'coaches' ? facilityPrice(g, 'coaches') : stadiumPrice(g, 'staff');
        if (p > budget) continue;
        const before = g.cash;
        g = key === 'coaches' ? apply(g, { type: 'buy', key: 'coaches' }, f) : apply(g, { type: 'stadium', key: 'staff' }, f);
        budget -= before - g.cash;
      }
      g = apply(g, { type: 'campaign' }, f);
      return managerStep(g, f);
    }
  }
}

// ---------------------------------------------------------------------------
// Snapshot
// ---------------------------------------------------------------------------
export function snapshot(g: Game) {
  const e = economy(g), fc = matchdayForecast(g), cap = capacities(g);
  const dept = [0, 1, 2, 3, 4].map(d => count(g, d));
  const seniors = g.players.filter(p => p.department === 4);
  const st = g.stadium;
  return {
    season: g.league.season, division: g.league.division, best: g.league.best, cash: g.cash,
    passiveNetPerMin: e.net, passiveIncomePerMin: e.income, passiveExpensePerMin: e.expenses, seniorWagesPerMin: e.seniorWages,
    players: count(g), dept, seniors: seniors.length, avgSeniorLevel: seniors.length ? seniors.reduce((n, p) => n + p.level, 0) / seniors.length : 0,
    strength: clubStrength(g), fans: g.fans, fanCeiling: fanCeiling(g), capacity: stadiumCapacity(g), attendance: fc.attendance, demand: fc.demand,
    standLevels: st.north + st.south + st.east + st.west, vip: st.vip, services: st.toilets + st.food + st.parking + st.staff, shop: st.shop, marketing: st.marketing,
    coaches: g.facilities.coaches, squadCap: cap.total, social: g.facilities.social, offices: Object.values(g.offices ?? {}).filter(Boolean).length + (g.facilities.recruitment > 0 && !g.offices?.recruitment ? 1 : 0),
    moneyMult: moneyMult(g), eligible: leagueEligibility(g).eligible, refRate: cashShopReferenceRate(g),
  };
}

// ---------------------------------------------------------------------------
// Runner: active hours with optional casual offline profile
// ---------------------------------------------------------------------------
export type Profile = 'active' | 'casual';
export type RunOpts = { policy: PolicyName; seed: number; hours: number; checkpoints: number[]; profile: Profile; start?: Game; configPatch?: (c: Config) => void; hourlyRows?: boolean; onHour?: (hour: number, g: Game) => void };
export type CheckRow = ReturnType<typeof snapshot> & { hour: number; flowsLastHour: Flows; flowsTotal: Flows; packs: number; packCash: number; offlineCredited: number };

export function run(o: RunOpts) {
  let g = o.start ? JSON.parse(JSON.stringify(o.start)) as Game : createGame(o.seed);
  if (o.configPatch) { const c = JSON.parse(JSON.stringify(g.config)); o.configPatch(c); g.config = c; }
  const step = matchSeconds(g);
  const stepsPerHour = 3600 / step;
  const ctx: PolicyCtx = { hour: 0, minute: 0, rng: mulberry(o.seed * 7919 + 13), lastPackHour: 0, packs: 0, packCash: 0 };
  const total = emptyFlows();
  let hourFlows = emptyFlows();
  const rows: CheckRow[] = [];
  const hourly: { hour: number; division: number; cash: number; net: number; strength: number; seniors: number }[] = [];
  const clock = { now: o.seed };
  let offlineCredited = 0;
  const firsts: Record<string, number> = {};
  const totalSteps = Math.round(o.hours * stepsPerHour);
  for (let s = 1; s <= totalSteps; s++) {
    ctx.hour = (s - 1) / stepsPerHour; ctx.minute = (s - 1) * step / 60;
    g = policyStep(o.policy, g, hourFlows, ctx);
    g = activeAdvance(g, step, hourFlows);
    // Casual profile: 4 sessions of 15 active minutes per day; each absence (~5h45) settles the 2h offline cap.
    if (o.profile === 'casual' && s % 3 === 0) {
      const r = offlineSettle(g, clock, 5.75 * 3600, hourFlows);
      g = r.game; offlineCredited += r.credited;
    } else clock.now += step * 1000;
    const hour = s / stepsPerHour;
    if (!firsts.league && g.league.reports.length) firsts.league = hour;
    for (const d of [15, 10, 5, 3, 1]) if (!firsts[`div${d}`] && g.league.best <= d) firsts[`div${d}`] = hour;
    if (!firsts.senior && count(g, 4) > 0) firsts.senior = hour;
    if (Number.isInteger(hour)) {
      addFlows(total, hourFlows);
      o.onHour?.(hour, g);
      if (o.hourlyRows) hourly.push({ hour, division: g.league.division, cash: g.cash, net: economy(g).net, strength: clubStrength(g), seniors: count(g, 4) });
      if (o.checkpoints.includes(hour)) rows.push({ hour, ...snapshot(g), flowsLastHour: hourFlows, flowsTotal: JSON.parse(JSON.stringify(total)), packs: ctx.packs, packCash: ctx.packCash, offlineCredited });
      hourFlows = emptyFlows();
    }
  }
  return { game: g, rows, firsts, hourly, ctx };
}

export const fmt = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return (n / 1e9).toFixed(2) + ' mia';
  if (a >= 1e6) return (n / 1e6).toFixed(2) + ' mio';
  if (a >= 1e4) return (n / 1e3).toFixed(1) + 'k';
  if (a >= 100) return n.toFixed(0);
  return n.toFixed(2);
};
