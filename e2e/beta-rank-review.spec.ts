import {test,expect} from "@playwright/test";

test("Bêta : nature de la lecture des rangs stables, sans reclassement ni débordement",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html");
  await expect(page.getByTestId("beta-priority-review")).toContainText("Écart arithmétique disponible");
  const demand=page.getByTestId("beta-race-demand");
  await expect(demand).toContainText("10 h 00 min 00 s");
  await expect(demand.getByTestId("beta-race-splits")).toContainText("Temps non attribué");
  await expect(demand).toContainText("210 W");
  await expect(demand).toContainText("5′13″/km");
  expect(await demand.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  const ladder=page.getByTestId("dossier-beta-hierarchy");
  const ranks=ladder.getByTestId("dossier-beta-rank-stable");
  await expect(ranks).toHaveCount(4);
  for(const [i,state] of ["comparaison","distinct","descriptif","non_couvert"].entries()){
    await expect(ranks.nth(i)).toContainText("Rang "+(i+1));
    await expect(ranks.nth(i).getByTestId("beta-rank-review")).toHaveAttribute("data-review-state",state);
  }
  await expect(ranks.nth(0)).toContainText("3,38 W/kg");
  await expect(ranks.nth(1)).toContainText("Pas d’équivalence");
  await expect(ranks.nth(2)).toContainText("38 min");
  expect(await ladder.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  for(const row of await ranks.all())expect(await row.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("Bêta : chrono route comparé sur la même distance, sans débordement",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html?road");
  const demand=page.getByTestId("beta-race-demand");
  await expect(demand).toContainText("4′10″/km");
  await expect(demand).toContainText("6 min 00 s plus rapide");
  await expect(demand.getByTestId("beta-road-chrono-bars")).toContainText("1 h 34 min 00 s");
  await expect(demand.getByTestId("beta-race-splits")).toHaveCount(0);
  expect(await demand.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  const family=page.locator('[data-origin-kind="track_6min"]');
  await expect(family).toContainText("1800 m / 6 min");
  await expect(family).toContainText("VO₂max du bilan");
  await expect(family).toContainText("Allure cible / VMA");
  expect(await family.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});


test("Bêta : FTP et W′ sont reliées au même ajustement CP confirmé",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html?cp");
  const family=page.locator('[data-origin-kind="cp_fit"]');
  await expect(family).toContainText("Ajustement CP commun");
  await expect(family).toContainText("270 W");
  await expect(family).toContainText("W′");
  await expect(family).toContainText("FTP / masse");
  expect(await family.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  const ranks=page.getByTestId("dossier-beta-rank-stable");
  await expect(ranks).toHaveCount(2);
  await expect(ranks.nth(0)).toContainText("Rang 1");
  await expect(ranks.nth(1)).toContainText("Rang 2");
  await expect(ranks.nth(0)).toContainText("même ajustement CP");
  await expect(ranks.nth(1)).toContainText("même ajustement CP");
});

test("Bêta : bornes de tenue distinctes, aucun reclassement ou débordement",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html?hold");
  const card=page.getByTestId("beta-hold-evidence");
  await expect(card).toContainText("≥ 40 min");
  await expect(card).toContainText("≤ 55 min");
  await expect(card).toContainText("Ni TTE mesurée");
  const ranks=page.getByTestId("dossier-beta-rank-stable");
  await expect(ranks).toHaveCount(2);
  await expect(ranks.nth(0)).toContainText("Rang 1");
  await expect(ranks.nth(0)).toContainText("≥ 40 min");
  await expect(ranks.nth(1)).toContainText("Rang 2");
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("Bêta : fiche TTE manuelle documentée, pas de TTE certifiée ni de jauge artificielle",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html?manual");
  const summary=page.getByTestId("beta-visual-bike");
  await expect(summary).toContainText("42 min");
  await expect(summary).toContainText("épuisement déclaré");
  const row=page.getByTestId("dossier-beta-bike").getByTestId("beta-axis-tte");
  await expect(row).toContainText("42 min");
  await expect(row).toContainText("épuisement déclaré");
  await expect(row.getByRole("img")).toHaveCount(0);
  await expect(page.getByTestId("goal-fit-tte-bike")).toContainText("Non évalué");
  const ranks=page.getByTestId("dossier-beta-rank-stable");
  await expect(ranks.nth(0)).toContainText("Rang 1");
  await expect(ranks.nth(1)).toContainText("Rang 2");
  expect(await summary.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("Goal Fit : matrice des limites visible, sans confondre absence de preuve et limite de méthode",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html");
  const matrix=page.getByTestId("beta-fit-obstacle-matrix");
  await expect(matrix).toBeVisible();
  const ftp=matrix.getByTestId("beta-fit-obstacle-ftpkg");
  await expect(ftp).toContainText("3,38 W/kg");
  await expect(ftp.locator('[data-obstacle-kind="evidence"]')).toHaveAttribute("data-present","false");
  const vma=matrix.getByTestId("beta-fit-obstacle-vma");
  await expect(vma.locator('[data-obstacle-kind="method"]')).toHaveAttribute("data-present","true");
  await expect(vma.locator('[data-obstacle-kind="evidence"]')).toHaveAttribute("data-present","true");
  await vma.locator("summary").click();
  await expect(vma).toContainText("Pas de repère VMA routier transféré");
  await expect(vma).toContainText("VMA non établie");
  expect(await matrix.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});


test("G-Index vélo : comparaison suspendue au changement de pondération, test numérique distinct du bilan",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html?tier");
  const card=page.getByTestId("beta-visual-bike").getByTestId("beta-tier-boundary");
  await expect(card).toContainText("Sortie du bilan");
  await expect(card).toContainText("0,51");
  await expect(card).toContainText("Test numérique (non mesuré)");
  await expect(card).toContainText("0,46");
  await expect(card).toContainText("295 W");
  await expect(card).toContainText("294 W");
  const reading=page.getByTestId("dossier-beta-bike").getByTestId("beta-gindex");
  await expect(reading).toHaveAttribute("data-status","garde_fou");
  await expect(reading.getByTestId("beta-gindex-comparison")).toContainText("Aucun repère directionnel");
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("Goal Fit : bilan et repère historique sont visibles sans jauge quand la preuve manque",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html?legacy");
  const card=page.getByTestId("beta-fit-reference-ftpkg");
  await expect(card).toContainText("3 W/kg");
  await expect(card).toContainText("Repère Goal Fit");
  await expect(card).toContainText("table historique TFCL par ambition, non calibrée");
  await expect(card).toContainText("Non évalué");
  await expect(card.getByRole("img")).toHaveCount(0);
  await expect(page.getByTestId("beta-fit-reference-cards")).toContainText("ne remplace pas la cible du Brief Stable");
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});
