import type { SaveStorage } from './savePersistence';

// Build-time gate for the test-build-only save loader (testtools/, owner decision D7).
// `process.env.EXPO_PUBLIC_*` is inlined by babel-preset-expo when the bundle is built, so in a
// build without EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true (or one pointing at the production API
// host) the branch below is constant-folded away before Metro collects dependencies: the
// require'd module and its strings are not in the bundle. Keep this file free of other logic.

/** Storage the game must use for its save keys. Production builds: always `base`. */
export async function gameSaveStorage(base: SaveStorage): Promise<SaveStorage> {
  if (process.env.EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true' && process.env.EXPO_PUBLIC_DOMAIN !== 'club-empire.replit.app') {
    const tools = require('../testtools/runtime') as typeof import('../testtools/runtime');
    return tools.resolveGameStorage(base);
  }
  return base;
}
