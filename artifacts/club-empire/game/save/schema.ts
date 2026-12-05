// Save schema table (Master spec A §4.2, A-SAV-03).
//
// `Game.version` stays 2 forever: RC 1.2.0's parseSave rejects any other value. The named schema
// version lives in the top-level key `sch` instead; RC 1.2.0 keeps unknown top-level keys when it
// loads and re-saves, so the marker (and every section) survives a round trip through 1.2.0.
// A save without a valid marker is an RC 1.2.0 save (n = 0).

export const SCHEMA_KEY = 'sch';

/** Stored in the save under SCHEMA_KEY. */
export type SchemaMarker = {
  /** Named schema version id (A-SAV-03), e.g. 'TF1'. */
  id: string;
  /** Ordinal: RC 1.2.0 = 0, TF1 = 1, TF2 = 2, ... */
  n: number;
  /** Lowest schema ordinal that can safely play this save (RC 1.2.0 = 0). */
  min: number;
};

export type SchemaDef = SchemaMarker & {
  /** Sections (top-level keys with their own `rev`) and the revision this schema writes. */
  sections: Readonly<Record<string, number>>;
};

export const SCHEMAS: readonly SchemaDef[] = Object.freeze([
  Object.freeze({ id: 'RC1.2.0', n: 0, min: 0, sections: Object.freeze({}) }),
  // TF1: only the club calendar / counter section (A-SAV-06, §15 nr. 7). 1.2.0 can still play it.
  Object.freeze({ id: 'TF1', n: 1, min: 0, sections: Object.freeze({ clk: 1 }) }),
]);

export const RC_SCHEMA: SchemaDef = SCHEMAS[0];
/** The newest schema this build knows and writes when the framework is on. */
export const CURRENT_SCHEMA: SchemaDef = SCHEMAS[SCHEMAS.length - 1];

const natural = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

export function schemaByN(n: number): SchemaDef | undefined {
  return SCHEMAS.find(s => s.n === n);
}

export function markerOf(def: SchemaDef): SchemaMarker {
  return { id: def.id, n: def.n, min: def.min };
}

/** The save's schema marker. Missing or malformed => RC 1.2.0. Never throws. */
export function readSchema(save: unknown): SchemaMarker {
  if (!save || typeof save !== 'object' || Array.isArray(save)) return markerOf(RC_SCHEMA);
  const m = (save as Record<string, unknown>)[SCHEMA_KEY];
  if (!m || typeof m !== 'object' || Array.isArray(m)) return markerOf(RC_SCHEMA);
  const { id, n, min } = m as Record<string, unknown>;
  if (typeof id !== 'string' || id.length === 0 || id.length > 32 || !natural(n) || !natural(min) || min > n) return markerOf(RC_SCHEMA);
  return { id, n, min };
}

/** True when this build must not play the save (A-SAV-05): it needs a newer reader. */
export function isTooNewForBuild(marker: SchemaMarker, build: SchemaDef = CURRENT_SCHEMA): boolean {
  return marker.min > build.n;
}
