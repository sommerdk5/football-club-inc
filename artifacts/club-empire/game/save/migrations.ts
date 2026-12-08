// Migration chain (Master spec A §4.3, A-SAV-10/11/14/16).
//
// RC 1.2.0 (n 0) -> TF1 (n 1) -> TF2 -> ... Each step is a pure function from schema N to N + 1
// with its own check; a save can skip versions by running the steps in order. Part B (WP12)
// only appends steps and schema rows; the runner does not change.
//
// Step rules (checked by game/save-framework.check.ts for every registered step):
//  - pure and deterministic: no clock, no randomness, no I/O; the input is never mutated
//    (return new objects for every level you change);
//  - idempotent: applying a step to its own output changes nothing (same hash);
//  - never touches cash, Club Cash, `shopReceiptIds`, `testAdClaimedAt`, `rng`, `config`, `ls`
//    or any other RC field (A-SAV-01, A-SAV-14). Remove Ads is not in the save at all;
//  - only adds/updates its own sections and finally the schema marker.
import { CURRENT_SCHEMA, markerOf, readSchema, SCHEMA_KEY, schemaByN, type SchemaDef, type SchemaMarker } from './schema';
import { loadSection, SECTIONS, sectionRev } from './sections';

/** Is the stored value of a known section present but unusable (it would be replaced)? */
function sectionReplaced(save: Record<string, unknown>, name: string): { invalid: boolean; value: unknown } {
  const def = SECTIONS[name], value = save[name];
  if (value === undefined) return { invalid: false, value };
  const rev = sectionRev(value);
  if (rev !== null && rev > def.rev) return { invalid: false, value };
  return { invalid: !(rev === def.rev && def.valid(value)), value };
}

export type MigrationStep = {
  id: string;
  from: number;
  to: number;
  apply<T extends Record<string, unknown>>(save: T): T;
};

export class MigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MigrationError';
  }
}

/** Adds every section of `def` (create if missing) and then writes its marker. */
function toSchema<T extends Record<string, unknown>>(save: T, def: SchemaDef): T {
  let out = save;
  for (const [name, rev] of Object.entries(def.sections)) out = loadSection(out, name, rev).save;
  return { ...out, [SCHEMA_KEY]: markerOf(def) };
}

const TF1 = schemaByN(1)!;

export const MIGRATION_STEPS: readonly MigrationStep[] = Object.freeze([
  // RC 1.2.0 -> TF1: add the empty `clk` rev 1 frame (WP05 fills it) and the TF1 marker.
  Object.freeze({ id: 'rc120-to-tf1', from: 0, to: 1, apply: <T extends Record<string, unknown>>(save: T): T => toSchema(save, TF1) }),
]);

export type MigrationResult<T> = {
  save: T;
  from: SchemaMarker;
  to: SchemaMarker;
  /** Step ids, then `repair:<section>` for sections that had to be recreated. Empty = unchanged. */
  applied: string[];
  /** Invalid section values that were replaced; the caller quarantines them before storing. */
  quarantine: { name: string; value: unknown }[];
};

/** `steps` defaults to MIGRATION_STEPS; a different list is only for checks (mutation tests). */
export function migrateSave<T extends Record<string, unknown>>(save: T, target: SchemaDef = CURRENT_SCHEMA, steps: readonly MigrationStep[] = MIGRATION_STEPS): MigrationResult<T> {
  if (!save || typeof save !== 'object' || Array.isArray(save)) throw new MigrationError('Save data is not a club save.');
  const from = readSchema(save);
  const applied: string[] = [];
  const quarantine: { name: string; value: unknown }[] = [];
  let out = save;
  // Invalid values of sections the target schema holds are replaced below (by a step or by the
  // repair pass); report them first so nothing is discarded without a copy (R4).
  for (const name of Object.keys(target.sections)) {
    const r = sectionReplaced(save, name);
    if (r.invalid) quarantine.push({ name, value: r.value });
  }
  // Never migrate down: a newer save keeps its marker (an older reader only plays it).
  for (let n = from.n; n < target.n; n++) {
    const step = steps.find(s => s.from === n);
    if (!step || step.to !== n + 1) throw new MigrationError(`No migration step from schema ${n}.`);
    out = step.apply(out);
    applied.push(step.id);
  }
  // Sections this build knows that are missing or invalid are recreated (A-SAV-02), e.g. after
  // something dropped them. Newer revs are kept untouched.
  for (const [name, rev] of Object.entries(target.sections)) {
    const r = loadSection(out, name, rev);
    if (r.load.state === 'created') {
      applied.push(`repair:${name}`);
    }
    out = r.save;
  }
  return { save: out, from, to: readSchema(out), applied, quarantine };
}
