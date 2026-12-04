const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../package')];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
// Share the app's React runtime with the linked library while preserving
// normal resolution of nested dependencies in Expo and Metro.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (/^(react|react-native)(\/|$)/.test(moduleName)) {
    return context.resolveRequest(
      { ...context, originModulePath: path.join(__dirname, 'index.js') },
      moduleName,
      platform
    );
  }
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = config;
