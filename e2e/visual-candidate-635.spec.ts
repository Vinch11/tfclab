import {test, expect} from "@playwright/test";
import {mkdir} from "node:fs/promises";
test("Capture hors production du candidat 635 sur profil fictif", async ({page})=>{
  test.setTimeout(90000);
  await mkdir("visual-audit", {recursive:true});
  async function capture(name:string, id:string) {
    const loc=page.getByTestId(id);
    await expect(loc).toBeVisible();
    const jpeg=await loc.screenshot({path:`visual-audit/${name}.jpg`,type:"jpeg",quality:72,animations:"disabled",scale:"css"});
    const base=jpeg.toString("base64");
    for(let i=0;i<base.length;i+=10000)console.log(`TFCL_VISUAL|${name}|${String(i/10000).padStart(3,"0")}|${base.slice(i,i+10000)}`);
  }
  await page.setViewportSize({width:390,height:844});
  await page.goto("/e2e/fixtures/beta-rank-review.html?legacy");
  await capture("mobile-reperes", "beta-fit-reference-ftpkg");
  const bike=page.getByTestId("beta-visual-bike").getByTestId("beta-gindex-input-flow");
  await expect(bike).toBeVisible();
  const g=await bike.screenshot({path:"visual-audit/mobile-gindex.jpg",type:"jpeg",quality:72,animations:"disabled",scale:"css"});
  const gs=g.toString("base64");for(let i=0;i<gs.length;i+=10000)console.log(`TFCL_VISUAL|mobile-gindex|${String(i/10000).padStart(3,"0")}|${gs.slice(i,i+10000)}`);
  await page.setViewportSize({width:1200,height:850});
  await page.goto("/e2e/fixtures/beta-rank-review.html?bikeProof=high");
  await capture("desktop-capacites", "beta-headline-metrics");
  const visual=page.getByTestId("beta-visual-bike");
  const pair=visual.getByTestId("beta-visual-pair").filter({hasText:"Puissance 30 s / FTP"});
  await expect(pair).toBeVisible();
  const chart=await pair.screenshot({path:"visual-audit/desktop-comparaison.jpg",type:"jpeg",quality:72,animations:"disabled",scale:"css"});
  const cs=chart.toString("base64");for(let i=0;i<cs.length;i+=10000)console.log(`TFCL_VISUAL|desktop-comparaison|${String(i/10000).padStart(3,"0")}|${cs.slice(i,i+10000)}`);
});
