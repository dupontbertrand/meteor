Meteor.startup(async function () {
  const asset = await Assets.getTextAsync('scope.txt');
  console.log('APP_STARTUP_ASSET ' + asset.trim());
});
