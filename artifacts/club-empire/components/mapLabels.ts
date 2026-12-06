// Map label floor (product review 2.0.0 issue 8 / D3). Pure, no React Native, so
// game/map-labels.check.ts tests it headlessly. Only with ui.typographyV2 ON (A-DS-13 12 pt
// floor); OFF every function returns the RC value, so the RC map is unchanged.
//
// The grounds map draws in world units; on screen a world unit is `scale` pt (committed camera
// scale). A label is therefore at least TEXT_FLOOR / scale world units. Labels that would not fit
// their plot at that size are replaced by an icon (padlock / "+"); floating tags that would have
// to grow past MAP_TAG_MAX_WORLD (far zoom) are hidden; labels are kept inside the visible map.
import { TEXT_FLOOR } from '@/constants/tokens';

export type MapView = { x: number; y: number; width: number; height: number };
/** Average advance of the bold map label font, in em (the RC Tag box uses 0.58; 0.62 is safer). */
export const MAP_LABEL_EM = 0.62;
/** Largest world size a floating tag may grow to; beyond it (scale < 0.25) the tag is hidden. */
export const MAP_TAG_MAX_WORLD = 48;
/** Share of a plot's projected width a label may use. */
export const PLOT_LABEL_ROOM = 0.75;
/** Projected width (world units) of a w × d plot: project() maps x - y to 17 units per tile. */
export const plotSpan = (w: number, d: number) => (w + d) * 17;
/** On-screen margin (pt) kept between a label and the map edge. */
export const EDGE_MARGIN_PT = 4;

/** World font size so the label is >= TEXT_FLOOR pt on screen. OFF: `size` unchanged. */
export function mapFont(size: number, scale: number, on: boolean): number {
  if (!on || !(scale > 0)) return size;
  return Math.max(size, TEXT_FLOOR / scale);
}

/** Estimated width (world units) of a label at `size`. */
export const mapTextWidth = (text: string, size: number) => [...text].length * size * MAP_LABEL_EM;

/** Font size of a label inside a plot, or null when it does not fit there at the floor (use an icon).
 *  OFF: always the RC size. */
export function plotLabelSize(text: string, size: number, scale: number, on: boolean, span: number): number | null {
  const f = mapFont(size, scale, on);
  if (!on) return f;
  return mapTextWidth(text, f) <= span * PLOT_LABEL_ROOM ? f : null;
}

/** Floating tag size, or null when the floor would need more than MAP_TAG_MAX_WORLD. OFF: `size`. */
export function tagSize(size: number, scale: number, on: boolean): number | null {
  const f = mapFont(size, scale, on);
  return on && f > size && f > MAP_TAG_MAX_WORLD ? null : f;
}

/** Centre x of a label `width` wide, moved so it stays inside the visible map. OFF / no view: x. */
export function clampLabelX(x: number, width: number, view: MapView | null, scale: number, on: boolean): number {
  if (!on || !view || !(scale > 0)) return x;
  const m = EDGE_MARGIN_PT / scale;
  const lo = view.x + m + width / 2, hi = view.x + view.width - m - width / 2;
  if (lo > hi) return view.x + view.width / 2;
  return Math.min(hi, Math.max(lo, x));
}

/** Anchor y of a label that spans [y - above, y + below], moved so it stays inside the visible map
 *  (review R1: vertical as well as horizontal). OFF / no view: y. Taller than the map: centred. */
export function clampLabelY(y: number, above: number, below: number, view: MapView | null, scale: number, on: boolean): number {
  if (!on || !view || !(scale > 0)) return y;
  const m = EDGE_MARGIN_PT / scale;
  const lo = view.y + m + above, hi = view.y + view.height - m - below;
  if (lo > hi) return view.y + view.height / 2 + (above - below) / 2;
  return Math.min(hi, Math.max(lo, y));
}
/** Text extent around its baseline, as a share of the font size (for clampLabelY). */
export const TEXT_ASCENT = 0.8, TEXT_DESCENT = 0.25;

/** Icon size (world units) for a plot whose label was replaced: TEXT_FLOOR pt on screen. */
export const iconSize = (scale: number) => TEXT_FLOOR / (scale > 0 ? scale : 1);
