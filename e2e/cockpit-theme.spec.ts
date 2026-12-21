import { test, expect } from "@playwright/test";

test("Cockpit applique sa palette au dashboard et conserve les données", async ({ page }) => {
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
  expect(palette).toEqual({ background: "216 36% 10%", primary: "215 100% 77%", scheme: "dark" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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
