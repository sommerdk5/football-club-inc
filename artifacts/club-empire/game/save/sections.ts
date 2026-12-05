// Versioned top-level save sections (Master spec A §4.2, A-SAV-01/02).
//
// Rules:
//  - new data only goes into new top-level sections with their own `rev` (stored inside the
//    section). `ls`, careers, `config` etc. are never reshaped and LS_REV is never raised;
//  - loadSection is the single entry point: a missing or invalid section is recreated
//    (idempotently); a section with a higher `rev` than this build knows is kept untouched and
//    is not read;
//  - everything here is pure: inputs are never mutated;
//  - RULE (coordinator 5.12.2026): any change to the shape of a section - a new, removed or
//    retyped field, or a stricter `valid` - requires a rev bump and an upgrade step. A value a
//    build has ever written for (name, rev) must stay valid forever (checked against
//    SECTION_SHAPE_SAMPLES in game/save-framework.check.ts). Invalid values that are replaced
//    are handed back as `replaced` so the loader can quarantine them first.
import { CLK_SECTION } from './clk';

export type SectionValue = { rev: number } & Record<string, unknown>;

export type SectionDef = {
  name: string;
  /** Newest revision this build reads and writes. */
  rev: number;
  /** Fresh value for a save that does not have the section yet (must be deterministic). */
  create(save: Record<string, unknown>): SectionValue;
  /** Shape check for a value that claims `rev`. Unknown extra fields must be accepted. */
  valid(value: unknown): boolean;
};

export const SECTIONS: Readonly<Record<string, SectionDef>> = Object.freeze({
  [CLK_SECTION.name]: CLK_SECTION,
});

export type SectionLoad =
  | { state: 'ok'; value: SectionValue }
  /** `replaced` holds the discarded invalid value (absent when the section was missing). It
   *  must be kept in quarantine by the caller before the new value is stored (R4). */
  | { state: 'created'; value: SectionValue; replaced?: unknown }
  | { state: 'newer'; value: null };

const plainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

/** Stored revision of a section value, or null when it has none. */
export function sectionRev(value: unknown): number | null {
  if (!plainObject(value)) return null;
  const rev = value.rev;
  return typeof rev === 'number' && Number.isSafeInteger(rev) && rev >= 1 ? rev : null;
}

export function loadSection<T extends Record<string, unknown>>(save: T, name: string, rev: number): { save: T; load: SectionLoad } {
  const def = SECTIONS[name];
  if (!def) throw new Error(`Unknown save section "${name}".`);
  if (def.rev !== rev) throw new Error(`Save section "${name}" rev ${rev} is not the rev this build knows (${def.rev}).`);
  const current = save[name];
  const stored = sectionRev(current);
  if (stored !== null && stored > def.rev) return { save, load: { state: 'newer', value: null } };
  if (stored === def.rev && def.valid(current)) return { save, load: { state: 'ok', value: current as SectionValue } };
  // Missing, malformed or an older rev without an upgrade path: recreate. (Older revs get an
  // explicit upgrade step in the migration chain once a section has a rev 2.)
  const value = def.create(save);
  if (!def.valid(value)) throw new Error(`Save section "${name}" create() produced an invalid value.`);
  const load: SectionLoad = current === undefined ? { state: 'created', value } : { state: 'created', value, replaced: current };
  return { save: { ...save, [name]: value }, load };
}
