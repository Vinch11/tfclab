import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import PrintPreviewPage from "./pages/PrintPreviewPage";
import {bootstrapTheme} from "./lib/themePreference";
import "./index.css";

// --- Stale chunk recovery -------------------------------------------------
// After a new deploy, cached HTML/JS may reference chunk files that no longer
// exist -> "Importing a module script failed." Reload once (bypassing SW cache)
// to pick up the fresh build instead of showing a blank screen.
const RELOAD_FLAG = "chunk-reload-attempt";

const recoverFromStaleChunk = async () => {
  if (sessionStorage.getItem(RELOAD_FLAG)) return;
  sessionStorage.setItem(RELOAD_FLAG, "1");
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    /* ignore */
  }
  window.location.reload();
};

const isChunkError = (msg?: string) =>
  !!msg &&
  /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Unable to preload CSS/i.test(
    msg
  );

window.addEventListener("vite:preloadError", () => {
  void recoverFromStaleChunk();
});
window.addEventListener("error", (e) => {
  if (isChunkError(e.message)) void recoverFromStaleChunk();
});
window.addEventListener("unhandledrejection", (e) => {
  if (isChunkError((e.reason as Error)?.message)) void recoverFromStaleChunk();
});
// After a stable period, clear the guard so a future stale deploy can recover.
window.setTimeout(() => sessionStorage.removeItem(RELOAD_FLAG), 20000);

// --- PWA update checks ------------------------------------------------------
// iOS home-screen apps are rarely killed, so the service worker almost never
// re-checks for a new deploy on its own. Explicitly check on launch, every time
// the app comes back to the foreground, and every 15 min; when a new version is
// found, activate it and reload immediately (registerType: "autoUpdate").
// Skipped inside the Lovable editor iframe / dev to avoid stale-preview issues.
const isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();
const isPrintRoute=/^\/print-preview\/?$/.test(window.location.pathname);
if (!isPrintRoute && import.meta.env.PROD && !isInIframe && "serviceWorker" in navigator) {
  import("virtual:pwa-register")
    .then(({ registerSW }) => {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          void updateSW(true);
        },
        onRegisteredSW(_url, registration) {
          if (!registration) return;
          const check = () => {
            if (navigator.onLine) void registration.update().catch(() => {});
          };
          // Explicit launch check, also after loading the recovery route.
          check();
          document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") check();
          });
          window.addEventListener("focus", check);
          window.setInterval(check, 15 * 60 * 1000);
        },
      });
    })
    .catch(() => {});
}

const root=createRoot(document.getElementById("root")!);
if(isPrintRoute){
  // The export already carries the complete document. Open the existing
  // public print route without downloading Dashboard, auth or data providers.
  // Normal app routes still use App and its existing guards and providers.
  root.render(<BrowserRouter><PrintPreviewPage/></BrowserRouter>);
}else{
  // Apply the very same stored preference before the large app graph loads.
  // The standalone print route deliberately does not inherit app theme state.
  bootstrapTheme();
  void import("./App.tsx").then(({default:App})=>root.render(<App/>));
}

