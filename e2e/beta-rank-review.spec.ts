import {test,expect} from "@playwright/test";

test("Bêta : nature de la lecture des rangs stables, sans reclassement ni débordement",async({page})=>{
  await page.goto("/e2e/fixtures/beta-rank-review.html");
  await expect(page.getByTestId("beta-priority-review")).toContainText("Écart arithmétique disponible");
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
