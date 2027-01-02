import type { ManifestTransform, RuntimeCaching } from "workbox-build";

/** Old and current workers exclude /__* from their app-shell route. Loading
 * this URL from the network and then navigating in React keeps the fresh
 * bundle and the same authenticated session (no storage/cache deletion). */
export const PWA_RECOVERY_PATH = "/__tfcl-update";

// Keep one coherent, revisioned HTML + asset set for offline use, but never
// let Workbox's precache route win a normal online navigation to / or /index.html.
const OFFLINE_SHELL = "index.html?__tfcl_offline=1";
export const isolateOfflineShell: ManifestTransform = async (entries) => {
  if (entries.filter(entry => entry.url === "index.html").length !== 1) {
    throw new Error("TFCL_PWA_OFFLINE_SHELL_MISSING");
  }
  return {
    manifest: entries.map(entry => entry.url === "index.html" ? { ...entry, url: OFFLINE_SHELL } : entry),
    warnings: [],
  };
};

/** NetworkOnly, not NetworkFirst: do not store a newer HTML response next to
 * an older set of precached chunks. On network failure, serve the current
 * worker's own precached HTML. HTTP status errors remain real responses. */
export const onlineNavigation: RuntimeCaching = {
  // Workbox serialises this function into the service worker: no closure.
  urlPattern: ({ request, url, sameOrigin }) => sameOrigin && request.mode === "navigate" &&
    !url.pathname.startsWith("/__") && url.pathname !== "/plan-release.json" && !/\.docx$/i.test(url.pathname),
  handler: "NetworkOnly",
  options: { precacheFallback: { fallbackURL: `/${OFFLINE_SHELL}` } },
};
