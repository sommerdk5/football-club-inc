// Home-screen name "FC Inc." (A-NAV-20, WP06). Plain CommonJS, used by app.config.js.
//
// Only when the build lists the Part A flag 'brand.shortName' in EXPO_PUBLIC_FCI_FLAGS:
// ios.infoPlist.CFBundleDisplayName = "FC Inc." (the label under the app icon). `expo.name`,
// the slug, the bundle identifier and the App Store name are NOT changed (App Store Connect is
// not touched). Without the flag the config object is returned as it is (RC 1.2.0).
// The test app variant ("FC Inc. Test", A-APP-02 / A-TF-13) does not exist yet and is not handled.

const { parseFlagList, FLAGS_ENV_VAR } = require('./game/contracts/flagBuildPolicy');

const SHORT_NAME_FLAG = 'brand.shortName';
const SHORT_DISPLAY_NAME = 'FC Inc.';

function applyAppDisplayName(config, env) {
  if (!parseFlagList(env[FLAGS_ENV_VAR]).includes(SHORT_NAME_FLAG)) return config;
  const ios = config.ios || {};
  return { ...config, ios: { ...ios, infoPlist: { ...(ios.infoPlist || {}), CFBundleDisplayName: SHORT_DISPLAY_NAME } } };
}

module.exports = { SHORT_NAME_FLAG, SHORT_DISPLAY_NAME, applyAppDisplayName };
