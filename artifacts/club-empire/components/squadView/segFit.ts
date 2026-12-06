// Segmented control that never clips a label (round 3, F4/TF-A-06). Pure layout decision, tested
// headlessly in game/league-squad-r3.check.ts: the labels share the row equally (as the RC Seg) when every
// label fits its equal share on one line; otherwise the tabs size to their labels and the row
// scrolls sideways (iPhone SE, long labels, Dynamic Type up to 1.3×). Text stays >= 12 pt.
import { fitsLine } from '@/components/nameFit';

/** Seg geometry (components/ui.tsx Seg): 3 pt track padding, 8 pt gap (s.row), label 12 pt. */
export const SEG = Object.freeze({ pad: 3, gap: 8, size: 12, tabPadX: 10, minTab: 56 });
/** Dynamic Type cap used by the round-3 controls (a11y.dynamicType, HUD_MAX_FONT_SCALE). */
export const SEG_MAX_SCALE = 1.3;

/** `room` = width available to the whole control in pt. */
export function segLayout(labels: readonly string[], room: number, scale = 1): 'fill' | 'scroll' {
  const s = Math.min(scale, SEG_MAX_SCALE);
  const n = Math.max(1, labels.length);
  const share = (room - 2 * SEG.pad - SEG.gap * (n - 1)) / n;
  return labels.every((l) => fitsLine(l, SEG.size * s, share)) ? 'fill' : 'scroll';
}
