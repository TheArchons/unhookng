const browserAPI = globalThis.browser || globalThis.chrome;

async function syncRulesets() {
    // currently we only have the redirectToSubscriptions ruleset
    redirectToSubscriptions = (await browserAPI.storage.local.get("redirectToSubscriptions"))["redirectToSubscriptions"];

    // set the redirect_to_subscriptions ruleset
    browserAPI.declarativeNetRequest.updateEnabledRulesets(
        redirectToSubscriptions ?
        {enableRulesetIds: ["redirectToSubscriptions"]} :
        {disableRulesetIds: ["redirectToSubscriptions"]}
    );
}

browserAPI.runtime.onInstalled.addListener(syncRulesets);
browserAPI.runtime.onStartup.addListener(syncRulesets);
browserAPI.storage.local.onChanged.addListener(syncRulesets);