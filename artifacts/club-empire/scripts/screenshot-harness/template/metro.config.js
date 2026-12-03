// Harness project lives in a temp dir; it resolves the real app sources and node_modules.
const path = require('path');
const { getDefaultConfig } = require(path.join(process.env.FCI_APP_DIR, 'node_modules/expo/metro-config'));
const config = getDefaultConfig(__dirname);
config.watchFolders = [process.env.FCI_REPO_ROOT];
config.resolver.nodeModulesPaths = [path.join(process.env.FCI_APP_DIR, 'node_modules'), path.join(process.env.FCI_REPO_ROOT, 'node_modules')];
module.exports = config;
