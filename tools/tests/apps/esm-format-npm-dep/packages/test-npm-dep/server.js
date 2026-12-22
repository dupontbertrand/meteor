// Runs during deferred package initialization, when Npm.require() must
// resolve against this package's own node_modules.
const leftPad = Npm.require('left-pad');
console.log('NPM_DEP_OK ' + leftPad('x', 3, '-'));

// Startup runs after the package initialization queue has drained.
Meteor.startup(async function () {
  const asset = await Assets.getTextAsync('scope.txt');
  console.log('PACKAGE_STARTUP_ASSET ' + asset.trim());
  const pad = Npm.require('left-pad');
  console.log('PACKAGE_STARTUP_NPM ' + pad('x', 3, '-'));
});
