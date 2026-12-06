// Round 3 L1 (flag club.stadiumGoal): stadium capacity and investment goal. Pure, read-only view model.
// Every number comes from the engine's own functions (matchdayForecast, stadiumPrice, ticketRevenue,
// cleaningCost, matchSeconds, leagueEligibility) applied to the real state and to a COPY with one more
// stand level. Nothing here writes to a save or changes the economy.
//
// Honesty rules (owner master order 6.12.2026, L1): when payback cannot be computed reliably the view
// says why (`payback.kind === 'none'`) and the card shows "—" plus a phrase, never a number:
//   no-stadium        the senior stadium is not built yet (stands cannot be bought)
//   no-league         no league matchdays are played yet, so seats earn nothing
//   seats-not-needed  demand fits in today's seats: more seats add no fans
//   no-gain           the extra fans would not add net ticket income
//   too-long          the payback is longer than PAYBACK_CAP_MINUTES of play
//   missing-input     a price, demand or income is not a finite number
import { STANDS, cleaningCost, leagueEligibility, matchSeconds, matchdayForecast, stadiumPrice, ticketRevenue, type Game } from '../../game/engine';

export type StandKey = typeof STANDS[number];
/** Beyond 100 hours of active play we do not show a number ("more than 100 h of play"). */
export const PAYBACK_CAP_MINUTES = 100 * 60;
/** Match reports kept by the engine (g.league.reports); the sold-out run cannot look further back. */
export const REPORT_WINDOW = 12;

export type PaybackNone = 'no-stadium' | 'no-league' | 'seats-not-needed' | 'no-gain' | 'too-long' | 'missing-input';
export type Payback = { kind: 'minutes'; minutes: number } | { kind: 'none'; reason: PaybackNone };

export type StadiumGoalView = {
  built: boolean;
  /** League matchdays are being played (11+ seniors and the stadium). */
  league: boolean;
  capacity: number;
  /** Fans who want a ticket at a regular matchday (a booked one-off campaign is left out). */
  demand: number;
  attendance: number;
  soldOut: boolean;
  /** Most recent consecutive played matchdays where every seat was taken (0..REPORT_WINDOW). */
  soldOutRun: number;
  /** Matchdays the sold-out run could be read from (g.league.reports.length). */
  reportsSeen: number;
  /** Cheapest next stand level (same price rule as the Stadium screen); null before the stadium exists. */
  next: { key: StandKey; level: number; price: number; seats: number } | null;
  /** Price of the stadium itself while it is not built (the first step of the goal). */
  stadiumPrice: number;
  /** Fans the next stand would actually seat at today's demand (0..seats). */
  extraFans: number;
  /** Ticket income after cleaning added per matchday by the next stand; null when not computable. */
  perMatchday: number | null;
  /** The same spread over the match interval (matchSeconds), in money per active minute. */
  perMinute: number | null;
  payback: Payback;
};

const finite = (...n: number[]) => n.every(Number.isFinite);

/** Cheapest stand to expand next; ties keep the Stadium screen's order (North, South, East, West). */
export function nextStand(g: Game): StandKey {
  return STANDS.reduce((best, k) => (stadiumPrice(g, k) < stadiumPrice(g, best) ? k : best), STANDS[0]);
}

/** Trailing run of reports with attendance at capacity (the engine caps attendance at capacity). */
export function soldOutRun(g: Game): number {
  const r = g.league.reports;
  let n = 0;
  for (let i = r.length - 1; i >= 0; i--) {
    if (r[i].capacity > 0 && r[i].attendance >= r[i].capacity) n++;
    else break;
  }
  return n;
}

/** Net ticket gate of one matchday at `attendance`, using the engine's own income and cost functions. */
const gate = (g: Game, attendance: number) => ticketRevenue(g, attendance) - cleaningCost(g, attendance);

export function stadiumGoal(g: Game): StadiumGoalView {
  // A booked campaign is a one-off boost for the next match only; payback is about every matchday.
  const base: Game = g.campaign ? { ...g, campaign: false } : g;
  const f = matchdayForecast(base);
  const built = g.stadiumOwned;
  const league = leagueEligibility(g).eligible;
  const run = soldOutRun(g);
  const common = {
    built, league, capacity: f.capacity, demand: f.demand, attendance: f.attendance,
    soldOut: f.demand >= f.capacity && f.capacity > 0, soldOutRun: run, reportsSeen: g.league.reports.length,
    stadiumPrice: g.config.prices.stadium,
  };
  if (!built) return { ...common, next: null, extraFans: 0, perMatchday: null, perMinute: null, payback: { kind: 'none', reason: 'no-stadium' } };

  const key = nextStand(g);
  const price = stadiumPrice(g, key);
  const after: Game = { ...base, stadium: { ...base.stadium, [key]: base.stadium[key] + 1 } };
  const f2 = matchdayForecast(after);
  const seats = f2.capacity - f.capacity;
  const extraFans = Math.max(0, f2.attendance - f.attendance);
  const perMatchday = gate(after, f2.attendance) - gate(base, f.attendance);
  const matchMinutes = matchSeconds(g) / 60;
  const perMinute = perMatchday / matchMinutes;
  const next = { key, level: g.stadium[key] + 1, price, seats };
  const view = (payback: Payback, known = true): StadiumGoalView => ({
    ...common, next, extraFans,
    perMatchday: known ? perMatchday : null, perMinute: known ? perMinute : null, payback,
  });

  if (!finite(price, seats, f.demand, f2.attendance, perMatchday, perMinute, matchMinutes) || price <= 0 || matchMinutes <= 0) {
    return view({ kind: 'none', reason: 'missing-input' }, false);
  }
  if (extraFans <= 0) return view({ kind: 'none', reason: 'seats-not-needed' });
  if (perMatchday <= 0) return view({ kind: 'none', reason: 'no-gain' });
  // Gain is real but only paid on league matchdays: without a league there is no payback yet.
  if (!league) return view({ kind: 'none', reason: 'no-league' });
  const minutes = price / perMinute;
  if (!Number.isFinite(minutes) || minutes > PAYBACK_CAP_MINUTES) return view({ kind: 'none', reason: 'too-long' });
  return view({ kind: 'minutes', minutes });
}

/** "≈ 45 min", "≈ 3 h 20 min", "≈ 12 h" of active play. Only for a computed payback. */
export function formatPlayTime(minutes: number): string {
  const m = Math.max(1, Math.round(minutes));
  if (m < 60) return `≈ ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return h >= 10 || r === 0 ? `≈ ${Math.round(m / 60)} h` : `≈ ${h} h ${r} min`;
}

/** Short honest phrase for a payback that is not shown as a number. */
export const PAYBACK_REASON: Readonly<Record<PaybackNone, string>> = Object.freeze({
  'no-stadium': 'Build the stadium first',
  'no-league': 'Starts with league matchdays',
  'seats-not-needed': 'Not needed yet: seats to spare',
  'no-gain': 'No extra ticket income',
  'too-long': `More than ${PAYBACK_CAP_MINUTES / 60} h of play`,
  'missing-input': 'Cannot be estimated',
});

/** Sold-out status line: derived from match reports when there are any, else demand vs seats. */
export function soldOutLine(v: StadiumGoalView): string {
  if (!v.built) return `${v.demand.toLocaleString('en-US')} fans want in · no stadium yet`;
  if (v.soldOutRun > 0) return `Sold out the last ${v.soldOutRun} matchday${v.soldOutRun === 1 ? '' : 's'}`;
  if (v.reportsSeen > 0 && v.soldOut) return 'Sold out from the next matchday';
  return v.soldOut ? 'Demand exceeds the seats' : `${(v.capacity - v.attendance).toLocaleString('en-US')} seats to spare`;
}
