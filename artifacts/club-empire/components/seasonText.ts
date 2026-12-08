// Season text for the UI (WP05 S1-S9 wiring, kontrakter/wp05-ui.md). Pure, no React Native.
// cal = flag calendar.clubCalendar. OFF: the RC 1.2.0 text, character for character.
// ON: WP05's formatters, so club season 0 reads "Pre-season" / "Pre" instead of "Season 0".
import { seasonLabel, seasonShort } from '@/game/calendar';

/** "Season 8" / "Pre-season". */
export const seasonWord = (cal: boolean, n: number): string => (cal ? seasonLabel(n) : `Season ${n}`);
/** "SEASON 8" / "PRE-SEASON". */
export const seasonCaps = (cal: boolean, n: number): string => (cal ? seasonLabel(n).toUpperCase() : `SEASON ${n}`);
/** "S8" / "Pre". */
export const seasonAbbr = (cal: boolean, n: number): string => (cal ? seasonShort(n) : `S${n}`);
