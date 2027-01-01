import {test, expect} from "@playwright/test";

// Browser-level exercise of the genuine persistence hook, no authenticated
// athlete, backend access, or snapshot save. All values and keys are synthetic.
test("Testing Day : les brouillons et les réponses tardives restent liés à l'athlète", async ({page}) => {
  await page.goto("/e2e/fixtures/testing-day-drafts.html");
  const form=page.getByRole("region",{name:"Testing Day fictif"});
  const athlete=form.getByLabel("Athlète fictif"),watts=form.getByLabel("Puissance fictive"),date=form.getByLabel("Date fictive");
  await expect(watts).toHaveValue("620");await expect(date).toHaveValue("2026-11-28");
  await form.getByRole("button",{name:"Début import fictif"}).click();
  await athlete.selectOption("tfcl-e2e-fictif-b");
  await expect(watts).toHaveValue("");await expect(date).toHaveValue("2026-12-31");
  await watts.fill("350");
  await form.getByRole("button",{name:"Fin import fictif"}).click();
  await expect(watts).toHaveValue("350");
  await athlete.selectOption("tfcl-e2e-fictif-a");
  await expect(watts).toHaveValue("620");await expect(date).toHaveValue("2026-11-28");
  await form.getByRole("button",{name:"Fin import fictif"}).click();
  await expect(watts).toHaveValue("620");
  await athlete.selectOption("tfcl-e2e-fictif-b");
  await expect(watts).toHaveValue("350");
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("tfcl-e2e-fictif-a")!).watts)).toBe("620");
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("tfcl-e2e-fictif-b")!).watts)).toBe("350");
});
