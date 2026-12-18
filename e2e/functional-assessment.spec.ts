import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Synthetic athlete; never reach the live assessment table during this test.
  await page.route("**/rest/v1/functional_assessments*", (route) => route.abort());
  await page.goto("/__e2e/functional-assessment");
  await expect(page.getByTestId("fa-wizard")).toBeVisible();
});

test("mobile: full-width pose navigation, ankle results and controls above the dock", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile-only interaction");
  await page.setViewportSize({ width: 390, height: 844 });
  const wizard = page.getByTestId("fa-wizard");
  const phase = page.getByRole("button", { name: "Arrivée", exact: true });
  await expect(phase).toBeVisible();
  await expect(wizard.getByTestId("fms-figure")).toHaveCount(1);
  await phase.tap();
  await expect(phase).toHaveAttribute("aria-pressed", "true");
  const photo = wizard.getByRole("img", { name: "Arrivée", exact: true });
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await wizard.getByRole("button", { name: "Agrandir : Arrivée" }).tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Schéma du protocole · placement et repères")).toBeVisible();
  await dialog.getByRole("button", { name: "Close", exact: true }).tap();
  await expect(dialog).toBeHidden();

  const actions = page.getByTestId("fa-step-actions");
  const dock = page.getByTestId("fa-mobile-dock");
  const a = await actions.boundingBox();
  const d = await dock.boundingBox();
  expect(a && d && a.y + a.height <= d.y + 1).toBe(true);

  await page.getByText("Lecture du résultat", { exact: true }).tap();
  await expect(page.getByText("Le genou dépasse la malléole interne du pied avant")).toBeVisible();
  await page.getByText("Lecture du résultat", { exact: true }).tap();
  const select = page.getByRole("combobox", { name: "Étape du bilan" });
  await expect(select).toHaveValue("4");
  await page.getByRole("button", { name: "Cheville gauche : vert" }).tap();
  await expect(page.getByRole("button", { name: "Cheville gauche : vert" })).toHaveAttribute("aria-pressed", "true");
  const targets = await page.getByRole("group", { name: "Cheville gauche" }).getByRole("button").evaluateAll((buttons) =>
    buttons.map((b) => ({ width: b.getBoundingClientRect().width, height: b.getBoundingClientRect().height })));
  expect(targets.every(({ width, height }) => width >= 44 && height >= 44)).toBe(true);
  await expect.poll(() => wizard.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});

test("narrow phone: every step remains in bounds and step selector navigates", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile-only interaction");
  await page.setViewportSize({ width: 320, height: 568 });
  const selector = page.getByRole("combobox", { name: "Étape du bilan" });
  for (const index of ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]) {
    await selector.selectOption(index);
    await expect(selector).toHaveValue(index);
    await expect.poll(() => page.getByTestId("fa-wizard").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    const previous = page.getByRole("button", { name: "Précédent", exact: true });
    const box = await previous.boundingBox();
    expect(box && box.width >= 44 && box.height >= 44).toBe(true);
  }
  await expect(page.getByRole("button", { name: "Terminer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Imprimer / PDF" })).toBeVisible();
});

test("desktop: both ankle poses remain visible side by side", async ({ page, isMobile }) => {
  test.skip(isMobile, "Desktop-only layout");
  const poses = page.getByTestId("fms-figure");
  await expect(poses).toHaveCount(2);
  await expect(poses.nth(1).getByRole("img", { name: "Arrivée" })).toBeVisible();
});

test("mobile: precise trunk and rotary photos with placement references", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile-only photo sequence");
  await page.setViewportSize({ width: 390, height: 844 });
  const selector = page.getByRole("combobox", { name: "Étape du bilan" });
  const wizard = page.getByTestId("fa-wizard");
  const next = wizard.getByRole("button", { name: "Illustration suivante" });
  const loaded = async (name: string) => {
    const photo = wizard.getByRole("img", { name, exact: true });
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  };
  await selector.selectOption("7");
  await loaded("Départ");
  await expect(wizard.getByRole("table").getByText("Clavicules")).toBeVisible();
  await wizard.getByRole("button", { name: "Agrandir : Départ" }).tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("img", { name: "Repères anatomiques de profil : haut du front, menton et clavicules" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close", exact: true }).tap();
  await next.tap();
  await loaded("Arrivée");
  await next.tap();
  await loaded("Dégagement");
  await selector.selectOption("8");
  await loaded("Départ");
  for (const pose of ["1 · Toucher la cheville", "2 · Extension", "Dégagement"]) {
    await next.tap();
    await loaded(pose);
  }
  await expect.poll(() => wizard.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});
