const { withAppBuildGradle } = require('expo/config-plugins');

function patch(contents) {
  // Hash long object paths before the bundled Windows Ninja hits MAX_PATH.
  const flag = '-DCMAKE_OBJECT_PATH_MAX=250';
  if (contents.includes(flag)) return contents;
  const block = /\bdefaultConfig\s*\{/;
  if (!block.test(contents)) throw new Error('Android defaultConfig missing');
  return contents.replace(block, `$&
        if (System.getProperty("os.name").startsWith("Windows")) {
            externalNativeBuild {
                cmake { arguments "${flag}" }
            }
        }`);
}

module.exports = function withWindowsCmake(config) {
  return withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = patch(mod.modResults.contents);
    return mod;
  });
};
module.exports.patch = patch;
