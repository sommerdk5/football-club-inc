const path = require('path');
const MAIN = '/home/user/football-club-inc';
const { getDefaultConfig } = require(path.join(MAIN, 'artifacts/club-empire/node_modules/expo/metro-config'));
const config = getDefaultConfig(__dirname);
config.watchFolders = ['/home/user/fci-visual-research', MAIN];
config.resolver.nodeModulesPaths = [path.join(MAIN, 'artifacts/club-empire/node_modules'), path.join(MAIN, 'node_modules')];
module.exports = config;
const APPNM = path.join(MAIN, 'artifacts/club-empire/node_modules');
const pin = ['react', 'react-dom', 'react-native-web', 'react-native'];
const orig = config.resolver.resolveRequest;
config.resolver.resolveRequest = (ctx, name, platform) => {
  const root = name.split('/')[0];
  if (pin.includes(root)) return ctx.resolveRequest({ ...ctx, originModulePath: path.join(APPNM, '_pin.js') }, name, platform);
  return orig ? orig(ctx, name, platform) : ctx.resolveRequest(ctx, name, platform);
};
