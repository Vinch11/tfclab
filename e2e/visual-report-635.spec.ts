import {test,expect} from "@playwright/test";
import {mkdir} from "node:fs/promises";
test("Rapport imprimable Bêta : capturer les sections natives hors production",async({page})=>{
  test.setTimeout(90000);await mkdir("visual-audit",{recursive:true});
  await page.setViewportSize({width:840,height:1100});await page.emulateMedia({media:"print"});
  async function capture(name:string,loc:ReturnType<typeof page.locator>){
    await expect(loc).toBeVisible();
    const jpeg=await loc.screenshot({path:`visual-audit/${name}.jpg`,type:"jpeg",quality:75,animations:"disabled",scale:"css"});
    const base=jpeg.toString("base64");for(let i=0;i<base.length;i+=10000)console.log(`TFCL_VISUAL|${name}|${String(i/10000).padStart(3,"0")}|${base.slice(i,i+10000)}`);
  }
  async function firstView(name:string,id:string){
    await page.locator(id).waitFor();
    await page.evaluate(()=>window.scrollTo(0,0));
    const b=await page.screenshot({path:`visual-audit/${name}.jpg`,type:"jpeg",quality:75,animations:"disabled",scale:"css"});
    const base=b.toString("base64");for(let i=0;i<base.length;i+=10000)console.log(`TFCL_VISUAL|${name}|${String(i/10000).padStart(3,"0")}|${base.slice(i,i+10000)}`);
    const metrics=await page.locator(id).evaluate(el=>({height:el.scrollHeight,width:el.clientWidth,words:(el.textContent??"").trim().split(/\s+/).length,figures:el.querySelectorAll("figure").length,flow:el.querySelectorAll("[data-beta-gindex-input-flow]").length,sourceMapHeadings:Array.from(el.querySelectorAll("h4")).filter(x=>x.textContent?.includes("Carte des entrées du G-Index")).length}));
    console.log("TFCL_REPORT_SUMMARY|"+name+"|"+JSON.stringify(metrics));
  }
  await page.goto("/e2e/fixtures/beta-report-audit.html");await firstView("coach-missing-first","#beta-decision");await capture("coach-missing-gindex",page.locator("[data-beta-gindex-input-flow]").first());
  await page.goto("/e2e/fixtures/beta-report-audit.html?complete");await firstView("coach-complete-first","#beta-decision");await capture("coach-complete-visual",page.locator("#beta-decision figure").first());
  await page.goto("/e2e/fixtures/beta-report-audit.html?athlete");await firstView("athlete-missing-first","#beta-profil");
  await expect(page.locator("[data-beta-gindex-input-flow]")).toHaveCount(0);
});
