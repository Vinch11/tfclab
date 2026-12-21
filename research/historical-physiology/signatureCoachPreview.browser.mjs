/** Browser audit; requires Playwright and working Chromium. No remote browser or network. */
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {generateCases,VIEWS} from "./signatureCoachPreview.mjs";
const {chromium}=createRequire(import.meta.url)("playwright");
const file=process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:new URL("./signature_coach_preview.html",import.meta.url).href;
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
let checked=0;
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:"block"});
  const errors=[],network=[];
  await context.route(/^https?:\/\//,route=>{network.push(route.request().url());return route.abort();});
  const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));
  await page.goto(file);
  const cases=generateCases();
  for(const c of cases){
   await page.locator("#scenario").selectOption(c.id);
   for(const v of VIEWS){
    const button=page.locator(`[data-view="${v}"]`);await button.click();
    assert.equal(await button.getAttribute("aria-selected"),"true");
    const rows=await page.locator("[data-metric]").evaluateAll(els=>els.map(e=>({id:e.dataset.metric,state:e.dataset.state,
      value:e.dataset.value,action:e.dataset.action,count:e.dataset.count,formatted:e.querySelector("[data-primary]").textContent,
      actionLabel:e.querySelector("[data-action-label]").textContent,items:e.querySelectorAll("details li").length})));
    assert.deepEqual(rows,c.rows.map(r=>({id:r.id,state:r.state,value:r.value===null?"null":String(r.value),action:r.action,count:String(r.count),
      formatted:r.formatted,actionLabel:r.actionLabel,items:r.count})));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
    assert.equal(await page.locator("a[href],form,input,iframe").count(),0);
    assert.equal(await page.getByRole("tab").count(),4);
    if(c.id==="bike-short"&&v==="compass"){
      const details=page.locator('[data-metric="record_short_power_windows"] summary');await details.click();
      assert.equal(await page.locator('[data-metric="record_short_power_windows"] details').getAttribute("open"),"");
      if(process.env.PREVIEW_SCREENSHOT_DIR)await page.screenshot({path:resolve(process.env.PREVIEW_SCREENSHOT_DIR,`signature-preview-${width}.png`),fullPage:true});
    }
    checked++;
   }
  }
  await page.locator('[data-view="compass"]').focus();await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator('[data-view="testing"]').getAttribute("aria-selected"),"true");
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await context.close();
 }
 assert.equal(checked,48);console.log(JSON.stringify({checked,errors:0,network:0,widths:[390,1280]}));
}finally{await browser.close();}
