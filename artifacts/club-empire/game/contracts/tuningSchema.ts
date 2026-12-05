// TUNING structure (MASTER-del-A §3, A-CFG-01..05, A-CFG-10..20; WP04).
//
// This file is the STRUCTURE of the configuration table: every key with name, unit, type, owner,
// source, status and the build in which it was last changed. VALUES live in tuningValues.ts
// (Part B owns the economic values). The table is code, never save data (A-CFG-02): nothing here
// may be written to g.config or to the save.
//
// Categories:
//  - display   pure presentation; may carry a provisional design value (A-CFG-04).
//  - fixed     an owner-decided constant (e.g. the 5 s Undo window, A-CFG-12).
//  - budget    Part A test budgets (A-CFG-20).
//  - packData  read live from lib/api-zod (A-CFG-19); never copied into tuningValues.ts.
//  - economic  calibrated in Part B. NO value in Part A (A-CFG-03); unused by Part A code paths.

import type { TfBuild } from './flagRegistry';

export const TUNING_UNITS = ['percent', 'seconds', 'ms', 'bytes', 'usd', 'usdPerMinute', 'count', 'minutes', 'ruleTable'] as const;
export type TuningUnit = typeof TUNING_UNITS[number];
export type TuningCategory = 'display' | 'fixed' | 'budget' | 'packData' | 'economic';
export type TuningStatus = 'provisional' | 'locked';

/** Win-chance tiers (A-DS-30/31): 4 descending lower bounds in % → 5 tiers, best first. */
export type WinChanceBands = {
  readonly thresholds: readonly [number, number, number, number];
  readonly labels: readonly [string, string, string, string, string];
};

/** One row of stadium.visualStageRules (A-UX-40/41): the condition under which a stage is reached. */
export type StadiumStageCondition =
  | { readonly kind: 'stadiumNotOwned' }
  /** RC visualStages(g).stadium (average stand level → 1..4) is at least `level`. */
  | { readonly kind: 'visualStadiumAtLeast'; readonly level: 1 | 2 | 3 | 4 }
  /** Not reachable before Part B (stage 6 needs stadium rings). */
  | { readonly kind: 'unreachable' };
export type StadiumStageRule = { readonly stage: 1 | 2 | 3 | 4 | 5 | 6; readonly when: StadiumStageCondition };

export type RewardMinutesEntry = { readonly identifier: string; readonly key: string; readonly rewardMinutes: number };

/**
 * Value type per key. Economic keys are `unknown` on purpose: Part B defines their shape when it
 * fills them; Part A code must not read them.
 */
export interface TuningValueMap {
  'ui.winChanceBands': WinChanceBands;
  'stadium.visualStageRules': readonly StadiumStageRule[];
  'ui.undoWindowSeconds': number;
  'shop.rewardMinutes': readonly RewardMinutesEntry[];
  'save.maxBytes': number;
  'perf.clubYearRolloverMs': number;
  'perf.saveWriteMs': number;
  'economy.saleValueCurve': unknown;
  'economy.wageBudget': unknown;
  'economy.squadCapacityRules': unknown;
}
export type TuningKey = keyof TuningValueMap;

export type TuningKeyDef = {
  readonly unit: TuningUnit;
  /** Human-readable type description. */
  readonly type: string;
  readonly category: TuningCategory;
  /** Who owns the value. */
  readonly owner: string;
  /** Source of the (provisional) value or of the definition. */
  readonly source: string;
  readonly status: TuningStatus;
  /** Spec version or TF build in which the key/value last changed. */
  readonly lastChangedIn: 'A-1.0' | TfBuild;
  readonly reqIds: readonly string[];
  readonly description: string;
  /** Returns null when the value is valid, otherwise a reason. Not called for unset values. */
  readonly validate: (value: unknown) => string | null;
};

// --- validators ---------------------------------------------------------------------------------
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const intInRange = (min: number, max: number) => (v: unknown) =>
  finite(v) && Number.isInteger(v) && v >= min && v <= max ? null : `must be an integer in [${min}, ${max}]`;
/** Economic values: Part B defines the shape. Part A only rejects obviously broken values. */
const economicShape = (v: unknown) => (v === null || typeof v === 'function' ? 'must be data (not null or a function)' : null);

function validateWinChanceBands(v: unknown): string | null {
  if (!v || typeof v !== 'object') return 'must be an object { thresholds, labels }';
  const { thresholds, labels } = v as Partial<WinChanceBands>;
  if (!Array.isArray(thresholds) || thresholds.length !== 4) return 'thresholds must be 4 numbers';
  if (!thresholds.every(t => finite(t) && t > 0 && t < 100)) return 'thresholds must be percentages in (0, 100)';
  for (let i = 1; i < 4; i++) if (!(thresholds[i] < thresholds[i - 1])) return 'thresholds must be strictly descending';
  if (!Array.isArray(labels) || labels.length !== 5 || !labels.every(l => typeof l === 'string' && l.trim() !== '')) return 'labels must be 5 non-empty strings';
  return null;
}

function validateStageRules(v: unknown): string | null {
  if (!Array.isArray(v) || v.length !== 6) return 'must be 6 rows (stages 1..6)';
  let lastLevel = 0;
  for (let i = 0; i < 6; i++) {
    const r = v[i] as Partial<StadiumStageRule> | undefined;
    if (!r || r.stage !== i + 1) return `row ${i} must be stage ${i + 1}`;
    const w = r.when as StadiumStageCondition | undefined;
    if (!w) return `stage ${i + 1} has no condition`;
    if (w.kind === 'stadiumNotOwned') { if (i !== 0) return 'only stage 1 may be "stadiumNotOwned"'; continue; }
    if (w.kind === 'unreachable') { lastLevel = Infinity; continue; }
    if (w.kind !== 'visualStadiumAtLeast' || ![1, 2, 3, 4].includes(w.level)) return `stage ${i + 1} has an unknown condition`;
    // A-UX-43: a stage never goes back, so conditions must be monotone (and nothing after "unreachable").
    if (!(w.level > lastLevel)) return `stage ${i + 1} condition must require a higher level than the stage before`;
    lastLevel = w.level;
  }
  return null;
}

function validateRewardMinutes(v: unknown): string | null {
  if (!Array.isArray(v) || v.length === 0) return 'must be a non-empty list';
  return v.every(e => e && typeof e.identifier === 'string' && finite(e.rewardMinutes) && e.rewardMinutes > 0) ? null : 'each pack needs identifier and positive rewardMinutes';
}

// --- the table structure -------------------------------------------------------------------------
export const TUNING_SCHEMA = Object.freeze({
  'ui.winChanceBands': {
    unit: 'percent', type: '4 descending lower bounds in % → 5 tiers, plus 5 labels', category: 'display',
    owner: 'Part B (calibration, also cup)', source: 'Design H pkt. 5 (≥75 / 60–74 / 40–59 / 25–39 / <25); labels DH spm. 5',
    status: 'provisional', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-10', 'A-DS-30', 'A-DS-31'],
    description: 'Win-chance tier bounds and names. The engine winChance() is unchanged.',
    validate: validateWinChanceBands,
  },
  'stadium.visualStageRules': {
    unit: 'ruleTable', type: '6 rows: stage → trigger condition', category: 'display',
    owner: 'Part B (P13 §8.5, rings)', source: 'MASTER §6.5 table 6.5.1; owner approved §15 nr. 2 (stand average, stage 6 unreachable)',
    status: 'provisional', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-11', 'A-UX-40', 'A-UX-41', 'A-UX-42', 'A-UX-43'],
    description: 'Six visual stadium stages mapped onto existing RC state only.',
    validate: validateStageRules,
  },
  'ui.undoWindowSeconds': {
    unit: 'seconds', type: 'integer', category: 'fixed',
    owner: 'Owner decision (fixed)', source: 'BL gruppe 2 pkt. 8',
    status: 'locked', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-12', 'A-UX-20'],
    description: 'Undo window after a sale or other undoable action.',
    validate: intInRange(1, 60),
  },
  'shop.rewardMinutes': {
    unit: 'minutes', type: 'list of { identifier, key, rewardMinutes } per cash pack', category: 'packData',
    owner: 'Part B (B4/B6 pack ladder)', source: 'lib/api-zod/src/shop.ts CASH_SHOP_PACKS (read live, no copy)',
    status: 'locked', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-19', 'A-NAV-12'],
    description: 'Minutes of income per cash pack. Read from the shared pack table; never duplicated.',
    validate: validateRewardMinutes,
  },
  'save.maxBytes': {
    unit: 'bytes', type: 'integer', category: 'budget',
    owner: 'Part A budget (WP02/WP03)', source: 'MASTER A-SAV-31 + §15 nr. 5 (400 KB hard T3 limit; 1 KB = 1000 bytes, see wp04-config-api.md)',
    status: 'locked', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-20', 'A-SAV-31', 'A-SAV-40'],
    description: 'Hard save size limit checked in T3 (and the export envelope maximum).',
    validate: intInRange(1, 10_000_000),
  },
  'perf.clubYearRolloverMs': {
    unit: 'ms', type: 'integer', category: 'budget',
    owner: 'Part A budget (WP03)', source: 'MASTER A-SAV-30 (P12b §5, Node proxy)',
    status: 'provisional', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-20', 'A-SAV-30'],
    description: 'T2 perf proxy: club-year rollover must take less than this.',
    validate: intInRange(1, 10_000),
  },
  'perf.saveWriteMs': {
    unit: 'ms', type: 'integer', category: 'budget',
    owner: 'Part A budget (WP03)', source: 'MASTER A-SAV-30 (P12b §5, Node proxy)',
    status: 'provisional', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-20', 'A-SAV-30'],
    description: 'T2 perf proxy: one save write must take less than this.',
    validate: intInRange(1, 10_000),
  },
  'economy.saleValueCurve': {
    unit: 'usd', type: 'defined by Part B (value curve)', category: 'economic',
    owner: 'Part B (ENG-ØKONOMI WP11 / WP10)', source: 'MASTER A-CFG-13, §13 (Værdikurve)',
    status: 'provisional', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-03', 'A-CFG-13'],
    description: 'Reserved. Part B value curve behind the saleValue provider. No value in Part A.',
    validate: economicShape,
  },
  'economy.wageBudget': {
    unit: 'usdPerMinute', type: 'defined by Part B (wage budget, soft cap)', category: 'economic',
    owner: 'Part B (ENG-ØKONOMI WP11)', source: 'MASTER A-CFG-14, §13 (E1, blødt lønloft)',
    status: 'provisional', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-03', 'A-CFG-14'],
    description: 'Reserved. Part B wage budget behind the wagePerMin provider. No value in Part A.',
    validate: economicShape,
  },
  'economy.squadCapacityRules': {
    unit: 'count', type: 'defined by Part B (squad cap, transition group)', category: 'economic',
    owner: 'Part B (WP07/WP10)', source: 'MASTER A-CFG-15, §13 (25-loft, overgangsgruppe)',
    status: 'provisional', lastChangedIn: 'A-1.0', reqIds: ['A-CFG-03', 'A-CFG-15'],
    description: 'Reserved. Part B capacity rules behind the capacity provider. No value in Part A.',
    validate: economicShape,
  },
} satisfies Record<TuningKey, TuningKeyDef>);

export const TUNING_KEYS = Object.freeze(Object.keys(TUNING_SCHEMA) as TuningKey[]);

export function isTuningKey(key: unknown): key is TuningKey {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(TUNING_SCHEMA, key);
}
