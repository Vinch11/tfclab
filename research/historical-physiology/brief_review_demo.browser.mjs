import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {buildBriefReview,makeDemo,goals,sportsFor,SCENARIOS,EXTERNAL_PREVIEW} from './briefCoachReview.mjs';
import {projectTteDurability} from './tteDurabilityProjection.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
let states=0,errors=[],http=[];
const fmt=x=>new Intl.NumberFormat('fr-BE',{maximumFractionDigits:1}).format(x);
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
  await page.goto(new URL('./brief_review_demo.html',import.meta.url).href);
  for(const g of goals){
   await page.selectOption('#goal',g);
   assert.deepEqual(await page.locator('#sport option').evaluateAll(a=>a.map(x=>x.value)),sportsFor(g));
   for(const s of sportsFor(g)){
    await page.selectOption('#sport',s);
    for(const c of SCENARIOS){
     await page.selectOption('#scenario',c);
     for(const v of ['pending','noted']){
      await page.selectOption('#review',v);
      const f=makeDemo(g,s,c,v),p=projectTteDurability(f),o=buildBriefReview(f);
      assert.deepEqual(await page.locator('#rank li').evaluateAll(a=>a.map(x=>x.dataset.axis)),f.baseline.order);
      for(const [a,id] of [['tte','tte'],['durability','dur']]){
       const x=p.axes[a];
       assert.equal(await page.locator('#'+id+'Status').getAttribute('data-status'),x.status);
       assert.equal(await page.locator('#'+id+'Value').textContent(),x.value===null?'—':(x.status==='lower_bound'?'≥ ':'')+fmt(x.value)+' '+x.unit);
       assert.equal(await page.locator('#'+id+'Sources').textContent(),o.hypotheses[a].sources.length?o.hypotheses[a].sources.map(y=>y.ref+' ('+y.date+')').join(' · '):'Aucune pièce admissible dans cet exemple.');
      }
      assert.equal(await page.locator('#external').textContent(),EXTERNAL_PREVIEW);
      const evidence=await page.locator('#realContract').textContent();
      assert.match(evidence,/5\/5 chemins transmettent le texte/);
      assert.match(evidence,/100\/100 cas séparés.*100\/100 avec un ordre fourni non vide/);
      assert.equal(await page.locator('body').getAttribute('data-locked'),'true');
      assert.match(await page.locator('#reviewState').textContent(),v==='noted'?/Rien n’est autorisé/:/aucune autorisation/);
      assert.equal(await page.locator('#context').textContent(),p.context==='post_bike'?'CAP après vélo':'même discipline');
      assert.equal(await page.locator('button, form, [contenteditable=true]').count(),0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow');
      states++;
     }
    }
   }
  }
  if(width===1280&&process.env.SCREENSHOT_PATH){
   await page.selectOption('#goal','70.3');await page.selectOption('#sport','run');await page.selectOption('#scenario','planned');await page.selectOption('#review','noted');
   await page.screenshot({path:process.env.SCREENSHOT_PATH,fullPage:true});
  }
  await page.close();
 }
 assert.equal(states,200);assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
 console.log(JSON.stringify({states,widths:[390,1280],httpRequests:http.length,pageErrors:errors.length}));
}finally{await browser.close();}
