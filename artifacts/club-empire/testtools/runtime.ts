// App-side wiring of testtools/testSave.ts (React Native environment + StoreKit check).
// Only reachable through game/testSaveGate.ts / components/testSaveEntry.ts behind the
// build-time flag EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true.
import { Platform } from 'react-native';
import { getAppleStoreEnvironment } from '@workspace/apple-store-environment';
import type { SaveStorage } from '../game/savePersistence';
import { resolveSaveStorage, testEnvironment, type TestEnvironment } from './testSave';

let envPromise: Promise<TestEnvironment> | null = null;
/** Runtime check: non-production API host and (iOS) a StoreKit sandbox install. */
export function currentTestEnvironment(): Promise<TestEnvironment> {
  envPromise ??= (Platform.OS === 'ios' ? getAppleStoreEnvironment() : Promise.resolve('unknown' as const))
    .catch(() => 'unknown' as const)
    .then((store) => testEnvironment(process.env.EXPO_PUBLIC_DOMAIN, store, Platform.OS, __DEV__));
  return envPromise;
}

export async function resolveGameStorage(base: SaveStorage): Promise<SaveStorage> {
  return resolveSaveStorage(base, await currentTestEnvironment(), Date.now());
}
