// Tabular figures for ticking numbers (A-DS-10, WP06b, coordinator decision): Big Shoulders has no
// `tnum`, so each digit gets a fixed-width cell as wide as the font's widest digit. Pure, no RN.
// Widths are the advance of the widest of '0'–'9' in units per em, read from the bundled font files
// (game/wp06b-design.check.ts re-reads the files and fails if these drift).

/** Widest digit advance / unitsPerEm per font family name. */
export const DIGIT_EM: Readonly<Record<string, number>> = Object.freeze({
  BigShoulders_700Bold: 986 / 2000, // assets/fonts/BigShoulders-Bold.ttf, '4'
  Inter_700Bold: 1385 / 2048, // @expo-google-fonts/inter Inter_700Bold.ttf, '4'
});

/** Cell width in pt for one digit at `size` and the system font scale; null for an unknown font. */
export function digitCell(font: string, size: number, fontScale = 1): number | null {
  const em = DIGIT_EM[font];
  if (em === undefined || !(size > 0)) return null;
  const scale = Number.isFinite(fontScale) && fontScale > 0 ? fontScale : 1;
  return Math.ceil(em * size * scale * 100) / 100;
}

export type DigitSegment = { readonly digit: true; readonly ch: string } | { readonly digit: false; readonly text: string };

/** "+$1.235M/min" -> '+$' · 1 · '.' · 2 · 3 · 5 · 'M/min'. Digits are single cells; the rest is grouped. */
export function splitDigits(text: string): DigitSegment[] {
  const out: DigitSegment[] = [];
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') out.push({ digit: true, ch });
    else {
      const last = out[out.length - 1];
      if (last && !last.digit) out[out.length - 1] = { digit: false, text: last.text + ch };
      else out.push({ digit: false, text: ch });
    }
  }
  return out;
}

/** Factor (≤ 1) that makes `digits` cells of width `cell` fit in `maxWidth` pt; 1 when they already fit. */
export function fitScale(cell: number, digits: number, maxWidth: number): number {
  const total = cell * digits;
  return total > maxWidth && maxWidth > 0 ? maxWidth / total : 1;
}
