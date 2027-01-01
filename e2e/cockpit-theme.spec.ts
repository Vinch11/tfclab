import { test, expect } from "@playwright/test";

test("Cockpit applique sa palette au dashboard et conserve les données", async ({ page, isMobile }, testInfo) => {
  // Includes multiple real touches, two sport changes and full-page image capture on WebKit.
  test.setTimeout(75_000);
  await page.addInitScript(() => {
    localStorage.setItem("theme_default_version", "bevel-v2");
    localStorage.setItem("theme", "cockpit");
  });
  await page.goto("/__e2e/dashboard-profile");
  await expect(page.locator("html")).toHaveClass(/cockpit/);
  const factors = page.getByRole("region", { name: "État des facteurs face aux repères" });
  await expect(factors).toBeVisible({ timeout: 15_000 });
  await expect(factors).toContainText("Puissance critique (CP)");
  await expect(factors).toContainText("Vitesse critique (CS)");
  const palette = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return { background: style.getPropertyValue("--background").trim(), primary: style.getPropertyValue("--primary").trim(), scheme: style.colorScheme };
  });
  expect(palette).toEqual({ background: "219 22% 7%", primary: "211 88% 78%", scheme: "dark" });
  const overview = page.getByRole("region", { name: "Cockpit de performance" });
  await expect(overview).toBeVisible();
  await expect(overview.getByRole("link", { name: /Levier et décision du Compass/ })).toBeVisible();
  await expect(overview.locator(".cockpit-orbit")).toBeVisible();
  await expect(overview.locator(".cockpit-ring-value-text strong")).toHaveText(/\d+\/\d+/);
  const columns = await overview.locator(".cockpit-instrument-grid").evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(isMobile ? 1 : 3);
  const metricStrip = overview.locator(".cockpit-metric-strip");
  await expect(metricStrip).toContainText("Seuil / poids");
  await expect(metricStrip).toContainText("3,62");
  // Capture the initial screen before the interaction sequence as a visual checkpoint.
  await page.screenshot({ path: "playwright-report/cockpit-first-" + (isMobile ? "iphone" : "desktop") + ".png", animations: "disabled" });
  const hero = overview.getByRole("region", { name: "Compass comparé" });
  await expect(hero.locator(".cockpit-metric-strip")).toBeVisible();
  const vo2 = metricStrip.getByRole("button", { name: /VO₂max.*Détail/ });
  await vo2.click();
  await expect(vo2).toHaveAttribute("aria-expanded", "true");
  await expect(hero.locator(".cockpit-metric-detail")).toContainText("50 ml/kg/min");
  await expect(hero.locator(".cockpit-metric-detail")).toContainText("Repère TFCL");
  await hero.getByRole("button", { name: "Fermer le détail de l’indicateur" }).click();
  await expect(vo2).toHaveAttribute("aria-expanded", "false");
  await expect(hero.locator(".cockpit-metric-detail")).toBeHidden();
  await expect(vo2).toBeFocused();
  const optics = await hero.evaluate(el => {
    const css = getComputedStyle(el);
    return { blur: css.backdropFilter || css.getPropertyValue("-webkit-backdrop-filter"), background: css.backgroundColor, edge: getComputedStyle(el, "::after").backgroundImage };
  });
  const nestedBlur = await metricStrip.locator(".cockpit-glass").first().evaluate(el => getComputedStyle(el).backdropFilter || getComputedStyle(el).getPropertyValue("-webkit-backdrop-filter"));
  expect(nestedBlur).toBe("none");
  expect(optics.blur).toContain("blur(");
  expect(optics.background).toMatch(/rgba\(/);
  expect(optics.edge).toContain("linear-gradient");
  await expect(overview.locator(".cockpit-ring-major-ticks")).toHaveCount(1);
  await expect(overview.locator(".cockpit-ring-tip")).toHaveCount(1);
  await expect(overview.getByRole("region", { name: "Durabilité Vélo" })).toContainText("-8,2");
  await expect(overview.getByRole("region", { name: "Compass comparé" })).toBeVisible();
  await overview.getByRole("button", { name: "Course", exact: true }).click();
  await expect(metricStrip).toContainText("VMA");
  await expect(metricStrip).toContainText("14,2");
  const vma = metricStrip.getByRole("button", { name: /VMA.*14,2.*Détail/ });
  await vma.click();
  await expect(hero.locator(".cockpit-metric-detail")).toBeVisible();
  await expect(vma).toHaveAttribute("aria-expanded", "true");
  await metricStrip.locator('[data-metric="csvma"]').click();
  await expect(hero.getByTestId("compass-csvma-position")).toBeVisible();
  await expect(vma).toHaveAttribute("aria-expanded", "false");
  await expect(overview.getByRole("region", { name: "Durabilité Course" })).toContainText("Pas encore de mesure exploitable");
  await overview.getByRole("button", { name: "Vélo", exact: true }).click();
  await expect(hero.locator(".cockpit-metric-detail")).toBeHidden();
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

test("Cockpit : la palette mémorisée est appliquée avant le chargement de l'application",async({page})=>{
  test.setTimeout(60_000);
  await page.addInitScript(()=>{
    localStorage.setItem("theme_default_version","bevel-v2");
    localStorage.setItem("theme","cockpit");
  });
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  let pending=false;
  await page.route("**/src/App.tsx*",async route=>{pending=true;await gate;await route.continue();});
  try{
    await page.goto("/__e2e/dashboard-profile",{waitUntil:"commit"});
    await expect.poll(()=>pending,{timeout:15000}).toBe(true);
    await expect(page.locator("html")).toHaveClass(/cockpit/);
    await expect(page.locator("html")).toHaveClass(/dark/);
    // App has not loaded: no dashboard nor user data is necessary to restore the palette.
    await expect(page.getByRole("region",{name:"Cockpit de performance"})).toHaveCount(0);
  }finally{release();}
  await expect(page.getByRole("region",{name:"Cockpit de performance"})).toBeVisible({timeout:15000});
});
