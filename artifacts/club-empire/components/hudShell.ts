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
