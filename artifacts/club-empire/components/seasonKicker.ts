// Round 3 D5 review R2: the season kicker on the League hub and the youth department card may not
// grow to a third line because of the youth season (calendar.youthSeasonLabel). Pure, no React
// Native, so game/calendar-youth-label.check.ts tests it headlessly.
// Rule: the full form ("SEASON 8 · YOUTH SEASON 13 · ROUND 4/10") is kept when the whole kicker
// fits in at most 2 lines; otherwise the approved short form ("SEASON 8 · Y13 · ROUND 4/10",
// owner decision 6: "Y31") is shown. VoiceOver always reads the full text (see useSeasonKicker).
// Widths use the header-fit estimate (Inter Bold advance table + safety margin, errs towards the
// short form).
import { KICKER_LETTER_SPACING, linesNeeded } from '@/components/headerFit';

export type SeasonLabels = { full: string; short: string };
/** Most lines the kicker may take with the full form. */
export const KICKER_MAX_LINES = 2;

/** The kicker text for `room` pt at `size` pt (font scale already applied): `prefix` as given,
 *  the season label in upper case (as the kicker always showed it). */
export function pickSeasonKicker(prefix: string, labels: SeasonLabels, room: number, size: number, letterSpacing = KICKER_LETTER_SPACING): string {
  const full = `${prefix}${labels.full.toUpperCase()}`;
  if (labels.short === labels.full || !(room > 0)) return full;
  return linesNeeded(full, size, room, letterSpacing) <= KICKER_MAX_LINES ? full : `${prefix}${labels.short.toUpperCase()}`;
}

/** VoiceOver label: the full season label whenever a short form exists (`spoken` = the prefix as
 *  words); undefined without the youth season label, so the Text is read exactly as before. */
export const seasonKickerA11y = (spoken: string, labels: SeasonLabels): string | undefined =>
  (labels.short === labels.full ? undefined : `${spoken}${labels.full}`);
