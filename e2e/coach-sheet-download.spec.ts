import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const fixture = "/e2e/fixtures/coach-sheet.html";

test("downloads the prepared PDF and refreshes it when the coach changes the form", async ({ page }) => {
  await page.goto(fixture);
  const link = page.getByRole("link", { name: "Télécharger la fiche PDF" });
  await expect(link).toHaveAttribute("download", "TFCL_Fiche_coach_Test_S1-S1.pdf");
  const original = await link.getAttribute("href");
  await page.getByLabel("Nom sur le PDF").fill("Test modifié");
  await expect(link).toHaveAttribute("download", "TFCL_Fiche_coach_Test_modifie_S1-S1.pdf");
  await expect(link).not.toHaveAttribute("href", original!);
  const downloadEvent = page.waitForEvent("download");
  await link.click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("TFCL_Fiche_coach_Test_modifie_S1-S1.pdf");
  const path = await download.path();
  expect((await readFile(path!)).subarray(0, 5).toString()).toBe("%PDF-");
});

test("provides an openable PDF in a preview that disallows downloads", async ({ page }) => {
  await page.goto(fixture);
  await page.setContent('<iframe title="Aperçu" sandbox="allow-scripts allow-same-origin allow-popups" src="' + fixture + '"></iframe>');
  const preview = page.frameLocator("iframe");
  const open = preview.getByRole("link", { name: "Ouvrir le PDF" });
  await expect(open).toHaveAttribute("target", "_blank");
  await expect(preview.getByRole("link", { name: "Ouvrir TFCL hors de l’aperçu" })).toHaveAttribute("href", /\/e2e\/fixtures\/coach-sheet\.html$/);
  const signature = await open.evaluate(async (a) => {
    const blob = await (await fetch((a as HTMLAnchorElement).href)).blob();
    return [blob.type, await blob.slice(0, 5).text()];
  });
  expect(signature).toEqual(["application/pdf", "%PDF-"]);
});
