import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const goals=['bike_tt','5k','10k','half_marathon','marathon','ultra','70.3','ironman'];
const scenarios=['paired','planned','proxy','mismatch','missing'];
let states=0,errors=[],http=[];
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
  await page.goto(new URL('./compass_tte_durability_demo.html',import.meta.url).href);
  for(const goal of goals){
   await page.selectOption('#goal',goal);
   const disciplines=['70.3','ironman'].includes(goal)?['bike','run']:goal==='bike_tt'?['bike']:['run'];
   assert.deepEqual(await page.locator('#sport option').evaluateAll(els=>els.map(e=>e.value)),disciplines);
   for(const sport of disciplines){
    await page.selectOption('#sport',sport);
    const bike=sport==='bike',triRun=!bike&&['70.3','ironman'].includes(goal);
    for(const scenario of scenarios){
     await page.selectOption('#scenario',scenario);
     const val=id=>page.locator('#'+id).textContent();
     assert.equal(await val('tteValue'),scenario==='missing'?'—':(scenario==='planned'?'≥ ':'')+(bike?'50 min':'35 min'));
     assert.match(await val('tteStatus'),scenario==='missing'?/Non disponible/:scenario==='planned'?/Borne minimale/:/TTE observé/);
     assert.equal(await val('durValue'),scenario==='missing'||scenario==='mismatch'?'—':scenario==='proxy'?'9,1 %':bike?'10 %':'5 %');
     assert.match(await val('durStatus'),scenario==='missing'?/Non disponible/:scenario==='proxy'?/Proxy uniquement/:scenario==='mismatch'?/À revoir/:/Variation comparée/);
     assert.equal(await page.locator('#bars').isVisible(),scenario==='paired'||scenario==='planned');
     assert.equal(await val('ratioValue'),scenario==='missing'?'—':bike?'79,2 %':'84,7 %');
     assert.equal((await val('durQuestion')).includes('vélo'),triRun);
     assert.equal(await val('vlamaxValue'),'—');
     assert.match(await val('vlamaxStatus'),/Indéterminée/);
     assert.match(await val('vlamaxContext'),bike?/sprint vélo standardisé/:/spécifique à la course/);
     assert.equal(await page.locator('body').getAttribute('data-locked'),'true');
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`horizontal overflow: ${width} ${goal} ${sport} ${scenario}`);
     states++;
    }
   }
  }
  const links=await page.locator('a').evaluateAll(a=>a.map(x=>x.href));
  assert.ok(links.some(x=>x.endsWith('priority-acquisition-results.md')));
  assert.ok(links.some(x=>x.endsWith('evidence-register.md')));
  assert.ok(links.every(u=>u.startsWith('https://github.com/Vinch11/tfclab/blob/codex/historical-physiology-shadow-v1/docs/')));
  if(process.env.SCREENSHOT_PATH&&width===1280){
   await page.selectOption('#goal','bike_tt');await page.selectOption('#scenario','paired');
   await page.screenshot({path:process.env.SCREENSHOT_PATH,fullPage:true});
  }
  await page.close();
 }
 assert.equal(states,100);assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
 console.log(JSON.stringify({states,viewports:[390,1280],httpRequests:http.length,pageErrors:errors.length}));
}finally{await browser.close()}
