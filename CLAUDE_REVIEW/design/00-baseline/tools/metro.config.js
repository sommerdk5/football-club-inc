// Baseline capture harness Metro config (copied into the temp harness project by build-web.mjs).
// Same as artifacts/club-empire/scripts/screenshot-harness/template/metro.config.js (one React
// copy, the app's own) plus: '@/components/CashShop' resolves to a harness copy whose
// Platform.OS checks are runtime switches (see build-web.mjs), and offline mocks apply ONLY to
// imports made by that file, so its iOS sandbox layout can be rendered on web (see mocks/*.js).
// Every other module of the app resolves exactly as in the app.
const path = require('path');
const { getDefaultConfig } = require(path.join(process.env.FCI_APP_DIR, 'node_modules/expo/metro-config'));

const APP = process.env.FCI_APP_DIR;
const MOCKS = process.env.FCI_MOCKS_DIR;
const SINGLETONS = ['react', 'react-dom', 'react-native', 'react-native-web'];
const CASH_SHOP_MOCKS = {
  'react-native-purchases': 'purchases.js',
  '@workspace/apple-store-environment': 'apple-store-environment.js',
  '@/components/shopApi': 'shopApi.js',
};
const config = getDefaultConfig(__dirname);
config.watchFolders = [process.env.FCI_REPO_ROOT];
config.resolver.nodeModulesPaths = [path.join(APP, 'node_modules'), path.join(process.env.FCI_REPO_ROOT, 'node_modules')];
const upstream = config.resolver.resolveRequest;
const fromApp = path.join(APP, 'package.json');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (process.env.FCI_SHOP_COPY && moduleName === '@/components/CashShop') return { type: 'sourceFile', filePath: process.env.FCI_SHOP_COPY };
  if (MOCKS && /[\\/]components[\\/]CashShop\.tsx$/.test(context.originModulePath)) {
    if (process.env.FCI_RESOLVE_DEBUG) console.log(`[CashShop resolve] ${moduleName}`);
    if (CASH_SHOP_MOCKS[moduleName]) return { type: 'sourceFile', filePath: path.join(MOCKS, CASH_SHOP_MOCKS[moduleName]) };
  }
  const pkg = moduleName.split('/')[0];
  const ctx = SINGLETONS.includes(pkg) ? { ...context, originModulePath: fromApp } : context;
  return upstream ? upstream(ctx, moduleName, platform) : context.resolveRequest(ctx, moduleName, platform);
};
module.exports = config;
