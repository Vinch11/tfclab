import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {coachPreviewTheme} from "./signatureCoachPreviewTheme.mjs";
import {runInNewContext} from "node:vm";
import {buildSignatureShortPowerReview as build} from "./signatureShortPowerReview.mjs";
import {previewFixtures} from "./signatureCoachPreviewFixtures.mjs";
import {generateCases,projectCoachPreview,renderCoachPreview,VIEWS} from "./signatureCoachPreview.mjs";

const fixtures=previewFixtures(),cases=generateCases();
const metric=(c,id)=>c.rows.find(x=>x.id===id);
test("all six canonical projections are identical by reference and exact by row",()=>{
 for(const [i,f] of fixtures.entries()){
  const y=build(f.input),p=y.profile;
  assert.equal(y.views.compass,p);assert.equal(y.views.testing,p);assert.equal(y.views.briefLocal,p);assert.equal(y.views.hierarchy.profile,p);
  assert.equal(cases[i].rows.length,p.metrics.length);
  for(const [j,m] of p.metrics.entries()){
   const r=cases[i].rows[j];
   assert.deepEqual([r.id,r.state,r.value,r.action,r.count],[m.id,m.state,m.displayValue,m.testingAction,m.observations.length]);
   if(m.displayValue===null)assert.equal(r.formatted,"—");
   assert.equal(m.validity,"not_admitted");assert.equal(m.testingWaived,false);
  }
 }
});
test("scenario-specific semantics, values and separate contexts",()=>{
 const [run,conflict,short,duration,swim,tri]=cases;
 assert.ok(Math.abs(metric(run,"cs_vma").value-85)<1e-8);
 assert.equal(metric(run,"asr").value,11);
 assert.match(metric(run,"g_index").reviewLabels[0],/Réserve mécanique ASR\/APR disponible/);
 assert.equal(metric(run,"objective_run_course_time").value,2450);assert.match(metric(run,"objective_run_course_time").observations[0],/Piste extérieure.*Chrono électronique/);
 assert.equal(metric(conflict,"critical_speed").state,"conflicting");assert.equal(metric(conflict,"critical_speed").value,null);
 assert.equal(metric(conflict,"vma").action,"verify_access");
 assert.equal(metric(conflict,"objective_run_course_time").value,null);assert.ok(metric(conflict,"objective_run_course_time").reviewLabels.includes("Date de la source inconnue"));assert.ok(metric(conflict,"objective_run_course_time").reviewLabels.includes("Méthode de chronométrage non vérifiée"));
 assert.equal(metric(short,"mpp").sprintConditionLabel,"Sprint après fatigue : pas une référence à frais");
 assert.ok(metric(short,"mpp").reviewLabels.includes("Valeur imputée : pas une mesure de sprint"));
 assert.ok(metric(short,"mpp").reviewLabels.includes("Charge, départ, durée ou fenêtre du pic à documenter"));
 assert.equal(metric(short,"mpp").value,null);assert.equal(metric(short,"mpp").action,"review_source");
 assert.equal(metric(short,"record_short_power_windows").count,10);assert.equal(metric(short,"record_short_power_windows").value,null);
 assert.deepEqual(short.shortGroups.map(g=>g.groups.length),[1,2]);assert.match(metric(short,"record_short_power_windows").observations[0],/pas une MPP/);
 assert.equal(metric(duration,"cp_pma").value,75);assert.equal(metric(duration,"tte").value,null);
 assert.equal(metric(duration,"tte").state,"lower_bound");assert.match(metric(duration,"tte").observations[0],/^Au moins 35 min/);
 assert.equal(metric(duration,"durability").state,"proxy_only");assert.equal(metric(duration,"durability").value,null);
 assert.match(metric(duration,"durability").observations[0],/proxy, pas une mesure de durabilité/);
 assert.equal(metric(swim,"css").value,98);assert.equal(swim.ambition.value,1900);
 assert.equal(metric(tri,"tte").value,40);assert.ok(Math.abs(metric(tri,"durability").value-10)<1e-8);
 assert.match(metric(tri,"durability").observations[0],/Après vélo/);
});
for(const [name,mutate] of [
 ["score",y=>y.profile.score=42],["candidate",y=>y.scientificCandidate=true],["external payload",y=>y.externalPayload={}],
 ["prescription",y=>y.prescriptionAllowed=true],["activation",y=>y.activationAllowed=true],
 ["rank",y=>y.views.hierarchy.candidateRanking=["test"]],["weights",y=>y.views.hierarchy.weights=[1]],
 ["view divergence",y=>y.views.testing={...y.profile}],["testing waiver",y=>y.profile.metrics[0].testingWaived=true],
 ["plan usage",y=>y.profile.metrics[0].usedForPlan=true],["limiter usage",y=>y.profile.metrics[0].usedForLimiter=true],
 ["unknown status",y=>y.profile.metrics[0].state="unknown"],["unknown action",y=>y.profile.metrics[0].testingAction="unknown"],
 ["numeric G-Index",y=>y.profile.metrics.find(m=>m.id==="g_index").displayValue=60],
 ["numeric VLamax",y=>y.profile.metrics.find(m=>m.id==="vlamax").displayValue=.5]
])test("fails closed: "+name,()=>{
 const y=structuredClone(build(fixtures[0].input));mutate(y);assert.throws(()=>projectCoachPreview(y));
});
test("deterministic isolated generated HTML and matching script hash",()=>{
 const h=renderCoachPreview();assert.equal(h,renderCoachPreview());
 const data=h.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1];
 assert.deepEqual(JSON.parse(data),cases);
 const js=h.match(/<script>([\s\S]*?)<\/script>/)[1],hash=createHash("sha256").update(js).digest("base64");
 assert.ok(h.includes("script-src 'sha256-"+hash+"'"));
 assert.ok(h.includes("connect-src 'none'"));assert.ok(h.includes("form-action 'none'"));
 assert.ok(!/<(?:a|form|input|iframe)\b/i.test(h));
 assert.ok(!/https?:\/\/|usr_demo|trn_demo|spt_demo|ref-fictional|ref-demo-effort/.test(h));
});
test("TFCL 2.1 Daylight tokens follow source cascade and original packaged visual assets",()=>{
 const theme=coachPreviewTheme(),html=renderCoachPreview();
 const root=path=>readFileSync(new URL("../../"+path,import.meta.url));
 const blocks=path=>[...root(path).toString("utf8").matchAll(/:root\.bevel\s*\{([^{}]+)\}/g)].map(m=>":root.bevel {"+m[1]+"}");
 const sourceRules=[...blocks("src/styles/bevel.css"),...blocks("src/styles/bevel-sections.css")];
 let previous=-1;
 for(const rule of sourceRules){const next=theme.css.indexOf(rule,previous+1);assert.ok(next>previous);previous=next;}
 assert.ok(theme.css.lastIndexOf("--primary: 210 77% 37%")>theme.css.indexOf("--primary: 209 50% 46%"));
 assert.ok(theme.css.includes("var(--font-heading)"));assert.ok(theme.css.includes("var(--panel-radius)"));
 assert.deepEqual(Buffer.from(theme.logo.split(",")[1],"base64"),root("src/assets/logo-2fc.png"));
 assert.deepEqual(Buffer.from(theme.masthead.split(",")[1],"base64"),root("src/assets/report-running-path.jpg"));
 assert.ok(html.includes('class="bevel"'));assert.ok(html.includes('class="workspace-toolbar"'));assert.ok(html.includes('class="athlete-context"'));
 assert.ok(html.includes('class="workspace-tabs"'));assert.ok(html.includes("img-src data:"));assert.ok(html.includes("connect-src 'none'"));
 assert.ok(!/https?:\/\//.test(html));assert.ok(html.includes(theme.logo));assert.ok(html.includes(theme.masthead));
 assert.ok(theme.css.includes("background:#edf6fcf5;color:#153854"));
});
 // Minimal DOM contract exercise, deliberately not a browser or layout test.
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.listeners={};this.textContent="";this.value="";}
 append(...children){this.children.push(...children);if(this.tagName==="select"&&!this.value)this.value=children[0].value;}
 replaceChildren(...children){this.children=children;}
 setAttribute(k,v){this.attributes[k]=v;}
 addEventListener(k,v){this.listeners[k]=v;}
 click(){this.listeners.click?.();}
 focus(){this.focused=true;}
}
const descendants=e=>e.children.flatMap(x=>[x,...descendants(x)]);
test("actual inline renderer in minimal DOM: 24 scenario/view states, exact metric attributes and visible text",()=>{
 const h=renderCoachPreview(),script=h.match(/<script>([\s\S]*?)<\/script>/)[1];
 const els=Object.fromEntries(["data","scenario","panel","view-title","view-note","ambition"].map(id=>[id,new Element(id==="scenario"?"select":"div")]));
 els.data.textContent=h.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1];
 const buttons=VIEWS.map(view=>{const b=new Element("button");b.dataset.view=view;return b;});
 const document={getElementById:id=>els[id],querySelectorAll:s=>s==="[data-view]"?buttons:[],createElement:tag=>new Element(tag)};
 runInNewContext(script,{document});
 for(const c of cases){
  els.scenario.value=c.id;els.scenario.listeners.change();
  for(const [i,b] of buttons.entries()){
   b.click();
   assert.equal(b.attributes["aria-selected"],"true");assert.equal(b.attributes["data-state"],"active");
   assert.equal(buttons.filter(x=>x.attributes["aria-selected"]==="true").length,1);
   const cards=descendants(els.panel).filter(e=>e.dataset.metric);
   assert.equal(cards.length,c.rows.length);
   for(const [j,r] of c.rows.entries()){
    const el=cards[j];assert.equal(el.className,"metric ui-card");assert.deepEqual(el.dataset,{metric:r.id,state:r.state,value:r.value===null?"null":String(r.value),action:r.action,count:String(r.count)});
    const children=descendants(el);
    assert.ok(children.some(x=>Object.hasOwn(x.attributes,"data-primary")&&x.textContent===r.formatted));
    assert.ok(children.some(x=>Object.hasOwn(x.attributes,"data-action-label")&&x.textContent===r.actionLabel));
    assert.equal(children.filter(x=>x.tagName==="li").length,r.count);
    if(r.sprintConditionLabel)assert.ok(children.some(x=>x.textContent===r.sprintConditionLabel));
    for(const reason of r.reviewLabels??[])assert.ok(children.some(x=>x.textContent===reason));
   }
   assert.equal(VIEWS[i],b.dataset.view);
  }
 }
 buttons[0].listeners.keydown({key:"ArrowRight",preventDefault(){}});assert.equal(buttons[1].attributes["aria-selected"],"true");assert.equal(buttons[1].focused,true);
});

test("G-Index status rendered without score and refuses injected review status",()=>{
 for(const c of cases){
  const m=metric(c,"g_index");
  if(c.sport==="swim"){assert.equal(m,undefined);continue;}
  assert.equal(m.value,null);assert.equal(m.formatted,"—");
  assert.equal(m.state,"contract_or_calibration_pending");
  assert.equal(m.reviewLabels.length,2);
  assert.match(m.reviewLabels[1],/non calibré.*aucun test ou classement/);
 }
 for(const bad of ["unknown","mechanical_pair_descriptive","anchors_not_observed","anchors_need_review"]){
  const result=structuredClone(build(fixtures[0].input));
  const m=result.profile.metrics.find(x=>x.id==="g_index");
  if(m.gIndexReviewStatus===bad)continue;
  m.gIndexReviewStatus=bad;
  assert.throws(()=>projectCoachPreview(result),/G-Index review status/);
 }
 const result=structuredClone(build(fixtures[0].input));
 delete result.profile.metrics.find(x=>x.id==="g_index").gIndexReviewStatus;
 assert.throws(()=>projectCoachPreview(result),/G-Index review status/);
});

test("sampled lactate existing report renders as concentration and never as an index",()=>{
 const c=cases.find(x=>x.id==="bike-short"),m=metric(c,"post_sprint_lactate_peak");
 assert.equal(m.value,12.3);assert.match(m.observations[0],/pic échantillonné, pas un flux glycolytique ni une VLamax/);
 assert.equal(metric(c,"vlamax").value,null);assert.equal(metric(c,"g_index").value,null);
 assert.equal(metric(cases.find(x=>x.id==="bike-duration"),"post_sprint_lactate_peak"),undefined);
});
test("sampled lactate preview rejects forged rate or missing observation",()=>{
 const f=fixtures.find(x=>x.id==="bike-short");
 for(const mutation of [m=>{m.observations[0].interpretation="glycolytic_flux";},m=>{m.observations=[];},m=>{m.unit="mmol/L/s";}]){
  const y=structuredClone(build(f.input));mutation(y.profile.metrics.find(x=>x.id==="post_sprint_lactate_peak"));
  assert.throws(()=>projectCoachPreview(y),/Invalid sampled lactate/);
 }
});
