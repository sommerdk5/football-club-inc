// Extensible registers (MASTER-del-A §3.2, A-CFG-17/18; WP04). Part A defines the initial types;
// Part B appends new ones here (never removes or renames), and UI code renders any registered kind
// without a rewrite. Labels are English (A-INV-07). No numbers live here.

export type RegistryEntry = { readonly id: string; readonly label: string; readonly addedIn: 'A' | 'B' };

/** A-CFG-17 / A-UX-51: kinds of club-calendar events. Derived only from matchdays played in the app (A-UX-52). */
export const CALENDAR_EVENT_TYPES = Object.freeze([
  { id: 'seniorMatchday', label: 'Senior matchday', addedIn: 'A' },
  { id: 'youthRound', label: 'Youth round', addedIn: 'A' },
  { id: 'seasonStart', label: 'Season start', addedIn: 'A' },
  { id: 'seasonEnd', label: 'Season end', addedIn: 'A' },
] as const satisfies readonly RegistryEntry[]);
export type CalendarEventType = typeof CALENDAR_EVENT_TYPES[number]['id'];

/** A-CFG-18 / A-UX-30: kinds of consequence lines. Values always come from providers.ts. */
export const CONSEQUENCE_KINDS = Object.freeze([
  { id: 'cash', label: 'Cash', addedIn: 'A' },
  { id: 'wagePerMin', label: 'Wages / min', addedIn: 'A' },
  { id: 'capacity', label: 'Capacity', addedIn: 'A' },
] as const satisfies readonly RegistryEntry[]);
export type ConsequenceKind = typeof CONSEQUENCE_KINDS[number]['id'];
