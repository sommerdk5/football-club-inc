// Dynamic config wrapper around app.json (which stays the single source of every value,
// including version and ios.buildNumber, except as in 3). Jobs, in this order:
//  1. "Load test save" release guard (D7, CLAUDE_REVIEW/testflight/09-load-test-save.md): an EAS
//     build that carries EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT with a production or placeholder
//     EXPO_PUBLIC_DOMAIN, or with any EAS profile other than the test profiles (staging-a, tf-a),
//     fails here.
//  2. Part A feature-flag guard (WP04, game/contracts/flagBuildPolicy.js): an EAS build whose
//     EXPO_PUBLIC_FCI_FLAGS names an unknown flag, or an internal-only flag outside a test-save
//     build, fails here. Unset = every flag OFF = RC 1.2.0 behaviour. The list itself reaches
//     isFeatureEnabled through the inlined EXPO_PUBLIC_ env (game/contracts/featureFlags.ts);
//     this file does not change it.
//  3. Release version of a dedicated profile (eas.json `tf-a`): FCI_APP_VERSION and
//     FCI_IOS_BUILD_NUMBER from the profile env replace app.json's version / ios.buildNumber.
//     Both or neither; the version must be x.y.z and the build number a positive integer higher
//     than app.json's, otherwise the build fails. Without them: app.json unchanged.
//  4. A-NAV-20 (WP06): "FC Inc." under the icon only when the build lists 'brand.shortName'
//     (appDisplayName.js).
//  5. Round 3 F7 (settings.support): an EAS `production` build that turns the support link on
//     fails while supportContact.js still has SUPPORT_EMAIL_VERIFIED = false.
const { assertTestSaveBuildAllowed } = require('./testSaveBuildPolicy');
const { assertFeatureFlagBuildAllowed } = require('./game/contracts/flagBuildPolicy');
const { applyAppDisplayName } = require('./appDisplayName');
const { assertSupportBuildAllowed } = require('./supportContact');

function releaseVersion(env, config) {
  const version = env.FCI_APP_VERSION;
  const build = env.FCI_IOS_BUILD_NUMBER;
  if (version === undefined && build === undefined) return config;
  if (!/^\d+\.\d+\.\d+$/.test(String(version)) || !/^[1-9]\d*$/.test(String(build))) {
    throw new Error(`[release version] FCI_APP_VERSION=${JSON.stringify(version)} / FCI_IOS_BUILD_NUMBER=${JSON.stringify(build)}: both must be set (x.y.z and a positive integer).`);
  }
  const base = Number(config.ios?.buildNumber ?? 0);
  if (!(Number(build) > base)) throw new Error(`[release version] FCI_IOS_BUILD_NUMBER ${build} must be higher than app.json's ${base}.`);
  return { ...config, version: String(version), ios: { ...config.ios, buildNumber: String(build) } };
}

function guardedConfig({ config }) {
  assertTestSaveBuildAllowed(process.env, 'app.config.js');
  assertFeatureFlagBuildAllowed(process.env, 'app.config.js');
  assertSupportBuildAllowed(process.env, 'app.config.js');
  return releaseVersion(process.env, config);
}
module.exports = (ctx) => applyAppDisplayName(guardedConfig(ctx), process.env);
module.exports.releaseVersion = releaseVersion;
