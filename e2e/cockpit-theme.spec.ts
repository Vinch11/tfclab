import { test, expect } from "@playwright/test";

test("Cockpit applique sa palette au dashboard et conserve les données", async ({ page, isMobile }, testInfo) => {
  await page.addInitScript(() => {
    localStorage.setItem("theme_default_version", "bevel-v2");
    localStorage.setItem("theme", "cockpit");
  });
  await page.goto("/__e2e/dashboard-profile");
  await expect(page.locator("html")).toHaveClass(/cockpit/);
  const factors = page.getByRole("region", { name: "État des facteurs face aux repères" });
  await expect(factors).toBeVisible();
  await expect(factors).toContainText("Puissance critique (CP)");
  await expect(factors).toContainText("Vitesse critique (CS)");
  const palette = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return { background: style.getPropertyValue("--background").trim(), primary: style.getPropertyValue("--primary").trim(), scheme: style.colorScheme };
  });
  expect(palette).toEqual({ background: "218 32% 9%", primary: "213 87% 78%", scheme: "dark" });
  const overview = page.locator(".cockpit-overview");
  await expect(overview).toBeVisible();
  await expect(overview.getByRole("link", { name: /Levier et décision du Compass/ })).toBeVisible();
  await expect(overview.locator(".coverage-wheel")).toBeVisible();
  await expect(overview.locator(".coverage-count")).toHaveText(/\d+ sur \d+/);
  const columns = await overview.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(isMobile ? 1 : 2);
  const tile = factors.locator(".dashboard-factor-tile").first();
  await expect(tile).toBeVisible();
  expect(await tile.evaluate(el => getComputedStyle(el).backgroundImage)).toContain("gradient");
  const factorLayout = await factors.locator(".dashboard-factor-list").first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  if (isMobile) expect(factorLayout).toBe(1);
  else expect(factorLayout).toBeGreaterThanOrEqual(2);
  await expect(page.getByRole("region", { name: "Limiteurs hiérarchisés" })).toBeVisible();
  await expect(page.locator(".compass-radar-stage").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({path: "playwright-report/cockpit-" + (isMobile ? "iphone" : "desktop") + ".png", fullPage: true, animations: "disabled"});
  await testInfo.attach("Cockpit – aperçu", {path: "playwright-report/cockpit-" + (isMobile ? "iphone" : "desktop") + ".png", contentType: "image/png"});
});

test("Cockpit : le dock mobile donne accès aux destinations secondaires et aux réglages", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Dock mobile uniquement");
  await page.addInitScript(() => {
    localStorage.setItem("theme_default_version", "bevel-v2");
    localStorage.setItem("theme", "cockpit");
  });
  await page.goto("/__e2e/mobile-nav");
  const dock = page.locator(".workspace-dock");
  await expect(dock).toBeVisible();
  await expect(dock.locator("button:visible")).toHaveCount(5);
  await page.getByRole("button", { name: "Plus" }).click();
  await expect(page.locator(".dock-destinations")).toBeVisible();
  await expect(page.locator(".dock-destinations").getByRole("button", { name: "Évolution" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Configuration" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Exporter un rapport" })).toBeVisible();
});
