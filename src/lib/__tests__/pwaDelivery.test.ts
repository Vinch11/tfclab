import { describe, expect, it } from "vitest";
import { isolateOfflineShell, onlineNavigation, PWA_RECOVERY_PATH } from "../pwaDelivery";

describe("PWA delivery: online document and coherent offline shell", () => {
  it("moves only the precached HTML to a reserved URL, keeping revision and asset entries", async () => {
    const entries = [{ url: "index.html", revision: "html-a", size: 120 }, { url: "assets/app-a.js", revision: null, size: 400 }];
    const result = await isolateOfflineShell(entries);
    expect(result.manifest).toEqual([{ url: "index.html?__tfcl_offline=1", revision: "html-a", size: 120 }, entries[1]]);
    expect(entries[0].url).toBe("index.html");
    expect(onlineNavigation.handler).toBe("NetworkOnly");
    expect(onlineNavigation.options?.precacheFallback?.fallbackURL).toBe("/index.html?__tfcl_offline=1");
  });
  it("fails a build with no unique app shell rather than shipping a broken fallback", async () => {
    await expect(isolateOfflineShell([])).rejects.toThrow("TFCL_PWA_OFFLINE_SHELL_MISSING");
    const html = { url: "index.html", revision: "a", size: 120 };
    await expect(isolateOfflineShell([html, html])).rejects.toThrow("TFCL_PWA_OFFLINE_SHELL_MISSING");
  });
  it("uses the network for normal SPA navigation, not manifests, downloads, assets or recovery", () => {
    const match = onlineNavigation.urlPattern;
    if (typeof match !== "function") throw new Error("Expected route predicate");
    const check = (path: string, navigation = true, sameOrigin = true) => match({
      url: new URL(path, "https://fixture.invalid"),
      request: { mode: navigation ? "navigate" : "cors" } as Request,
      sameOrigin, event: {} as Parameters<typeof match>[0]["event"],
    });
    for (const route of ["/", "/index.html", "/planning/ai-brief?fixture=1", "/nolio-v2/callback?code=fixture", "/print-preview"]) expect(check(route)).toBe(true);
    for (const route of [PWA_RECOVERY_PATH, "/__det/v1/client.mjs", "/plan-release.json?release=1", "/program-templates/test.DOCX?x=1"]) expect(check(route)).toBe(false);
    expect(check("/assets/app.js", false)).toBe(false);
    expect(check("/", true, false)).toBe(false);
  });
});
