// WP05: the ONE place that reads feature flags for the club calendar, the match counters and
// B1/B1b (Master spec A §6.6, §7.1-7.3). Everything else in WP05 asks this module, so wiring the
// real flag source is a one-line change here.
//
// Source: WP04 `isFeatureEnabled(name): boolean` (contract kontrakter/wp04-config-api.md;
// unknown name -> false). Until WP04 is merged into this branch the source answers false for
// every flag (= RC 1.2.0 behaviour). Checks swap the source with `withWp05Flags`.
//
// Flags (all serverMayDisable, TF1):
//   calendar.clubCalendar  A-UX-50-52, A-FIX-01-05  one public club calendar, season labels
//   fix.matchCounters      A-FIX-10-13              senior / permanent youth counters, walkovers
//   fix.lastMatchCredit    A-FIX-20-24              B1/B1b last senior match credit

export const WP05_FLAGS = ['calendar.clubCalendar', 'fix.matchCounters', 'fix.lastMatchCredit'] as const;
export type Wp05Flag = typeof WP05_FLAGS[number];

/** A-CFG-17 mirror of WP04's CALENDAR_EVENT_TYPES ids (same ids, same order). */
export const CALENDAR_EVENT_IDS = ['seniorMatchday', 'youthRound', 'seasonStart', 'seasonEnd'] as const;
export type CalendarEventId = typeof CALENDAR_EVENT_IDS[number];

type FlagSource = (name: Wp05Flag) => boolean;
const RC_SOURCE: FlagSource = () => false;
let source: FlagSource = RC_SOURCE;

export function wp05Flag(name: Wp05Flag): boolean {
  try { return source(name) === true; } catch { return false; }
}

export const clubCalendarOn = () => wp05Flag('calendar.clubCalendar');
export const matchCountersOn = () => wp05Flag('fix.matchCounters');
export const lastMatchCreditOn = () => wp05Flag('fix.lastMatchCredit');
/** `clk` is maintained while either feature that reads it is on. */
export const clkMaintainedOn = () => clubCalendarOn() || matchCountersOn();

/** Checks only: run `fn` with the given flags on (all others off), then restore. */
export function withWp05Flags<T>(on: readonly Wp05Flag[] | 'all' | 'none', fn: () => T): T {
  const prev = source;
  const set = new Set<Wp05Flag>(on === 'all' ? WP05_FLAGS : on === 'none' ? [] : on);
  source = name => set.has(name);
  try { return fn(); } finally { source = prev; }
}
