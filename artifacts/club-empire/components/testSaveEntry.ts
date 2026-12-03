import type React from 'react';

// Build-time gate for the "Load test save" card on More (test builds only, owner decision D7).
// Without EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true (or with the production API host) this is a constant `null`
// and the panel module is not bundled. See game/testSaveGate.ts.
export const TestSaveEntry: React.ComponentType | null =
  process.env.EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true' && process.env.EXPO_PUBLIC_DOMAIN !== 'club-empire.replit.app'
    ? (require('../testtools/TestSavePanel') as typeof import('../testtools/TestSavePanel')).TestSavePanel
    : null;
