import type React from 'react';

// Build-time gate for the "Load test save" card on More (test builds only, owner decision D7).
// Same three conditions as game/testSaveGate.ts (flag, guard set by testSaveBuildPolicy.js via
// metro.config.js, non-production host); otherwise a constant `null` and the panel module is not bundled.
export const TestSaveEntry: React.ComponentType | null =
  process.env.EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true' && process.env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed' && process.env.EXPO_PUBLIC_DOMAIN !== 'club-empire.replit.app'
    ? (require('../testtools/TestSavePanel') as typeof import('../testtools/TestSavePanel')).TestSavePanel
    : null;
