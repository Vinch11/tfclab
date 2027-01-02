import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { generateSW } from "workbox-build";
import { isolateOfflineShell, onlineNavigation, PWA_RECOVERY_PATH } from "../src/lib/pwaDelivery";

// Small, real Workbox builds; no TFCL authentication, backend, or athlete data.
// A frozen sw.js simulates an installed worker that hasn't activated the next
// release yet, even while the server is already serving newer HTML and chunks.
async function fixture(dir: string, version: string, worker: "legacy" | "current" | "none") {
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.html"), `<!doctype html><html><body data-html="${version}"><div id="bundle">loading</div><script src="/entry-${version}.js"></script></body></html>`);
  await writeFile(join(dir, `entry-${version}.js`), `document.querySelector('#bundle').textContent = ${JSON.stringify(version)}; if (location.pathname === ${JSON.stringify(PWA_RECOVERY_PATH)}) history.replaceState(null, '', '/');`);
  await writeFile(join(dir, "plan-release.json"), JSON.stringify({ release: version }));
  if (worker === "none") return;
  await generateSW({
    globDirectory: dir, globPatterns: ["**/*.{html,js}"], swDest: join(dir, "sw.js"),
    inlineWorkboxRuntime: true, mode: "development", skipWaiting: true, clientsClaim: true, cleanupOutdatedCaches: true,
    ...(worker === "legacy" ? {
      navigateFallback: "/index.html", navigateFallbackAllowlist: [/^(?!\/__).*/],
      navigateFallbackDenylist: [/\.docx$/i, /^\/plan-release\.json(?:\?|$)/],
    } : {
      directoryIndex: null, manifestTransforms: [isolateOfflineShell],
      runtimeCaching: [
        { urlPattern: ({ url }) => url.origin === self.location.origin && url.pathname === "/plan-release.json", handler: "NetworkOnly" },
        onlineNavigation,
      ],
    }),
  });
}

test("an obsolete installed shell cannot hide a new release online; offline shell and session remain coherent", async ({ page }) => {
  test.setTimeout(90_000);
  const root = await mkdtemp(join(tmpdir(), "tfcl-pwa-"));
  const a = join(root, "a"), b = join(root, "b"), c = join(root, "c");
  let htmlDir = a, workerDir = a, disconnected = false;
  const server = createServer(async (req, res) => {
    if (disconnected) { res.destroy(); return; }
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    // Same SPA history fallback as the hosted domain. Binary/JSON requests
    // are not SPA routes; missing ones must stay missing.
    const name = path === "/sw.js" ? "sw.js" : /\.(?:js|json|docx)$/i.test(path) ? path.slice(1) : "index.html";
    try {
      const body = await readFile(join(path === "/sw.js" ? workerDir : htmlDir, name));
      res.writeHead(200, { "Cache-Control": "no-store", "Content-Type": name.endsWith(".js") ? "application/javascript" : name.endsWith(".json") ? "application/json" : "text/html; charset=utf-8" });
      res.end(body);
    } catch { res.writeHead(404); res.end("Not found"); }
  });
  try {
    await fixture(a, "old", "legacy");
    await fixture(b, "new", "current");
    await fixture(c, "future", "none");
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject); server.listen(0, "127.0.0.1", resolve);
    });
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const version = async (label: string) => {
      await expect(page.locator("body")).toHaveAttribute("data-html", label);
      await expect(page.locator("#bundle")).toHaveText(label);
    };
    await page.goto(origin);
    await version("old");
    await page.evaluate(async () => {
      localStorage.setItem("fixture-auth", "keep"); sessionStorage.setItem("fixture-selection", "keep");
      await navigator.serviceWorker.register("/sw.js"); await navigator.serviceWorker.ready;
    });
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    // Real observed fault: the server's new HTML isn't enough when the old
    // NavigationRoute keeps returning the old precache. The excluded route
    // boots the new bundle, then changes route without a new document request.
    htmlDir = b;
    await page.goto(origin + "/"); await version("old");
    await page.goto(origin + PWA_RECOVERY_PATH); await version("new");
    await expect(page).toHaveURL(origin + "/");
    expect(await page.evaluate(() => [localStorage.getItem("fixture-auth"), sessionStorage.getItem("fixture-selection")])).toEqual(["keep", "keep"]);

    // Install our repaired worker. No unregister(), clear storage, or cache
    // deletion. The new worker's install/activation is the normal PWA path.
    workerDir = b;
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) throw new Error("Missing service worker registration");
      const changed = new Promise<void>(resolve => navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true }));
      await registration.update(); await changed;
    });

    // Deploy future HTML while the repaired worker is still on the previous
    // revision. Every normal online navigation must use the network, even /
    // and /index.html, which Workbox normally matches before runtime routes.
    htmlDir = c;
    for (const route of ["/", "/planning/ai-brief?case=fixture", "/index.html"]) {
      await page.goto(origin + route); await version("future");
    }
    expect(await page.evaluate(async () => (await (await fetch("/plan-release.json")).json()).release)).toBe("future");

    // Network failure must fall back to the repaired worker's own HTML AND
    // its cached entry chunk, not future HTML with an unavailable future chunk.
    disconnected = true;
    await page.goto(origin + "/planning/ai-brief"); await version("new");
    await page.goto(origin + "/"); await version("new");
    const binaryAndManifest = await page.evaluate(async () => Promise.all(["/plan-release.json", "/missing.docx"].map(async url => {
      try { return (await fetch(url)).headers.get("content-type"); } catch { return "network-error"; }
    })));
    expect(binaryAndManifest).toEqual(["network-error", "network-error"]);
    expect(await page.evaluate(() => [localStorage.getItem("fixture-auth"), sessionStorage.getItem("fixture-selection")])).toEqual(["keep", "keep"]);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
});
