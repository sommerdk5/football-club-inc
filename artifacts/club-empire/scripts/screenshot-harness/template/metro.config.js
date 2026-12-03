// Harness project lives in a temp dir; it resolves the real app sources and node_modules.
//
// React must be ONE copy, the app's own (QA l1-qa-final M1). pnpm hoists one version of each
// package into node_modules/.pnpm/node_modules; in a workspace where another package
// (artifacts/mockup-sandbox) uses react 19.1.0, that hoisted copy can be 19.1.0 while the app
// uses 19.3.0. A dependency that reaches react through the hoisted directory then gets a second
// React: every page renders white with "Cannot read properties of null (reading 'useState')".
// So the singletons below are always resolved as if imported from the app itself (its own
// package.json dependencies), whatever file imports them and whatever pnpm hoisted.
const path = require('path');
const { getDefaultConfig } = require(path.join(process.env.FCI_APP_DIR, 'node_modules/expo/metro-config'));
const APP = process.env.FCI_APP_DIR;
const SINGLETONS = ['react', 'react-dom', 'react-native', 'react-native-web'];
const config = getDefaultConfig(__dirname);
config.watchFolders = [process.env.FCI_REPO_ROOT];
config.resolver.nodeModulesPaths = [path.join(APP, 'node_modules'), path.join(process.env.FCI_REPO_ROOT, 'node_modules')];
const upstream = config.resolver.resolveRequest;
const fromApp = path.join(APP, 'package.json');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const pkg = moduleName.split('/')[0];
  const ctx = SINGLETONS.includes(pkg) ? { ...context, originModulePath: fromApp } : context;
  return upstream ? upstream(ctx, moduleName, platform) : context.resolveRequest(ctx, moduleName, platform);
};
module.exports = config;
