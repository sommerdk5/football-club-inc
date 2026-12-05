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
//     Semantics: each accepted server answer REPLACES the previous one (it is not merged), and
//     clearKillSwitch() drops it. A flag can therefore go back from OFF to its build value during
//     a session, but it can never be more ON than its build value.
//  4. Dependencies: a flag counts as OFF while any flag in its requiresFlags is OFF (after build
//     resolution and kill-switch).
//
// Reading a flag: isFeatureEnabled('nav.shopFromBalance'). Unknown names return false.

import { FLAG_REGISTRY, isFlagName, type FlagDef, type FlagName } from './flagRegistry';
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
  // requiresFlags: drop children whose parents are not ON, until nothing changes.
  for (let changed = true; changed;) {
    changed = false;
    for (const name of [...enabled]) {
      const missing = registry[name].requiresFlags.filter(p => !enabled.has(p as FlagName));
      if (missing.length) { enabled.delete(name); refused.set(name, `required flag(s) OFF: ${missing.join(', ')}`); changed = true; }
    }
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

// --- store ---------------------------------------------------------------------------------------

export type FeatureFlagStore = {
  isEnabled(name: FlagName): boolean;
  applyKillSwitch(payload: unknown): KillSwitchResult;
  clearKillSwitch(): void;
  subscribe(listener: () => void): () => void;
  snapshot(): FlagSnapshot[];
};

export type FlagSnapshot = { readonly name: FlagName; readonly compiled: boolean; readonly killed: boolean; readonly enabled: boolean; readonly refusal?: string };

/**
 * One flag state: compiled set + the latest kill-switch answer. The app uses the module singleton
 * below; tests create their own stores with other compiled sets.
 */
export function createFeatureFlagStore(
  compiled: CompiledFlags,
  registry: Readonly<Record<string, FlagDef>> = FLAG_REGISTRY,
  onListenerError: (error: unknown) => void = () => {},
): FeatureFlagStore {
  let killed: ReadonlySet<string> = new Set();
  const listeners = new Set<() => void>();
  const notify = () => {
    // Each listener is isolated: one that throws must not stop the others (or the caller).
    for (const l of [...listeners]) {
      try { l(); } catch (e) { try { onListenerError(e); } catch { /* ignore */ } }
    }
  };
  const isEnabled = (name: FlagName, seen: ReadonlySet<string> = new Set()): boolean => {
    if (!Object.prototype.hasOwnProperty.call(registry, name) || seen.has(name)) return false;
    if (!compiled.enabled.has(name) || killed.has(name)) return false;
    const next = new Set(seen).add(name);
    return registry[name].requiresFlags.every(p => isEnabled(p as FlagName, next));
  };
  return {
    isEnabled: name => isEnabled(name),
    applyKillSwitch(payload) {
      const r = parseKillSwitch(payload, registry);
      if (!r.accepted) return r;
      const next = new Set<string>(r.disabled); // replace, never merge (see header)
      const changed = next.size !== killed.size || [...next].some(n => !killed.has(n));
      killed = next;
      if (changed) notify();
      return r;
    },
    clearKillSwitch() {
      if (killed.size === 0) return;
      killed = new Set();
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    snapshot: () => (Object.keys(registry) as FlagName[]).map(name => ({
      name,
      compiled: compiled.enabled.has(name),
      killed: killed.has(name),
      enabled: isEnabled(name),
      ...(compiled.refused.has(name) ? { refusal: compiled.refused.get(name) } : {}),
    })),
  };
}

// --- module singleton --------------------------------------------------------------------------------

/** Direct process.env member reads so babel-preset-expo inlines them at bundle time. */
function readBuildEnv(): FlagBuildEnv {
  return {
    EXPO_PUBLIC_FCI_FLAGS: process.env.EXPO_PUBLIC_FCI_FLAGS,
    EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD: process.env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD,
  };
}

const COMPILED: CompiledFlags = resolveCompiledFlags(readBuildEnv());
const STORE = createFeatureFlagStore(COMPILED, FLAG_REGISTRY, e => { console.warn('[feature flags] listener failed', e); });

/** The single read path for app code. Unknown names → false (fail closed). */
export function isFeatureEnabled(name: FlagName): boolean {
  return isFlagName(name) && STORE.isEnabled(name);
}
/** Applies a server kill-switch answer (in memory only; replaces the previous answer). */
export const applyKillSwitch = (payload: unknown): KillSwitchResult => STORE.applyKillSwitch(payload);
/** Drops the kill-switch answer: every flag returns to its build value. */
export const clearKillSwitch = (): void => STORE.clearKillSwitch();
/** Called whenever the effective flag set changes (kill-switch). Returns an unsubscribe function. */
export const subscribeFeatureFlags = (listener: () => void): (() => void) => STORE.subscribe(listener);
/** Diagnostics (e.g. an internal settings screen). */
export const featureFlagSnapshot = (): FlagSnapshot[] => STORE.snapshot();
/** Requested names this build refused (unknown, internal-only, missing TUNING). */
export const compiledFlagRefusals: ReadonlyMap<string, string> = COMPILED.refused;
