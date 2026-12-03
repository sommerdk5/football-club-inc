import type { SaveStorage } from './savePersistence';

// Build-time gate for the test-build-only save loader (testtools/, owner decision D7).
// `process.env.EXPO_PUBLIC_*` is inlined by babel-preset-expo when the bundle is built, so the
// branch below is constant-folded away before Metro collects dependencies unless all three hold:
//  - EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true';
//  - EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed'. Only testSaveBuildPolicy.js (run by
//    metro.config.js) sets it, after normalizing EXPO_PUBLIC_DOMAIN and refusing every spelling of
//    a production host, an empty/unparseable host and the staging placeholder (fail closed);
//  - the raw domain is not the production host (redundant last line of defence).
// The require'd module and its strings are then not in the bundle. Keep this file free of other logic.

/** Storage the game must use for its save keys. Production builds: always `base`. */
export async function gameSaveStorage(base: SaveStorage): Promise<SaveStorage> {
  if (process.env.EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true' && process.env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed' && process.env.EXPO_PUBLIC_DOMAIN !== 'club-empire.replit.app') {
    const tools = require('../testtools/runtime') as typeof import('../testtools/runtime');
    return tools.resolveGameStorage(base);
  }
  return base;
}
