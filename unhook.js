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

  if (settings.hideVideoSidebar) {
    rules.push('#secondary { display: none !important; }');
    // If we are in theater mode the content below the video player (description, comments, etc)
    // can expand to take up the size of the now removed sidebar
    // We do this only in theater mode because in the default view the player doesn't expand to full width
    rules.push('ytd-watch-flexy[theater] #primary { max-width: none !important; }');
  }

  if (settings.hideRecommended) rules.push('#related, .ytp-fullscreen-grid { display: none !important; }');

  // The live chat is not necessarily in #secondary, but if the user has chosen to hide the video sidebar
  // their intent is also to hide the live chat
  if (settings.hideLiveChat || settings.hideVideoSidebar) {
    // I'm not sure if teaser-carousel is only for the live chat/live chat replay panel button beside the description
    // so we do further checks
    rules.push(`
      #teaser-carousel:has(
        yt-video-metadata-carousel-view-model:is(
          [aria-label="Live chat replay"],
          [aria-label="Live chat"]
        )
      ),
      #chat-container { display: none !important; }
    `);

    // we also want to hide the live chat panel on the right which shows up in theater mode
    const inTheaterModeAndHasLiveChatSelector = 'ytd-watch-flexy[theater][fixed-panels][live-chat-present-and-expanded]';
    rules.push(`${inTheaterModeAndHasLiveChatSelector} #full-bleed-container:has(> #panels-full-bleed-container:empty) ~ #columns { padding-right: 0 !important; max-width: none !important; }`);
    rules.push(`${inTheaterModeAndHasLiveChatSelector} #panels-full-bleed-container:empty { display: none !important; }`);
  }

  if (settings.hidePlaylist) rules.push('#playlist, .ytp-playlist-menu-button { display: none !important; }');
  if (settings.hideFundraiser) rules.push('#donation-shelf { display: none !important; }');

  // Although the user has not explicity hid the sidebar, we check if there is nothing left in the sidebar.
  // If so, we remove the sidebar anyway since the content below the video player can now expand to full width
  if (settings.hideRecommended) {
    const selectors = ['ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]'];
    if (!settings.hidePlaylist) selectors.push('#playlist:not([hidden])');
    if (!settings.hideLiveChat) selectors.push('ytd-live-chat-frame');
    if (!settings.hideFundraiser) selectors.push('#donation-shelf > :not([hidden])');
    const selector = `:is(${selectors.join(', ')})`;
    rules.push(`#secondary:not(:has(${selector})) { display: none !important; }`);
    rules.push(`ytd-watch-flexy[theater] #primary:not(:has(~ #secondary ${selector})) { max-width: none !important; }`);
  }

  if (settings.hideEndScreenCards) rules.push('.ytp-fullscreen-grid, .ytp-ce-element { display: none !important; }');
  if (settings.hideShorts) rules.push(`
    :is(
      ytd-guide-collapsible-section-entry-renderer,
      ytd-guide-entry-renderer,
      ytd-mini-guide-entry-renderer
    ):has(
      a[aria-label="Shorts"], a[title="Shorts"]
    ),
    ytd-shorts,
    grid-shelf-view-model,
    ytd-rich-shelf-renderer,
    yt-tab-shape[tab-title="Shorts"],
    ytd-rich-grid-renderer[is-shorts-grid] {
      display: none !important;
    }
  `)

  if (settings.hideComments) rules.push('.ytd-comments, button[aria-label="Comments"] { display: none !important; }');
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

  // the left sidebar is sometimes shown differently, so we need to select multiple elements.

  if (settings.hideSubscriptions) {
    rules.push(`
      :is(
        ytd-guide-collapsible-section-entry-renderer,
        ytd-guide-entry-renderer,
        ytd-mini-guide-entry-renderer
      ):has(
        a[aria-label="Subscriptions"], a[title="Subscriptions"]
      ) {
        display: none !important;
      }
    `);
    if (path === '/feed/subscriptions') {
      rules.push('ytd-rich-grid-renderer { display: none !important; }');
    }
  }

  if (settings.hideMoreFromYT) rules.push(`
      :is(
        ytd-guide-collapsible-section-entry-renderer,
        ytd-guide-entry-renderer,
        ytd-mini-guide-entry-renderer
      ):has(
        a[aria-label="More"], a[title="More"]
      ) {
        display: none !important;
      }
    `);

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

  // A settings change may have changed how large the player should be, so we dispatch this event to update it
  // We cannot resize the player here because to do we so need to run a YouTube method, which isn't allowed with
  // isolated content scripts. Instead, main.js (which runs with world: "MAIN") listens to this event on /watch
  // pages and calls the method there
  document.dispatchEvent(new Event("unhook-resize-player"));
});

document.body.addEventListener("yt-navigate-start", function(event) {
  main();
});

