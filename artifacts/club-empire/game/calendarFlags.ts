// WP05: the ONE place that reads feature flags for the club calendar, the match counters and
// B1/B1b (Master spec A §6.6, §7.1-7.3). Everything else in WP05 asks this module, so wiring the
// real flag source is a one-line change here.
//
// Source: WP04 `isFeatureEnabled(name): boolean` from game/contracts (contract
// kontrakter/wp04-config-api.md; unknown name -> false, compiled default off, the server
// kill-switch can only turn these flags off). Checks swap the source with `withWp05Flags`.
//
// Flags (all serverMayDisable, TF1):
//   calendar.clubCalendar  A-UX-50-52, A-FIX-01-05  one public club calendar, season labels
//   fix.matchCounters      A-FIX-10-13              senior / permanent youth counters, walkovers
//   fix.lastMatchCredit    A-FIX-20-24              B1/B1b last senior match credit

import { isFeatureEnabled } from './contracts/featureFlags';
import { CALENDAR_EVENT_TYPES } from './contracts/registries';

export const WP05_FLAGS = ['calendar.clubCalendar', 'fix.matchCounters', 'fix.lastMatchCredit'] as const;
export type Wp05Flag = typeof WP05_FLAGS[number];

/** A-CFG-17: the calendar's event kinds come from WP04's register (Part B appends there). */
export const CALENDAR_EVENT_IDS = CALENDAR_EVENT_TYPES.map(t => t.id);
export type CalendarEventId = typeof CALENDAR_EVENT_TYPES[number]['id'];

type FlagSource = (name: Wp05Flag) => boolean;
const WP04_SOURCE: FlagSource = name => isFeatureEnabled(name);
let source: FlagSource = WP04_SOURCE;

export function wp05Flag(name: Wp05Flag): boolean {
  try { return source(name) === true; } catch { return false; }
}

export const clubCalendarOn = () => wp05Flag('calendar.clubCalendar');
export const matchCountersOn = () => wp05Flag('fix.matchCounters');
export const lastMatchCreditOn = () => wp05Flag('fix.lastMatchCredit');
/** `clk` is maintained while either feature that reads it is on. */
export const clkMaintainedOn = () => clubCalendarOn() || matchCountersOn();

/** Round 3 D5 (`calendar.youthSeasonLabel`, requires calendar.clubCalendar): the League labels
 *  add the youth season next to the senior "Season N". Display only. Kept apart from WP05_FLAGS so
 *  `withWp05Flags('all')` keeps meaning the WP05 behaviour; checks use `withYouthSeasonLabel`. */
type YouthLabelSource = () => boolean;
const YOUTH_LABEL_WP04: YouthLabelSource = () => isFeatureEnabled('calendar.youthSeasonLabel');
let youthLabelSource: YouthLabelSource = YOUTH_LABEL_WP04;
export function youthSeasonLabelOn(): boolean {
  try { return clubCalendarOn() && youthLabelSource() === true; } catch { return false; }
}
/** Checks only: run `fn` with calendar.youthSeasonLabel on/off, then restore. */
export function withYouthSeasonLabel<T>(on: boolean, fn: () => T): T {
  const prev = youthLabelSource;
  youthLabelSource = () => on;
  try { return fn(); } finally { youthLabelSource = prev; }
}

/** Checks only: run `fn` with the given flags on (all others off), then restore. */
export function withWp05Flags<T>(on: readonly Wp05Flag[] | 'all' | 'none', fn: () => T): T {
  const prev = source;
  const set = new Set<Wp05Flag>(on === 'all' ? WP05_FLAGS : on === 'none' ? [] : on);
  source = name => set.has(name);
  try { return fn(); } finally { source = prev; }
}
