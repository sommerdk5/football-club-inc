// TUNING accessors and validation (MASTER-del-A §3; WP04). Read-only, side-effect free, never
// touches the save or g.config (A-CFG-02).

import { CASH_SHOP_PACKS } from '@workspace/api-zod';
import { TUNING_SCHEMA, TUNING_UNITS, isTuningKey, type RewardMinutesEntry, type TuningKey, type TuningKeyDef, type TuningValueMap } from './tuningSchema';
import { TUNING_VALUES } from './tuningValues';

export type TuningValues = Partial<{ readonly [K in TuningKey]: TuningValueMap[K] }>;

function deepFreeze<T>(v: T): T {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const x of Object.values(v as object)) deepFreeze(x);
  }
  return v;
}

/** Pack data is read live from the shared table (A-CFG-19); this is a view, not a copy of values. */
const rewardMinutes: readonly RewardMinutesEntry[] = deepFreeze(
  CASH_SHOP_PACKS.map(p => ({ identifier: p.identifier, key: p.key, rewardMinutes: p.rewardMinutes })),
);

/** The active table: stored values + live pack data. Frozen. */
const ACTIVE: TuningValues = deepFreeze({ ...TUNING_VALUES, 'shop.rewardMinutes': rewardMinutes });
deepFreeze(TUNING_SCHEMA);

function assertKey(key: unknown): asserts key is TuningKey {
  if (!isTuningKey(key)) throw new Error(`Unknown TUNING key: ${String(key)}`);
}

/** Definition (unit, owner, status, …) of a key. Throws for unknown keys (fail closed). */
export function tuningDef(key: TuningKey): TuningKeyDef {
  assertKey(key);
  return TUNING_SCHEMA[key];
}

/** True when the key has a value in this build. Economic keys are unset throughout Part A. */
export function isTuningSet(key: TuningKey, values: TuningValues = ACTIVE): boolean {
  assertKey(key);
  return values[key] !== undefined;
}

/** The value, or undefined when unset. Throws for unknown keys. */
export function getTuning<K extends TuningKey>(key: K, values: TuningValues = ACTIVE): TuningValueMap[K] | undefined {
  assertKey(key);
  return values[key] as TuningValueMap[K] | undefined;
}

/** The value; throws when unset. Use only behind a flag whose requiresTuning lists the key. */
export function requireTuning<K extends TuningKey>(key: K, values: TuningValues = ACTIVE): TuningValueMap[K] {
  const v = getTuning(key, values);
  if (v === undefined) throw new Error(`TUNING key ${key} has no value in this build (${TUNING_SCHEMA[key].category}; owner ${TUNING_SCHEMA[key].owner})`);
  return v;
}

export type TuningIssue = { key: string; problem: string };

/** Validates the definitions themselves (A-CFG-05): every key has name, unit, type, owner, source, status, build. */
export function validateTuningSchema(schema: Record<string, Partial<TuningKeyDef>> = TUNING_SCHEMA): TuningIssue[] {
  const issues: TuningIssue[] = [];
  for (const [key, d] of Object.entries(schema)) {
    if (!/^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)+$/.test(key)) issues.push({ key, problem: 'name must be dotted camelCase (area.name)' });
    if (!d.unit) issues.push({ key, problem: 'missing unit' });
    else if (!(TUNING_UNITS as readonly string[]).includes(d.unit)) issues.push({ key, problem: `unknown unit ${d.unit}` });
    for (const f of ['type', 'category', 'owner', 'source', 'status', 'lastChangedIn', 'description'] as const) {
      if (typeof d[f] !== 'string' || (d[f] as string).trim() === '') issues.push({ key, problem: `missing ${f}` });
    }
    if (d.status && d.status !== 'provisional' && d.status !== 'locked') issues.push({ key, problem: `bad status ${d.status}` });
    if (!Array.isArray(d.reqIds) || d.reqIds.length === 0) issues.push({ key, problem: 'missing reqIds' });
    if (typeof d.validate !== 'function') issues.push({ key, problem: 'missing validate' });
  }
  return issues;
}

/** Validates a value table: rejects unknown keys and values that fail their unit/range check. */
export function validateTuningValues(values: Record<string, unknown>): TuningIssue[] {
  const issues: TuningIssue[] = [];
  for (const [key, v] of Object.entries(values)) {
    if (!isTuningKey(key)) { issues.push({ key, problem: 'unknown TUNING key' }); continue; }
    if (v === undefined) continue;
    const problem = TUNING_SCHEMA[key].validate(v);
    if (problem) issues.push({ key, problem });
  }
  return issues;
}

/** Keys that Part B must fill before features using them can be switched on. */
export function unsetTuningKeys(values: TuningValues = ACTIVE): TuningKey[] {
  return (Object.keys(TUNING_SCHEMA) as TuningKey[]).filter(k => values[k] === undefined);
}

/** The active table (frozen). Exposed for checks; app code should use getTuning/requireTuning. */
export const ACTIVE_TUNING: TuningValues = ACTIVE;
