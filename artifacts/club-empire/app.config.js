// Dynamic config wrapper around app.json (which stays the single source of every value,
// including version and ios.buildNumber). Its only job is the "Load test save" release guard
// (D7, CLAUDE_REVIEW/testflight/09-load-test-save.md): an EAS build that carries
// EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT with a production or placeholder EXPO_PUBLIC_DOMAIN, or
// with any EAS profile other than the test profiles (e.g. "production"), fails here.
const { assertTestSaveBuildAllowed } = require('./testSaveBuildPolicy');

module.exports = ({ config }) => {
  assertTestSaveBuildAllowed(process.env, 'app.config.js');
  return config;
};
