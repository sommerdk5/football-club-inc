// Save size and performance budgets (Master spec A §4.5, A-SAV-30/31/32).
//
// Part A budgets, not economy values: 400 KB is the hard T3 limit and 250 KB the plan target
// at 1,000 h (owner decision §15 nr. 5; coordinator 5.12.2026: 1 KB = 1000 bytes, so 400 KB =
// 400 000 bytes). Writing must stay < 16 ms in the Node perf proxy (T2); club year change
// < 50 ms. The values equal WP04's TUNING keys (A-CFG-20, see SAVE_BUDGET_TUNING_KEYS); once that
// table is merged, callers read it and pass the budget object, so the signature stays.

export type SaveBudget = {
  /** Hard limit in T3 (bytes, UTF-8). */
  hardLimitBytes: number;
  /** Plan target at 1,000 h (bytes). Exceeding it is reported, not an error. */
  targetBytes: number;
  /** One save serialisation (ms, Node proxy). */
  saveMs: number;
  /** One club year change (ms, Node proxy). Measured by the perf proxy, not here. */
  yearChangeMs: number;
};

export const SAVE_BUDGET: Readonly<SaveBudget> = Object.freeze({
  hardLimitBytes: 400_000,
  targetBytes: 250_000,
  saveMs: 16,
  yearChangeMs: 50,
});

/** Which TUNING key (WP04) each budget field mirrors. targetBytes has no key yet (Part B). */
export const SAVE_BUDGET_TUNING_KEYS = Object.freeze({
  hardLimitBytes: 'save.maxBytes',
  saveMs: 'perf.saveWriteMs',
  yearChangeMs: 'perf.clubYearRolloverMs',
} as const);

/** Part A sections are bounded by caps, not by play time (A-SAV-32). */
export const SECTION_MAX_BYTES = 1024;

/** UTF-8 byte length without allocating. */
export function utf8ByteLength(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length && (text.charCodeAt(i + 1) & 0xfc00) === 0xdc00) { n += 4; i++; }
    else n += 3;
  }
  return n;
}

export type SaveMeasurement = {
  bytes: number;
  serializeMs: number;
  overHardLimit: boolean;
  overTarget: boolean;
  overSaveMs: boolean;
};

const defaultClock = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();

/**
 * Serialises a save exactly like the game does (JSON.stringify) and measures it. The text is
 * returned so a caller can write it without serialising twice (measurement hook).
 */
export function measureSave(save: unknown, clock: () => number = defaultClock, budget: Readonly<SaveBudget> = SAVE_BUDGET): { text: string; m: SaveMeasurement } {
  const t0 = clock();
  const text = JSON.stringify(save);
  const serializeMs = Math.max(0, clock() - t0);
  const bytes = utf8ByteLength(text);
  return {
    text,
    m: { bytes, serializeMs, overHardLimit: bytes > budget.hardLimitBytes, overTarget: bytes > budget.targetBytes, overSaveMs: serializeMs > budget.saveMs },
  };
}

/** Size of each top-level key of a save in bytes (for reports: where does the size go?). */
export function sectionSizes(save: Record<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(save)) out[k] = v === undefined ? 0 : utf8ByteLength(JSON.stringify(v));
  return out;
}
