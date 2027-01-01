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
  const goalFit=page.getByTestId("goal-fit-tte-bike");
  await expect(goalFit).toContainText("Repère descriptif");
  await expect(goalFit).toContainText("42 min");
  await expect(goalFit).toContainText("table historique TFCL non calibrée");
  await expect(goalFit).not.toContainText("Écart arithmétique");
  await expect(goalFit.getByRole("img")).toHaveCount(0);
  // The goal-fit details live within the collapsed technical chapter.
  await page.getByTestId("beta-deep-reading").locator(":scope > summary").click();
  await goalFit.locator(":scope > summary").click();
  await expect(goalFit.getByText(/sans écart calibré ni durée cible imposée/)).toBeVisible();
  const ranks=page.getByTestId("dossier-beta-rank-stable");
  await expect(ranks.nth(0)).toContainText("Rang 1");
  await expect(ranks.nth(1)).toContainText("Rang 2");
  expect(await summary.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("Goal Fit : matrice des limites accessible à la demande, sans confondre absence de preuve et limite de méthode",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html");
  const matrix=page.getByTestId("beta-fit-obstacle-matrix");
  await expect(matrix).toBeHidden();
  await page.getByTestId("beta-fit-obstacle-disclosure").locator("summary").first().click();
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
  const section=page.getByTestId("beta-visual-bike");
  const card=section.getByTestId("beta-tier-boundary");
  await expect(card).toBeHidden();
  await section.getByTestId("beta-gindex-technical-disclosure").locator("summary").first().click();
  await expect(card).toBeVisible();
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
  const stable=card.getByTestId("beta-stable-target-ftpkg");
  await expect(stable).toContainText("Cible du Brief Stable · unité non transmise");
  await expect(stable).toContainText("3,7");
  await expect(stable).toContainText("aucune différence calculée entre eux");
  await expect(card.getByRole("img")).toHaveCount(0);
  await page.setViewportSize({width:390,height:844});
  expect(await stable.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  await expect(page.getByTestId("beta-fit-reference-cards")).toContainText("ne remplace pas la cible du Brief Stable");
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("Bêta : les capacités clés et leurs statuts sont accessibles dès le premier écran",async({page})=>{
  for(const viewport of [{width:1180,height:820},{width:390,height:844}]){
    await page.setViewportSize(viewport);
    await page.goto("/e2e/fixtures/beta-rank-review.html?legacy");
    const metrics=page.getByTestId("beta-headline-metrics");
    await expect(metrics).toBeVisible();
    await expect(metrics.getByTestId("beta-headline-bike")).toContainText("240 W");
    await expect(metrics.getByTestId("beta-headline-run")).toContainText("15 km/h");
    await expect(metrics.getByTestId("beta-headline-swim")).toContainText(/—|Indéterminé/);
    await expect(page.getByTestId("beta-fit-obstacle-matrix")).toBeHidden();
    const bounds=await metrics.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(viewport.height);
    expect(await metrics.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
    await metrics.getByTestId("beta-headline-bike").locator("summary").click();
    await expect(metrics.getByTestId("beta-headline-bike")).toHaveAttribute("open","");
  }
});

test("Bike Day : proposition de seuil séparée de la référence et P20 conservé",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html?bikeCandidate");
  const card=page.getByTestId("beta-bike-threshold-review");
  await expect(card).toBeVisible();
  for(const value of ["280 W","270 W","250 W","241 W","256,5 W","non adoptée"])await expect(card).toContainText(value);
  await expect(page.getByTestId("beta-headline-bike")).toContainText("270 W");
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("Bike Day : P20 maximal déclaré en alternative, sans réétiqueter une ancienne CP candidate",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html?bikeP20");
  const card=page.getByTestId("beta-bike-threshold-review");
  await expect(card).toBeVisible();
  for(const value of ["280 W","270 W","257 W","256,5 W","Effort maximal mesuré déclaré","non adoptée"])await expect(card).toContainText(value);
  await expect(card).not.toContainText("CP en attente");
  await expect(card).not.toContainText("250 W");
  await expect(page.getByTestId("beta-headline-bike")).toContainText("270 W");
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("Bêta : deux dossiers fictifs de même FTP, preuves versionnées et lectures G-Index distinctes sans nouveau rang",async({page})=>{
  test.setTimeout(60000);
  const values:string[]=[];
  for(const [kind,p30,p60] of [["low","550 W","420 W"],["high","760 W","500 W"]]){
    await page.goto("/e2e/fixtures/beta-rank-review.html?bikeProof="+kind);
    await page.getByTestId("beta-deep-reading").locator("summary").first().click();
    const bike=page.getByTestId("dossier-beta-bike"),g=bike.getByTestId("beta-gindex");
    await expect(g).toBeVisible();
    await expect(g).toHaveAttribute("data-status",/piste|caracteristique/);
    await expect(g).toContainText("Rang : aucun");
    await expect(g.getByTestId("beta-gindex-value")).toHaveText(/\d/);
    values.push((await g.getByTestId("beta-gindex-value").innerText()).trim());
    await expect(page.getByTestId("beta-headline-bike")).toContainText("270 W");
    const visual=page.getByTestId("beta-visual-bike");
    const short30=visual.getByTestId("beta-visual-pair").filter({hasText:"Puissance 30 s / FTP"});
    const short60=visual.getByTestId("beta-visual-pair").filter({hasText:"Puissance 60 s / FTP"});
    await expect(short30).toContainText(p30);await expect(short60).toContainText(p60);
    await expect(page.getByTestId("goal-fit-ftpkg")).toContainText("3,6 W/kg");
    expect(await visual.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
    const source=visual.getByTestId("beta-source-map");
    await source.locator("summary").first().click();
    await expect(source.locator('[data-evidence="retained"]')).toHaveCount(5);
    expect(await source.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  }
  expect(values[0]).not.toBe(values[1]);
});

test("G-Index : flux d’entrées réel lisible même si le calcul est indéterminé",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/e2e/fixtures/beta-rank-review.html?legacy");
  const bike=page.getByTestId("beta-visual-bike").getByTestId("beta-gindex-input-flow");
  await expect(bike).toContainText("240 W");
  await expect(bike).toContainText("Puissance 30 s");
  await expect(bike).toContainText("Puissance 5 min");
  await expect(bike.getByText("Indéterminé",{exact:true})).toHaveCount(1);
  await expect(bike.locator("[data-evidence=absent]")).toHaveCount(2);
  await expect(bike).toContainText("pas des tests à imposer");
  expect(await bike.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  const run=page.getByTestId("beta-visual-run").getByTestId("beta-gindex-input-flow");
  await expect(run.getByTestId("beta-gindex-method-limit")).toContainText("refaire un test ne corrige pas");
  await expect(page.getByTestId("beta-visual-swim").getByTestId("beta-gindex-input-flow")).toHaveCount(0);
});
