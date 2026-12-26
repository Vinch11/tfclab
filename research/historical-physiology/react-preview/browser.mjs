/** Test the isolated, built React harness with real Chromium or WebKit. */
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {generateCases,VIEWS} from "../signatureCoachPresentation.mjs";
const engines=createRequire(import.meta.url)("playwright");
const engine=process.env.PREVIEW_ENGINE??"chromium";
assert.ok(["chromium","webkit"].includes(engine));
const url=new URL(process.env.PREVIEW_URL??"http://127.0.0.1:4175/");
assert.ok(url.hostname==="127.0.0.1"&&url.protocol==="http:","Local build only");
const browser=await engines[engine].launch({headless:true,...(engine==="chromium"&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
let checked=0,fontBlocks=0;
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:"block"});
  const errors=[],unexpected=[];
  await context.route("**/*",route=>{
   const target=new URL(route.request().url());
   if(target.origin===url.origin)return route.continue();
   if(target.hostname==="fonts.googleapis.com"||target.hostname==="fonts.gstatic.com")fontBlocks++;
   else unexpected.push(target.origin);
   return route.abort();
  });
  const page=await context.newPage();page.on("pageerror",error=>errors.push(String(error)));
  await page.goto(url.href);await page.locator("html.bevel").waitFor();
  for(const c of generateCases()){
   await page.locator("#scenario").selectOption(c.id);
   for(const v of VIEWS){
    const tab=page.locator(`[data-view="${v}"]`);await tab.click();
    assert.equal(await tab.getAttribute("aria-selected"),"true");
    const panel=page.getByRole("tabpanel");
    const rows=await panel.locator("[data-metric]").evaluateAll(els=>els.map(e=>({id:e.dataset.metric,state:e.dataset.state,
      value:e.dataset.value,action:e.dataset.action,count:e.dataset.count,formatted:e.querySelector("[data-primary]").textContent,
      actionLabel:e.querySelector("[data-action-label]").textContent,items:e.querySelectorAll("details li").length,
      review:[...e.querySelectorAll("[data-review-label]")].map(x=>x.textContent)})));
    const expected=[...c.rows].sort((a,b)=>a.id==="g_index"?-1:b.id==="g_index"?1:0).map(r=>({id:r.id,state:r.state,value:r.value===null?"null":String(r.value),action:r.action,count:String(r.count),formatted:r.formatted,actionLabel:r.actionLabel,items:r.count,review:r.reviewLabels??[]}));
    assert.deepEqual(rows,expected);
    assert.equal(await panel.locator("details[open]").count(),v==="briefLocal"?c.rows.filter(r=>r.count>0).length:0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(await panel.locator("[data-metric]").evaluateAll(els=>els.some(e=>e.scrollWidth>e.clientWidth+1)),false,"Card overflow");
    assert.ok(await page.getByRole("tab").evaluateAll(els=>els.every(e=>e.getBoundingClientRect().height>=44)),"44 px touch targets");
    assert.ok((await page.locator("#scenario").boundingBox()).height>=44);
    assert.equal(await page.locator("a[href],form,input,iframe").count(),0);
    assert.equal(await page.getByRole("tab").count(),4);
    if(c.id==="bike-short"&&v==="compass"){
      const details=panel.locator('[data-metric="record_short_power_windows"] summary');
      await details.click();assert.equal(await panel.locator('[data-metric="record_short_power_windows"] details').getAttribute("open"),"");
      if(process.env.PREVIEW_SCREENSHOT_DIR)await page.screenshot({path:resolve(process.env.PREVIEW_SCREENSHOT_DIR,`signature-react-${engine}-${width}.png`),fullPage:true});
      await details.click();
    }
    checked++;
   }
  }
  await page.locator('[data-view="compass"]').focus();await page.keyboard.press("ArrowRight");
  await page.locator('[data-view="testing"][aria-selected="true"]').waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  // ThemeProvider is the only allowed storage writer in this synthetic harness.
  const stored=await page.evaluate(()=>Object.keys(localStorage).sort());
  assert.deepEqual(stored,["theme","theme_default_version"]);
  await context.close();
 }
 assert.equal(checked,48);
 console.log(JSON.stringify({engine,version:browser.version(),checked,errors:0,unexpectedNetwork:0,blockedFontRequests:fontBlocks,widths:[390,1280]}));
}finally{await browser.close();}
