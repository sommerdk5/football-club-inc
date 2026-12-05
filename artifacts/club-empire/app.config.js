// Dynamic config wrapper around app.json (which stays the single source of every value,
// including version and ios.buildNumber). It runs release guards and returns the config
// unchanged unless the build lists 'brand.shortName' (home-screen name, appDisplayName.js):
//  - "Load test save" release guard (D7, CLAUDE_REVIEW/testflight/09-load-test-save.md): an EAS
//    build that carries EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT with a production or placeholder
//    EXPO_PUBLIC_DOMAIN, or with any EAS profile other than the test profiles (e.g.
//    "production"), fails here.
//  - Part A feature-flag guard (WP04, game/contracts/flagBuildPolicy.js): an EAS build whose
//    EXPO_PUBLIC_FCI_FLAGS names an unknown flag, or an internal-only flag outside a test-save
//    build, fails here. Unset = every flag OFF = RC 1.2.0 behaviour.
const { assertTestSaveBuildAllowed } = require('./testSaveBuildPolicy');
const { assertFeatureFlagBuildAllowed } = require('./game/contracts/flagBuildPolicy');
const { applyAppDisplayName } = require('./appDisplayName');

module.exports = ({ config }) => {
  assertTestSaveBuildAllowed(process.env, 'app.config.js');
  assertFeatureFlagBuildAllowed(process.env, 'app.config.js');
  // A-NAV-20 (WP06): "FC Inc." under the icon only when the build lists 'brand.shortName'.
  return applyAppDisplayName(config, process.env);
};
