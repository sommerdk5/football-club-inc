// "Load test save" (TestFlight build A only, owner decision D7).
// See CLAUDE_REVIEW/testflight/09-load-test-save.md.
//
// This module is only reachable through game/testSaveGate.ts and components/testSaveEntry.ts,
// whose `require` of it sits behind the build-time flag EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true'. In a
// build without the flag Metro removes that branch before collecting dependencies, so nothing
// here (strings included) is in the bundle. No React / React Native imports: checked under Node
// by game/testSave.check.ts.
//
// Safety model:
//  - A test save never lives under the production save keys (`club-empire/save/...`). While a
//    test save is active the game reads and writes through `testSlotStorage`, which maps every
//    `club-empire/save/...` key into TEST_PREFIX and refuses any other key. The production save
//    is therefore not written at all while a test save is active.
//  - Before a test save is activated, the current production save is copied to
//    PRODUCTION_BACKUP_KEY (inside the test namespace) and read back byte for byte.
//  - "Restore previous save" switches back to the production keys and verifies that the
//    production save is still byte-identical to the backup. It never writes the production key.
//  - Purchases are never imported: receipt ids, ad-reward timestamps and any purchase-like
//    top-level field are removed. Remove Ads lives outside the save (store-verified) anyway.
//  - Refused unless the build talks to a non-production API host and, on iOS, StoreKit reports a
//    sandbox (TestFlight) install. `unknown` is only accepted in a __DEV__ (Xcode/Metro) build.
import { parseSave } from '../game/engine';
import { SAVE_KEY, type SaveStorage } from '../game/savePersistence';

/** Every key this feature writes starts with this prefix. Never under `club-empire/save/`. */
export const TEST_PREFIX = 'club-empire/test-slot/v1/';
export const META_KEY = `${TEST_PREFIX}meta`;
export const PENDING_SAVE_KEY = `${TEST_PREFIX}pending-save`;
export const PRODUCTION_BACKUP_KEY = `${TEST_PREFIX}backup/production-save`;
/** Production save keys this feature maps into the test namespace (SAVE_KEY and its siblings). */
export const PRODUCTION_SAVE_NAMESPACE = 'club-empire/save/';
/** API host of the public App Store build. A build pointing here is production. */
export const PRODUCTION_API_HOSTS: readonly string[] = ['club-empire.replit.app'];
/** Upper bound for a pasted save (the 100-team fixture is ~0.3 MB). */
export const MAX_TEST_SAVE_BYTES = 4 * 1024 * 1024;

export type StoreEnvironment = 'sandbox' | 'production' | 'unknown';
export type TestEnvironment = { ok: true; host: string } | { ok: false; reason: string };

export type TestSlotMeta = {
  /** The game reads/writes the test slot. */
  active: boolean;
  /** Applied by resolveSaveStorage on the next (re)load, while the game is quiescent. */
  pending?: 'activate' | 'restore';
  label?: string;
  activatedAt?: number;
  /** Whether a production save existed when the backup was taken. */
  productionSave?: 'present' | 'absent';
  /** Result of the last "Restore previous save". */
  lastRestore?: 'identical' | 'no-production-save' | 'mismatch';
};

const isEmpty = (raw: string | null): raw is null | '' => raw === null || raw === '';
/** Same normalization as testSaveBuildPolicy.js (the build-time guard): scheme, credentials, path, port, trailing dots, case, leading www. */
export const normalizeHost = (domain: string | undefined) => {
  let s = (domain ?? '').trim().replace(/^["'`]+|["'`]+$/g, '').trim().toLowerCase();
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^\/\//, '').split(/[/?#\\]/, 1)[0].replace(/^[^@]*@/, '').replace(/:\d*$/, '').replace(/\.+$/, '');
  while (s.startsWith('www.')) s = s.slice(4);
  return s;
};
const isProductionHost = (host: string) => PRODUCTION_API_HOSTS.some(p => host === p || host.endsWith(`.${p}`));

/**
 * Runtime environment gate (the build-time flag is checked separately in the gates).
 * Refused: no API host, a production API host, an App Store production install, or (iOS
 * release builds) a StoreKit environment that is not `sandbox`.
 */
export function testEnvironment(domain: string | undefined, store: StoreEnvironment, platform: string, dev = false): TestEnvironment {
  const host = normalizeHost(domain);
  if (!host) return { ok: false, reason: 'This build has no API host configured, so it cannot be told apart from production.' };
  if (isProductionHost(host)) return { ok: false, reason: `This build talks to the production API (${host}). Test saves are disabled.` };
  if (platform === 'ios' && store === 'production') return { ok: false, reason: 'This is an App Store (production) install. Test saves are disabled.' };
  if (platform === 'ios' && store !== 'sandbox' && !dev) return { ok: false, reason: 'StoreKit did not report a sandbox (TestFlight) install. Test saves are disabled.' };
  return { ok: true, host };
}

/** Maps a production save key into the test namespace; throws for any other key. */
export function testSlotKey(key: string): string {
  if (!key.startsWith(PRODUCTION_SAVE_NAMESPACE)) throw new Error(`Test slot refuses key outside the save namespace: ${key}`);
  return `${TEST_PREFIX}slot/${key.slice(PRODUCTION_SAVE_NAMESPACE.length)}`;
}

/** Storage seen by the game while a test save is active. It can never reach a production key. */
export function testSlotStorage(base: SaveStorage): SaveStorage & { readonly testSlot: true } {
  return {
    testSlot: true,
    getItem: (key) => base.getItem(testSlotKey(key)),
    setItem: (key, value) => base.setItem(testSlotKey(key), value),
  };
}

/** Only keys of this feature may be written directly (meta, pending save, backup). */
async function writeOwn(base: SaveStorage, key: string, value: string) {
  if (!key.startsWith(TEST_PREFIX)) throw new Error(`Refusing to write ${key}`);
  await base.setItem(key, value);
}

/** Top-level fields that look like purchases/entitlements/identities are never imported. */
const PURCHASE_FIELD = /receipt|purchase|entitle|transaction|wallet|revenue.?cat|ad.?free|remove.?ads|subscription|session|token/i;

/**
 * Validates a test save with the real loader (parseSave: migrations + validation) and returns
 * the save to import: purchases stripped, clock re-stamped to `now` (no offline payout), and
 * validated again. Throws with a readable message for anything the game would not load.
 */
export function sanitizeTestSave(raw: string, now: number): { raw: string; stripped: string[] } {
  if (typeof raw !== 'string' || !raw.trim()) throw new Error('Paste a save (JSON) first.');
  if (raw.length > MAX_TEST_SAVE_BYTES) throw new Error('This save is too large for a test save.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('This is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('This is not a Football Club Inc save.');
  const o = { ...(parsed as Record<string, unknown>) };
  const stripped: string[] = [];
  for (const key of Object.keys(o)) {
    if (key === 'shopReceiptIds' || key === 'testAdClaimedAt') continue;
    if (PURCHASE_FIELD.test(key)) { delete o[key]; stripped.push(key); }
  }
  if (Array.isArray(o.shopReceiptIds) && o.shopReceiptIds.length) stripped.push('shopReceiptIds');
  if (typeof o.testAdClaimedAt === 'number' && o.testAdClaimedAt !== 0) stripped.push('testAdClaimedAt');
  o.shopReceiptIds = [];
  o.testAdClaimedAt = 0;
  const game = parseSave(JSON.stringify(o));
  game.shopReceiptIds = [];
  game.testAdClaimedAt = 0;
  game.lastSeen = Math.floor(now);
  game.clockDebtSeconds = 0;
  const out = JSON.stringify(game);
  parseSave(out);
  return { raw: out, stripped };
}

export async function readMeta(base: SaveStorage): Promise<TestSlotMeta> {
  const raw = await base.getItem(META_KEY);
  if (isEmpty(raw)) return { active: false };
  try {
    const m = JSON.parse(raw) as TestSlotMeta;
    return m && typeof m === 'object' ? { ...m, active: m.active === true } : { active: false };
  } catch {
    return { active: false };
  }
}

/**
 * Step 1 of loading (from the panel): validate + sanitize and stage the save in the test
 * namespace. Nothing changes for the running game until it reloads (resolveSaveStorage).
 */
export async function stageTestSave(base: SaveStorage, raw: string, label: string, now: number, env: TestEnvironment) {
  if (!env.ok) throw new Error(env.reason);
  const { raw: clean, stripped } = sanitizeTestSave(raw, now);
  await writeOwn(base, PENDING_SAVE_KEY, clean);
  if ((await base.getItem(PENDING_SAVE_KEY)) !== clean) throw new Error('The test save could not be stored.');
  const meta = await readMeta(base);
  await writeOwn(base, META_KEY, JSON.stringify({ ...meta, pending: 'activate', label } satisfies TestSlotMeta));
  return { stripped, bytes: clean.length };
}

/** Step 1 of "Restore previous save" (from the panel). */
export async function stageRestore(base: SaveStorage) {
  const meta = await readMeta(base);
  if (!meta.active && meta.pending !== 'activate') return false;
  await writeOwn(base, META_KEY, JSON.stringify({ ...meta, pending: 'restore' } satisfies TestSlotMeta));
  return true;
}

/**
 * Step 2, run by GameContext's load effect after all pending writes finished and before the
 * save is read (the game is quiescent). Applies a staged activation/restore and returns the
 * storage the game must use. In a refused environment the production storage is returned and
 * nothing is changed.
 */
export async function resolveSaveStorage(base: SaveStorage, env: TestEnvironment, now: number): Promise<SaveStorage> {
  if (!env.ok) return base;
  const meta = await readMeta(base);
  if (meta.pending === 'activate') {
    const pending = await base.getItem(PENDING_SAVE_KEY);
    if (isEmpty(pending)) {
      await writeOwn(base, META_KEY, JSON.stringify({ ...meta, pending: undefined } satisfies TestSlotMeta));
      return meta.active ? testSlotStorage(base) : base;
    }
    // ALWAYS back up the production save first (it is not written while the slot is active, so
    // while active the backup already equals it). Verified byte for byte before switching.
    const production = await base.getItem(SAVE_KEY);
    let productionSave: TestSlotMeta['productionSave'] = meta.active ? meta.productionSave : undefined;
    if (!meta.active) {
      productionSave = isEmpty(production) ? 'absent' : 'present';
      await writeOwn(base, PRODUCTION_BACKUP_KEY, production ?? '');
      if ((await base.getItem(PRODUCTION_BACKUP_KEY)) !== (production ?? '')) throw new Error('The current save could not be backed up. Nothing was changed.');
    }
    const slot = testSlotStorage(base);
    await slot.setItem(SAVE_KEY, pending);
    // loadSave falls back to the slot backup; keep it equal to the imported save.
    await slot.setItem(`${SAVE_KEY}:backup`, pending);
    await writeOwn(base, PENDING_SAVE_KEY, '');
    await writeOwn(base, META_KEY, JSON.stringify({ active: true, label: meta.label, activatedAt: Math.floor(now), productionSave } satisfies TestSlotMeta));
    return slot;
  }
  if (meta.pending === 'restore') {
    const production = await base.getItem(SAVE_KEY);
    const backup = await base.getItem(PRODUCTION_BACKUP_KEY);
    const lastRestore: TestSlotMeta['lastRestore'] = meta.productionSave === 'absent' && isEmpty(production)
      ? 'no-production-save'
      : production === backup ? 'identical' : 'mismatch';
    // The backup is kept (never deleted) so a mismatch can still be recovered by hand.
    await writeOwn(base, META_KEY, JSON.stringify({ active: false, lastRestore, productionSave: meta.productionSave } satisfies TestSlotMeta));
    return base;
  }
  return meta.active ? testSlotStorage(base) : base;
}
