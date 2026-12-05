const { getDefaultConfig } = require('expo/metro-config');
const { applyTestSaveBuildGuard } = require('./testSaveBuildPolicy');

// "Load test save" build guard (D7): must run before Metro starts its transform workers, which
// inherit process.env. Folds the feature out unless this is an allowed test build, and throws in
// an EAS build that carries the flag with a production/placeholder domain or a non-test profile.
const testSave = applyTestSaveBuildGuard(process.env);

const config = getDefaultConfig(__dirname);
// Part of Metro's transform cache key: a cached test-build transform is never reused otherwise.
// The Part A flag list (EXPO_PUBLIC_FCI_FLAGS, inlined by babel-preset-expo into
// game/contracts/featureFlags.ts) is part of the key too, so a build never reuses a transform made with
// another flag list (WP04, CLAUDE_REVIEW/impl/kontrakter/wp04-metro-flag-cache.md).
config.cacheVersion = `${config.cacheVersion ?? ''}|test-save:${testSave.enabled ? 'on' : 'off'}|fci-flags:${process.env.EXPO_PUBLIC_FCI_FLAGS ?? ''}`;

module.exports = config;
