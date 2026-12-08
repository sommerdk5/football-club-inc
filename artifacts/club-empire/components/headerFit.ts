// Header identity fit (product review 2.0.0, issue 3 / D1). Pure, no React Native, so
// game/header-fit.check.ts tests it headlessly. Only used while a Part A header flag is ON
// (ui.hudV2, nav.tabsV2, nav.shopFromBalance or ui.typographyV2); with all of them OFF the
// RC header (one line, ellipsis) is rendered unchanged.
//
// Rule: the club name is never cut while it can be shown at >= 12 pt (TEXT_FLOOR) on at most
// two lines. 1) The kicker drops the screen title (the tab bar already names the screen) when
// "TITLE · DIV n" does not fit on one line. 2) The name shrinks a little on one line, then wraps
// to two lines, never below 12 pt. 3) If that still does not fit beside the controls (iPhone SE,
// long names), the identity gets its own row above the controls ("stacked").
// Widths are estimates from the Inter Bold advance table below (no kerning, so slightly wide)
// plus a safety margin, so the estimate errs towards wrapping or stacking, never towards clipping.
import { TEXT_FLOOR } from '@/constants/tokens';

/** Inter Bold advance widths for U+0020..U+007E, font units (unitsPerEm 2048). Read from
 *  @expo-google-fonts/inter 700Bold/Inter_700Bold.ttf; game/header-fit.check.ts re-reads the file. */
export const INTER_BOLD_UPEM = 2048;
export const INTER_BOLD_ADVANCE: readonly number[] = Object.freeze([
  485, 692, 1130, 1329, 1341, 2080, 1376, 694, 772, 772, 1145, 1390, 684, 958, 684, 795,
  1381, 883, 1290, 1322, 1385, 1274, 1330, 1191, 1333, 1330, 684, 702, 1390, 1390, 1390, 1146,
  2081, 1529, 1355, 1515, 1479, 1244, 1202, 1537, 1530, 575, 1197, 1473, 1158, 1908, 1561, 1578,
  1327, 1591, 1345, 1341, 1367, 1499, 1529, 2125, 1512, 1497, 1360, 772, 795, 772, 997, 975,
  748, 1189, 1291, 1205, 1291, 1220, 815, 1294, 1275, 555, 555, 1188, 555, 1869, 1275, 1256,
  1291, 1291, 834, 1147, 750, 1275, 1228, 1741, 1188, 1233, 1173, 960, 761, 960, 1390,
]);
/** Characters outside the table (accents, other scripts, "·") count as the widest ASCII glyph. */
const WIDEST = Math.max(...INTER_BOLD_ADVANCE);
/** Estimate safety: 5 % plus 2 pt per line. */
const SAFETY = 1.05;
const SAFETY_PT = 2;

/** Width in pt of `text` in Inter Bold at `size` pt (already multiplied by the font scale). */
export function textWidth(text: string, size: number, letterSpacing = 0): number {
  let units = 0;
  let n = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    units += c >= 32 && c <= 126 ? INTER_BOLD_ADVANCE[c - 32] : WIDEST;
    n++;
  }
  return (units / INTER_BOLD_UPEM) * size + letterSpacing * n;
}

const fits = (w: number, room: number) => w * SAFETY + SAFETY_PT <= room;

/** Lines `text` needs at `size` in `room` pt with greedy word wrap; Infinity when one word alone is too wide. */
export function linesNeeded(text: string, size: number, room: number, letterSpacing = 0): number {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  let lines = 1;
  let line = '';
  for (const word of words) {
    if (!fits(textWidth(word, size, letterSpacing), room)) return Infinity;
    const next = line ? `${line} ${word}` : word;
    if (fits(textWidth(next, size, letterSpacing), room)) line = next;
    else { lines++; line = word; }
  }
  return lines;
}

/** Header geometry, mirrored from components/ui.tsx (game/header-fit.check.ts reads it from there). */
export const HEADER_GEOMETRY = Object.freeze({
  padX: 14, gap: 8, ring: 44, gear: 44,
  club: Object.freeze({ crest: 40, margin: 6, name: 19 }),
  compact: Object.freeze({ crest: 32, margin: 4, name: 15 }),
});
export const KICKER_LETTER_SPACING = 1.6;
/** Smallest the name may shrink on ONE line before it wraps instead (pt below its base size). */
export const NAME_SHRINK_ON_ONE_LINE = 4;

export type HeaderFitInput = {
  /** Window width in pt. */
  width: number;
  /** 'compact' = ui.hudV2 compact HUD (crest, identity, ring, gear, cash column); 'unified' =
   *  ui.hudUnified (the compact row without the ring); otherwise the Club/RC row (crest, identity, gear, cash). */
  variant: 'club' | 'compact' | 'unified';
  gear: boolean;
  /** Width of the cash column (cash line, and net/min under it on compact). */
  column: number;
  /** Font scale the header text is rendered at (system scale, capped by the HUD cap). */
  scale: number;
  /** Kicker font size in pt before scaling (fs(11)). */
  kickerSize: number;
  title: string;
  /** headerKicker(): "DIV 15" or "DIV 2 · TEAM NAME"; may be empty. */
  kicker: string;
  name: string;
  /** ui.hudUnified (visual check I-1): when "DIV n · TEAM NAME" does not fit on one line, show "DIV n"
   *  instead of cutting the team name. OFF/undefined = the earlier rule (team name may end in "…"). */
  shortKicker?: boolean;
};

export type HeaderFit = {
  stacked: boolean;
  /** Kicker text to render (one line; a long permanent team name may still end in an ellipsis). */
  kicker: string;
  /** Name font size in pt before scaling (>= TEXT_FLOOR). */
  nameSize: number;
  nameLines: 1 | 2;
  /** False only when not even the stacked row can hold the name at 12 pt on two lines. */
  fitsFully: boolean;
  /** Identity width the estimate used (pt). */
  room: number;
};

/** The RC kicker text: "CLUB GROUNDS  ·  DIV 15". */
export const fullKicker = (title: string, kicker: string) => `${title.toUpperCase()}${kicker ? `  ·  ${kicker}` : ''}`;

/** Identity width beside the controls, or alone on its row when stacked. */
export function identityRoom(i: Pick<HeaderFitInput, 'width' | 'variant' | 'gear' | 'column'>, stacked: boolean): number {
  const g = HEADER_GEOMETRY;
  const v = i.variant === 'club' ? g.club : g.compact;
  const inner = i.width - 2 * g.padX - v.crest - g.gap - v.margin;
  if (stacked) return Math.max(0, inner);
  const controls = (i.variant === 'compact' ? g.ring + g.gap : 0) + (i.gear ? g.gear + g.gap : 0) + i.column + g.gap;
  return Math.max(0, inner - controls);
}

function fitIn(i: HeaderFitInput, room: number): Omit<HeaderFit, 'stacked'> {
  const base = i.variant === 'club' ? HEADER_GEOMETRY.club.name : HEADER_GEOMETRY.compact.name;
  const k = i.kickerSize * i.scale;
  const full = fullKicker(i.title, i.kicker);
  const kicker0 = !i.kicker || fits(textWidth(full, k, KICKER_LETTER_SPACING), room) ? full : i.kicker;
  // "DIV n" must always be readable; a long team name after it may truncate (by design, views.ts).
  const head = (i.kicker || full).split('  ·  ')[0].split(' · ')[0];
  const kicker = i.shortKicker && kicker0 === i.kicker && !fits(textWidth(kicker0, k, KICKER_LETTER_SPACING), room) ? head : kicker0;
  const kickerOk = fits(textWidth(head, k, KICKER_LETTER_SPACING), room);
  const floor = TEXT_FLOOR;
  const oneLineMin = Math.max(floor, base - NAME_SHRINK_ON_ONE_LINE);
  for (let size = base; size >= oneLineMin; size--) {
    if (fits(textWidth(i.name, size * i.scale), room)) return { kicker, nameSize: size, nameLines: 1, fitsFully: kickerOk, room };
  }
  for (let size = base; size >= floor; size--) {
    if (linesNeeded(i.name, size * i.scale, room) <= 2) return { kicker, nameSize: size, nameLines: 2, fitsFully: kickerOk, room };
  }
  return { kicker, nameSize: floor, nameLines: 2, fitsFully: false, room };
}

/** Where the header identity goes and how big the name is (see the rule at the top). */
export function headerFit(i: HeaderFitInput): HeaderFit {
  const row = fitIn(i, identityRoom(i, false));
  if (row.fitsFully) return { stacked: false, ...row };
  return { stacked: true, ...fitIn(i, identityRoom(i, true)) };
}

/** Upper bound of the cash column width: every cash character as one widest-digit cell (the
 *  count TabNum's fitText uses) plus 10 % for "$" and unit letters, the shop "+" with its gap when
 *  the balance opens the Shop, and on compact the net/min line under it (digits as the widest digit). */
export function cashColumnEstimate(o: { cashChars: number; cashCell: number; plus: number; net?: string; netSize?: number }): number {
  const line = o.cashChars * o.cashCell * 1.1 + o.plus;
  const net = o.net !== undefined && o.netSize !== undefined ? textWidth(o.net.replace(/[0-9]/g, '4'), o.netSize) : 0;
  return Math.ceil(Math.max(line, net));
}
