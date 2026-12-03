// Chrome/Firefox compatibility
const browserAPI = globalThis.browser || globalThis.chrome;

// Single stylesheet for all hiding rules
let styleElement = null;
let addedRedirectToSubscriptionsEventListener = false;

function redirectToSubscriptionsClickHandler(event) {
  if (!event.target.closest('a[href="/"]')) return; // the target is often a child of the actual anchor, so we check if it has a parent that matches this
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; // prevents redirecting the current page when opening the link in a new tab/window

  window.location.assign('https://www.youtube.com/feed/subscriptions');
  event.stopImmediatePropagation(); // so YouTube's own event listener won't fire
  event.preventDefault(); // so we don't actually navigate
}

function applyStyles(settings) {
  const path = window.location.pathname;

  const rules = [];

  // Redirect homepage to subscriptions
  if (settings.redirectToSubscriptions) {
    if (path === '/' || path === '/feed/trending') {
      window.location.replace('https://www.youtube.com/feed/subscriptions');
      return;
    }

    // Since YouTube seems to do client side routing,
    // so the declarativeNetRequest is not enough
    // because upon clicking a link to the homepage
    // it tries to render it before a response is complete
    // some elements seems to be added after the DOMContentLoaded (e.g. the "Home" button)
    // so we listen to any clicks and check if it links to /
    if (!addedRedirectToSubscriptionsEventListener) {
      addedRedirectToSubscriptionsEventListener = true;
      document.body.addEventListener('click', redirectToSubscriptionsClickHandler, { capture: true }); // capture ensures this event fires before YouTube's
    }
  } else if (addedRedirectToSubscriptionsEventListener) {
    // redirectToSubscriptions was enabled, but now it's off, so we need to remove the event listener
    addedRedirectToSubscriptionsEventListener = false;
    document.body.removeEventListener('click', redirectToSubscriptionsClickHandler, { capture: true });
  }

  if (!styleElement) {
    styleElement = document.createElement('style');
    styleElement.id = 'unhook-styles';
    document.head.appendChild(styleElement);
  }
  
  if (settings.hideHomeFeed && path === '/') rules.push('ytd-rich-grid-renderer { display: none !important; }');
  if (settings.hideVideoSidebar) rules.push('#secondary { display: none !important; }');
  if (settings.hideRecommended) rules.push('#related { display: none !important; }');
  if (settings.hideLiveChat) rules.push('#chat-container { display: none !important; }');
  if (settings.hidePlaylist) rules.push('#playlist { display: none !important; }');
  if (settings.hideFundraiser) rules.push('#donation-shelf { display: none !important; }');
  
  if (settings.hideEndScreenCards) rules.push('.ytp-fullscreen-grid, .ytp-ce-element { display: none !important; }');
  if (settings.hideShorts) rules.push('a#endpoint[title="Shorts"], ytd-shorts, grid-shelf-view-model, ytd-rich-shelf-renderer { display: none !important; }')

  if (settings.hideComments) rules.push('.ytd-comments { display: none !important; }');
  if (settings.hideProfilePhotos) rules.push('#author-thumbnail { display: none !important; }');

  if (settings.hideMixes) rules.push('yt-lockup-view-model:has(a[href*="list=RDMM"]), ytd-playlist-renderer:has(a[href*="list=RDMM"]) { display: none !important; }');
  if (settings.hideMerch) rules.push('ytd-merch-shelf-renderer { display: none !important; }');
  if (settings.hideEventTickets) rules.push('ytd-ticket-shelf-renderer { display: none !important; }');

  if (settings.hideVideoInfo) rules.push('ytd-watch-metadata { display: none !important; }');
  if (settings.hideButtonsBar) rules.push('#actions { display: none !important; }');
  if (settings.hideChannel) rules.push('#owner { display: none !important; }');
  if (settings.hideDescription) rules.push('#description { display: none !important; }');

  if (settings.hideTopHeader) rules.push('#masthead-container { display: none !important; }');
  if (settings.hideNotifications) rules.push('ytd-notification-topbar-button-renderer { display: none !important; }');

  // there is no unique id for the explore section but "Music" is inside of this section so we can find only sections with music
  if (settings.hideExplore) rules.push('ytd-guide-section-renderer:has(a[title="Music"]) { display: none !important; }');

  // same as hideExplore but instead we find only sections with YouTube Premium
  if (settings.hideMoreFromYT) rules.push('ytd-guide-section-renderer:has(a[title="YouTube Premium"]) { display: none !important; }');

  // same as hideExplore but instead we only find sections with Subscriptions
  if (settings.hideSubscriptions) {
    // the not is because sometimes youtube puts subscriptions in a section with all the other links, so we don't want to hide that but instead we want to rely on the second rule
    rules.push('ytd-guide-section-renderer:has(a#endpoint[title="Subscriptions"]):not(:has(a#endpoint[title="Home"])) { display: none !important; }');
    rules.push('a#endpoint[title="Subscriptions"] { display: none !important; }');
    if (path === '/feed/subscriptions') {
      rules.push('ytd-rich-grid-renderer { display: none !important; }');
    }
  }

  styleElement.textContent = rules.join('\n');
}

async function main() {
  // Chrome/Firefox compatibility
  const settings = await browserAPI.storage.local.get(null);
  applyStyles(settings);
}

// Content scripts run after DOM is ready by default, so call main directly
main();

// Listen for storage changes and reapply all settings
browserAPI.storage.onChanged.addListener(() => {
  main();
});

document.body.addEventListener("yt-navigate-start", function(event) {
  main();
});

