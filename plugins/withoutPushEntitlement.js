// Daily Keruv only schedules *local* notifications, which need no Apple push entitlement.
// expo-notifications adds `aps-environment` anyway, and a free Apple ID ("Personal Team")
// cannot sign an app that has it, so remove it to allow free Xcode builds.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withoutPushEntitlement(config) {
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    return cfg;
  });
};
