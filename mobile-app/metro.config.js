const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.sourceExts = [...config.resolver.sourceExts, 'mjs', 'cjs'];

module.exports = config;







// const { getDefaultConfig } = require('expo/metro-config');

// const config = getDefaultConfig(__dirname);

// config.resolver.sourceExts = [...config.resolver.sourceExts, 'mjs', 'cjs'];
// config.maxWorkers = 2; // Reduce parallelism on Mac Mini
// config.transformer.minifierConfig = {
//   compress: {
//     reduce_funcs: false, // Fixes common stuck-at-99% issue
//   },
// };

// module.exports = config;