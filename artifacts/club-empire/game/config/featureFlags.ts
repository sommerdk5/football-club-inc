// Feature flags and kill-switch (MASTER-del-A §2.3, A-TEK-20..25; WP04).
//
// How a flag gets its value:
//  1. Compiled default: OFF for every flag (flagRegistry.ts).
//  2. Build-time: EXPO_PUBLIC_FCI_FLAGS="name1,name2" turns listed flags ON for that build. The
//     value is inlined by babel-preset-expo at bundle time. Unknown names are ignored here (fail
//     closed) and make an EAS build fail in app.config.js (flagBuildPolicy.js).
//     internalOnly flags additionally need the D7 test-save guard to have passed
//     (EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed', set only by testSaveBuildPolicy.js).
//     A flag whose requiresTuning keys have no value stays OFF (A-CFG-03).
//  3. Runtime kill-switch: applyKillSwitch(payload) can only turn flags OFF, and only flags with
//     serverMayDisable. It lives in memory only: after a restart, or without a server answer, the
//     compiled value applies (A-TEK-21). It never reads or writes save data (A-TEK-24).
//
// Reading a flag: isFeatureEnabled('nav.shopFromBalance'). Unknown names return false.

import { FLAG_NAMES, FLAG_REGISTRY, isFlagName, type FlagDef, type FlagName } from './flagRegistry';
import { ACTIVE_TUNING, type TuningValues } from './tuning';

export const FLAGS_ENV_VAR = 'EXPO_PUBLIC_FCI_FLAGS';
/** Set by testSaveBuildPolicy.js only for builds that passed the D7 test-save guard. */
export const INTERNAL_BUILD_GUARD_VAR = 'EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD';

export type FlagBuildEnv = { readonly EXPO_PUBLIC_FCI_FLAGS?: string; readonly EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD?: string };

export type CompiledFlags = {
  /** Flags ON in this build before any kill-switch. */
  readonly enabled: ReadonlySet<FlagName>;
  /** Why a requested flag was not enabled. */
  readonly refused: ReadonlyMap<string, string>;
};

/** Splits the build variable into names (comma and/or whitespace separated). */
export function parseFlagList(raw: string | undefined | null): string[] {
  if (raw === undefined || raw === null) return [];
  return String(raw).split(/[\s,]+/).map(s => s.trim()).filter(Boolean);
}

/** Pure: resolves the compiled flag set for one build environment. */
export function resolveCompiledFlags(
  env: FlagBuildEnv,
  registry: Readonly<Record<string, FlagDef>> = FLAG_REGISTRY,
  tuning: TuningValues = ACTIVE_TUNING,
): CompiledFlags {
  const enabled = new Set<FlagName>();
  const refused = new Map<string, string>();
  const internalBuild = env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed';
  for (const name of parseFlagList(env.EXPO_PUBLIC_FCI_FLAGS)) {
    if (!Object.prototype.hasOwnProperty.call(registry, name)) { refused.set(name, 'unknown flag'); continue; }
    const d = registry[name];
    if (d.internalOnly && !internalBuild) { refused.set(name, 'internal builds only (D7 guard not passed)'); continue; }
    const missing = d.requiresTuning.filter(k => (tuning as Record<string, unknown>)[k] === undefined);
    if (missing.length) { refused.set(name, `TUNING not set: ${missing.join(', ')}`); continue; }
    enabled.add(name as FlagName);
  }
  return { enabled, refused };
}

export type KillSwitchPayload = { readonly version: 1; readonly disable: readonly string[] };
export type KillSwitchResult = { readonly accepted: boolean; readonly disabled: readonly FlagName[]; readonly ignored: readonly string[] };

/**
 * Pure: which flags a server payload turns OFF. Only `{ version: 1, disable: string[] }` is
 * understood; anything else is ignored as a whole (compiled values apply). There is no way to
 * turn a flag ON. Unknown names and flags without serverMayDisable are ignored.
 */
export function parseKillSwitch(payload: unknown, registry: Readonly<Record<string, FlagDef>> = FLAG_REGISTRY): KillSwitchResult {
  if (!payload || typeof payload !== 'object') return { accepted: false, disabled: [], ignored: [] };
  const p = payload as Partial<KillSwitchPayload>;
  if (p.version !== 1 || !Array.isArray(p.disable) || !p.disable.every(x => typeof x === 'string')) return { accepted: false, disabled: [], ignored: [] };
  const disabled: FlagName[] = [];
  const ignored: string[] = [];
  for (const name of p.disable) {
    if (Object.prototype.hasOwnProperty.call(registry, name) && registry[name].serverMayDisable) {
      if (!disabled.includes(name as FlagName)) disabled.push(name as FlagName);
    } else ignored.push(name);
  }
  return { accepted: true, disabled, ignored };
}

// --- module state ----------------------------------------------------------------------------------

/** Direct process.env member reads so babel-preset-expo inlines them at bundle time. */
function readBuildEnv(): FlagBuildEnv {
  return {
    EXPO_PUBLIC_FCI_FLAGS: process.env.EXPO_PUBLIC_FCI_FLAGS,
    EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD: process.env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD,
  };
}

const COMPILED: CompiledFlags = resolveCompiledFlags(readBuildEnv());
let killed: ReadonlySet<FlagName> = new Set();
const listeners = new Set<() => void>();

/** The single read path for app code. Unknown names → false (fail closed). */
export function isFeatureEnabled(name: FlagName): boolean {
  if (!isFlagName(name)) return false;
  return COMPILED.enabled.has(name) && !killed.has(name);
}

/** Applies a server kill-switch answer (in memory only). Returns what it did. */
export function applyKillSwitch(payload: unknown): KillSwitchResult {
  const r = parseKillSwitch(payload);
  if (!r.accepted) return r;
  const next = new Set(r.disabled);
  const changed = next.size !== killed.size || [...next].some(n => !killed.has(n));
  killed = next;
  if (changed) for (const l of [...listeners]) l();
  return r;
}

/** Back to compiled values (e.g. server says nothing is disabled). */
export function clearKillSwitch(): void {
  if (killed.size === 0) return;
  killed = new Set();
  for (const l of [...listeners]) l();
}

/** Called whenever the effective flag set changes (kill-switch). Returns an unsubscribe function. */
export function subscribeFeatureFlags(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export type FlagSnapshot = { readonly name: FlagName; readonly compiled: boolean; readonly killed: boolean; readonly enabled: boolean; readonly refusal?: string };

/** Diagnostics (e.g. an internal settings screen). */
export function featureFlagSnapshot(): FlagSnapshot[] {
  return FLAG_NAMES.map(name => ({
    name,
    compiled: COMPILED.enabled.has(name),
    killed: killed.has(name),
    enabled: isFeatureEnabled(name),
    ...(COMPILED.refused.has(name) ? { refusal: COMPILED.refused.get(name) } : {}),
  }));
}

/** Requested names this build refused (unknown, internal-only, missing TUNING). */
export const compiledFlagRefusals: ReadonlyMap<string, string> = COMPILED.refused;
