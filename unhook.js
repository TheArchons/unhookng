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
  if (settings.hideRecommended) rules.push('#related, .ytp-fullscreen-grid { display: none !important; }');

  // I'm not sure if teaser-carousel is only for the live chat/live chat replay panel button beside the description
  // so we do further checks
  if (settings.hideLiveChat) rules.push(`
    #teaser-carousel:has(
      yt-video-metadata-carousel-view-model:is(
        [aria-label="Live chat replay"],
        [aria-label="Live chat"]
      )
    ),
    #chat-container { display: none !important; }
    `);
  if (settings.hidePlaylist) rules.push('#playlist, .ytp-playlist-menu-button { display: none !important; }');
  if (settings.hideFundraiser) rules.push('#donation-shelf { display: none !important; }');

  // in theater mode, let the content below the player take the width of an empty sidebar
  if (settings.hideVideoSidebar) {
    rules.push('ytd-watch-flexy[theater] #primary { max-width: none !important; }');
  } else if (settings.hideRecommended) {
    const occupants = ['ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]'];
    if (!settings.hidePlaylist) occupants.push('#playlist:not([hidden])');
    if (!settings.hideLiveChat) occupants.push('ytd-live-chat-frame');
    if (!settings.hideFundraiser) occupants.push('#donation-shelf > :not([hidden])');
    // :has() starts at the sidebar so it does not scan the comments below the player
    const occupant = `:is(${occupants.join(', ')})`;
    rules.push(`ytd-watch-flexy[theater] #secondary:not(:has(${occupant})) { display: none !important; }`);
    rules.push(`ytd-watch-flexy[theater] #primary:not(:has(~ #secondary ${occupant})) { max-width: none !important; }`);
  }

  // on live streams in theater mode, YouTube reserves the chat's space beside the player and below it
  if (settings.hideLiveChat) {
    const liveTheater = 'ytd-watch-flexy[theater][fixed-panels][live-chat-present-and-expanded]';
    rules.push(`${liveTheater} #full-bleed-container:has(> #panels-full-bleed-container:empty) ~ #columns { padding-right: 0 !important; max-width: none !important; }`);
    rules.push(`${liveTheater} #panels-full-bleed-container:empty { display: none !important; }`);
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
    ytd-rich-shelf-renderer {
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
});

document.body.addEventListener("yt-navigate-start", function(event) {
  main();
});

