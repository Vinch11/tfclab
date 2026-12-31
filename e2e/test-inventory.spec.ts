import {test,expect} from "@playwright/test";

test("Historique : dates d'effort, disciplines séparées et archive accessible sans faux gain de confiance",async({page})=>{
  await page.goto("/e2e/fixtures/test-inventory.html");
  const history=page.getByTestId("test-history");
  const series=history.getByTestId("test-history-series");
  await expect(series).toHaveCount(3);
  const bike=series.filter({hasText:"Vélo · Durées · autres fiches"});
  await expect(bike.getByTestId("test-history-point")).toHaveCount(2);
  await expect(bike.getByTestId("test-history-point").nth(0)).toContainText("02/12/2026");
  await expect(bike.getByTestId("test-history-point").nth(1)).toContainText("19/12/2026");
  await expect(history).not.toContainText("38 min");
  for(const card of await series.all())expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  await history.getByRole("button",{name:"Voir les fiches enregistrées"}).click();
  const inventory=page.getByTestId("test-inventory");
  const archive=inventory.getByTestId("test-inventory-row").filter({hasText:"Fiche archive"});
  await expect(archive).toContainText("38 min");
  await expect(archive).toContainText("Date d’effort déclarée : Non documentée");
  await expect(inventory).not.toContainText(/Boost de confiance|TTE calibré|Excellent/);
  expect(await inventory.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});
