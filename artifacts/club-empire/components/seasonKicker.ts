// Round 3 D5 review R2: the season kicker on the League hub and the youth department card may not
// grow to a third line because of the youth season (calendar.youthSeasonLabel). Pure, no React
// Native, so game/calendar-youth-label.check.ts tests it headlessly.
// Rule: the full form ("SEASON 8 · YOUTH SEASON 13 · ROUND 4/10") is kept when the whole kicker
// fits in at most 2 lines; otherwise the approved short form ("SEASON 8 · Y13 · ROUND 4/10",
// owner decision 6: "Y31") is shown, and where even that needs a 3rd line an optional prefix
// (the League hub's "MATCHDAY n · ") is dropped. VoiceOver always reads the full text (see useSeasonKicker).
// Widths use the header-fit estimate (Inter Bold advance table + safety margin, errs towards the
// short form).
import { KICKER_LETTER_SPACING, linesNeeded } from '@/components/headerFit';

export type SeasonLabels = { full: string; short: string };
/** Most lines the kicker may take with the full form. */
export const KICKER_MAX_LINES = 2;

/** The kicker text for `room` pt at `size` pt (font scale already applied): `prefix` as given,
 *  the season label in upper case (as the kicker always showed it). The first of these that fits
 *  in KICKER_MAX_LINES wins: prefix + full, prefix + short, then short behind each shorter
 *  fallback prefix in turn (visual finding I-2: at 320 pt "MATCHDAY 121 · " is dropped, on the
 *  department card first the format, then the league name; last, the round). VoiceOver always
 *  reads the full text.
 *  If none fits (very large text), the last, shortest one is shown. Without a short form (youth
 *  season label OFF) the text is exactly as before. */
export function pickSeasonKicker(prefix: string, labels: SeasonLabels, room: number, size: number, letterSpacing = KICKER_LETTER_SPACING, fallbackPrefixes: readonly string[] = []): string {
  const full = `${prefix}${labels.full.toUpperCase()}`;
  if (labels.short === labels.full || !(room > 0)) return full;
  const short = labels.short.toUpperCase();
  const last = fallbackPrefixes.length ? fallbackPrefixes[fallbackPrefixes.length - 1] : prefix;
  // Last resort (large Dynamic Type on 320 pt): the round is dropped, "SEASON 8 · Y13".
  const tiny = `${last}${short.replace(/ · ROUND \d+\/\d+$/, '')}`;
  const candidates = [full, `${prefix}${short}`, ...fallbackPrefixes.map(p => `${p}${short}`), tiny];
  return candidates.find(t => linesNeeded(t, size, room, letterSpacing) <= KICKER_MAX_LINES) ?? candidates[candidates.length - 1];
}

/** VoiceOver label: the full season label whenever a short form exists (`spoken` = the prefix as
 *  words); undefined without the youth season label, so the Text is read exactly as before. */
export const seasonKickerA11y = (spoken: string, labels: SeasonLabels): string | undefined =>
  (labels.short === labels.full ? undefined : `${spoken}${labels.full}`);
