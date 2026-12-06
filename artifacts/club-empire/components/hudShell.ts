// HUD v2 decisions (A-DS-01, WP06b). Pure, no React Native. Flag ui.hudV2; OFF = the RC HUD everywhere.
/** Which HUD variant a screen gets: Club (identity + two pills, ~168 pt) on the Club tab, compact
 *  (cash, net/min under the cash, matchday ring, ~114 pt) on every other tab and sub-screen. */
export type HudVariant = 'rc' | 'club' | 'compact';
export const CLUB_PATH = '/';
export const hudVariantFor = (hudV2: boolean, pathname: string): HudVariant =>
  (!hudV2 ? 'rc' : pathname === CLUB_PATH ? 'club' : 'compact');
/** Matchday ring: progress 0..1 as an SVG stroke offset on a circle of radius r. */
export const ringOffset = (frac: number, r: number): number => {
  const f = Number.isFinite(frac) ? Math.min(1, Math.max(0, frac)) : 0;
  return 2 * Math.PI * r * (1 - f);
};
/**
 * HUD cash on one line (A-DS-10 digit cells, iPhone SE): the title block gives up width down to
 * HEADER_TITLE_MIN (it truncates with an ellipsis). All widths come from onLayout: `title` the title
 * block, `column` the header slot holding the cash (compact: cash + net/min), `line` the cash line
 * (cash + shop "+"), `cash` the cash itself. The cash may use the title's spare width, the slot's
 * width, minus what else sits on its line.
 */
export const HEADER_TITLE_MIN = 44;
export type CashWidths = { title: number; cash: number; line?: number; column?: number };
export const cashRoom = ({ title, cash, line, column }: CashWidths): number => {
  const l = Math.max(line ?? cash, cash);
  const col = Math.max(column ?? l, l);
  return Math.max(0, title + col - HEADER_TITLE_MIN - (l - cash));
};

// --- Round 3 F3 (flag ui.hudUnified): one HUD structure on every screen ----------------------------
/**
 * Rows of the header per screen. `shell` picks the JSX branch in Screen (components/ui.tsx):
 * - 'rc':      RC row (crest 40, name 19, gear, cash) + Hud (NET pill, matchday pill, quick chips).
 * - 'compact': ui.hudV2 compact row (crest 32, ring, gear, cash with net/min under it).
 * - 'unified': ui.hudUnified, the same on every tab and sub-screen:
 *     row 1  crest · club identity · gear · cash with net/min under it   (economy: top right)
 *     row 2  matchday strip, full width: label, clock, progress, ⚠       (matchday: always row 2)
 *     row 3  quick actions, Club only, BELOW the shared rows             (nothing above it moves)
 * With ui.hudUnified OFF the result is exactly the variant from hudVariantFor (RC or ui.hudV2).
 */
export type HudRows = {
  shell: 'rc' | 'compact' | 'unified';
  /** Matchday ring in the identity row (ui.hudV2 compact only). */
  ring: boolean;
  /** Net/min under the cash. */
  netUnderCash: boolean;
  /** RC NET + matchday pills row (Hud). */
  pills: boolean;
  /** Unified full-width matchday strip (row 2). */
  strip: boolean;
  /** Quick-action chips. */
  quick: boolean;
};
/** Visual check I-3 (320×568): below this window height the Club HUD drops its quick-action row, so the
 *  next-goal card and stadium card get room between the HUD and the dock (the dock and the next-goal card
 *  carry the same main actions). iPhone SE 1st gen is 568 pt; SE 2/3 (667) keeps the row. */
export const SHORT_SCREEN_HEIGHT = 600;
/** Visual check I-4: below this width (320 pt, also Display Zoom on mini) at most 2 chips, so none is cut at the edge. */
export const NARROW_SCREEN_WIDTH = 360;
export const quickChipLimit = (width: number): number | undefined => (width < NARROW_SCREEN_WIDTH ? 2 : undefined);

export function hudRows(variant: HudVariant, unified: boolean, pathname: string, windowHeight = Infinity): HudRows {
  if (unified) return { shell: 'unified', ring: false, netUnderCash: true, pills: false, strip: true, quick: pathname === CLUB_PATH && !(windowHeight < SHORT_SCREEN_HEIGHT) };
  if (variant === 'compact') return { shell: 'compact', ring: true, netUnderCash: true, pills: false, strip: false, quick: false };
  return { shell: 'rc', ring: false, netUnderCash: false, pills: true, strip: false, quick: true };
}

/** Vertical layout of the header rows in pt (mirrors components/ui.tsx; game/hud-unified.check.ts reads it). */
export const HUD_V = Object.freeze({
  /** s.header paddingTop above the identity row (added to the safe-area top). */
  padTop: 6,
  /** Identity row: the 44 pt gear / ring / cash column sets the height (stacked adds the name row). */
  identity: 44,
  /** Gap between header rows (RC Hud marginTop 10, unified rows 8). */
  rcGap: 10,
  gap: 8,
  /** hudPill: 7 pt padding + 13 pt value line (≈ 16 pt) = 30 pt. */
  pill: 30,
  /** Quick chips: minHeight 44 (one title line at 1.0×). */
  quick: 44,
  /** Chip text lines (s.chip paddingVertical 6; Inter line ≈ 1.21 × size): title 12 pt, price fs(11) → 12 pt. */
  chipPad: 6,
  chipTitle: 12,
  chipPrice: 12,
  lineFactor: 1.21,
  padBottom: 12,
});

/** Height of the quick-chip row: the tallest chip. With ui.nameFit a title may wrap to 2 lines, and
 *  Dynamic Type (HUD cap 1.3×) scales the text; never below the 44 pt minHeight. The row is in the
 *  header's normal flow, so a taller row pushes the screen content down instead of overlapping it. */
export function quickRowHeight(titleLines: 1 | 2 = 1, scale = 1): number {
  const V = HUD_V;
  const s = Math.min(Math.max(1, scale), 1.3);
  return Math.max(V.quick, Math.ceil(2 * V.chipPad + (titleLines * V.chipTitle + V.chipPrice) * V.lineFactor * s));
}

export type HudSlot = { top: number; height: number };
export type HudSlots = {
  /** Cash (and net/min under it): top-right of the identity row. */
  economy: HudSlot;
  /** Matchday readout (ring, pill or strip). */
  matchday: HudSlot & { kind: 'ring' | 'pill' | 'strip' };
  quick: HudSlot | null;
  /** Total header height below the safe-area top. */
  height: number;
};
/**
 * Where economy and matchday sit (pt below the safe-area top), from the rows and whether the
 * identity is stacked (headerFit; the same for every tab at one width, since it depends on the club
 * name, division and cash only). Pure geometry for the headless check: with ui.hudUnified ON the
 * economy and matchday slots must be identical on every tab.
 */
export function hudSlots(rows: HudRows, stackedNameRow = 0, quickHeight: number = HUD_V.quick): HudSlots {
  const V = HUD_V;
  const id = V.padTop + stackedNameRow;
  const economy = { top: id, height: V.identity };
  let y = id + V.identity;
  let matchday: HudSlots['matchday'];
  let quick: HudSlot | null = null;
  if (rows.ring) matchday = { kind: 'ring', top: id, height: V.identity };
  else {
    y += rows.shell === 'rc' ? V.rcGap : V.gap;
    matchday = { kind: rows.strip ? 'strip' : 'pill', top: y, height: V.pill };
    y += V.pill;
  }
  if (rows.quick) { y += V.gap; quick = { top: y, height: quickHeight }; y += quickHeight; }
  return { economy, matchday, quick, height: y + V.padBottom };
}
