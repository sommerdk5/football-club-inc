// `clk` rev 1: club calendar / counter section (A-SAV-06, owner decision §15 nr. 7).
//
// WP02 only provides the empty frame: `{ rev: 1 }`. WP05 adds the content before TF1 ships
// (A-FIX-05 checkpoints [md, seniorSeason, seniorRound], A-FIX-11 permanent youth match counter,
// A-SAV-07 watermark - see ./watermark.ts) and tightens `valid` accordingly. Until then any extra
// fields are kept as they are. Bounded by caps, not by play time (A-SAV-32: < 1 KB).

export type ClkV1 = { rev: 1 } & Record<string, unknown>;

export const CLK_SECTION = Object.freeze({
  name: 'clk',
  rev: 1,
  create: (): ClkV1 => ({ rev: 1 }),
  valid: (value: unknown): boolean =>
    !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.getPrototypeOf(value) === Object.prototype && (value as { rev?: unknown }).rev === 1,
});
