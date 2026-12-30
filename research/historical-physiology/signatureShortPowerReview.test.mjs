import test from "node:test";
import assert from "node:assert/strict";
import {reviewShortPowerContext as inspect,buildSignatureShortPowerReview as build,WINDOWS} from "./signatureShortPowerReview.mjs";
import {buildSignatureObjectivePerformanceReview as base} from "./signatureObjectivePerformanceReview.mjs";

const unit=u=>({untrusted_text:u});
const scope=()=>({sport:"bike",subjectKey:"ref-private-subject",asOf:"2026-12-21",objective:"bike_tt",
  evidence:[],requestedTargets:[],coverage:{},shortPowerOwnAccount:{reviewed:true,subjectKey:"ref-private-subject",accountId:"usr_synthetic"}});
const cat=[{sport:"spt_synthetic_route",is_active:true,name:unit("Vélo - Route")},
  {sport:"spt_synthetic_trainer",is_active:true,name:unit("Vélo - Home Trainer")}];
function fixture(context="route"){
  const sport=cat[context==="route"?0:1].sport;
  const ids=[`trn_synthetic_${context}_1`,`trn_synthetic_${context}_2`];
  const activities=ids.map((id,i)=>({id,user:"usr_synthetic",sport,date_start:`2026-12-0${i+1}`,source:"synthetic",duration:{value:3600,unit:unit("s")}}));
  const data=WINDOWS.map((n,i)=>({record_type:"time",cat:"ppr",inner_val:n,sport_id:sport,unit:unit("W"),
    source:"synthetic",value:[800,700,600,400,300][i],training_id:activities[i<3?0:1].id,date:activities[i<3?0:1].date_start}));
  return {context,accountId:"usr_synthetic",ownCalendarReviewed:true,sportCatalog:structuredClone(cat),catalogComplete:true,powerWindows:[...WINDOWS],
    response:{has_more:false,data},calendarMatches:structuredClone(activities),details:structuredClone(activities),calendarComplete:true};
}
const states=y=>y.cells.map(c=>c.state);
const all=(y,state)=>assert.deepEqual(states(y),WINDOWS.map(()=>state));
test("five native records, two source activities, not maximal power or independent sprints",()=>{
  const y=inspect(scope(),fixture());all(y,"sourced_observation_only");
  assert.deepEqual(y.observations.map(x=>x.value),[800,700,600,400,300]);
  assert.deepEqual(y.activityGroups.map(x=>x.windows),[[1,5,15],[30,60]]);
  assert.equal(y.observations[0].interpretation,"single_second_record_not_mpp");
  assert.equal(y.observations[1].interpretation,"duration_record_not_metabolic_measure");
  assert.equal(y.maximalityVerified,false);assert.equal(y.sensorVerified,false);
  assert.equal(y.coverage,"partial");
  assert.ok(!JSON.stringify(y).includes("trn_synthetic"));
  assert.ok(!JSON.stringify(y).includes("usr_synthetic"));
});
for(const [name,mutate,state] of [
  ["missing trusted own account binding",(s,c)=>delete s.shortPowerOwnAccount,"unavailable"],
  ["different subject",(s,c)=>s.subjectKey="ref-other","unavailable"],
  ["wrong account",(s,c)=>c.accountId="usr_other","unavailable"],
  ["calendar access not complete",(s,c)=>c.calendarComplete=false,"unavailable"],
  ["paginated records",(s,c)=>c.response.has_more=true,"unavailable"],
  ["restricted response",(s,c)=>c.response.restriction="private","unavailable"],
  ["unknown window",(s,c)=>c.response.data[0].inner_val=10,"incomplete"],
  ["absent active sport",(s,c)=>c.sportCatalog[0].is_active=false,"sport_absent"],
  ["ambiguous active sport",(s,c)=>c.sportCatalog.push({...c.sportCatalog[0]}),"unavailable"],
  ["not a bike scope",(s,c)=>s.sport="run","unavailable"]
])test(name,()=>{let s=scope(),c=fixture();mutate(s,c);all(inspect(s,c),state);});
for(const [name,mutate,state] of [
  ["restricted row",c=>c.response.data[0].restriction="private","unavailable"],
  ["wrong unit",c=>c.response.data[0].unit=unit("kW"),"incomplete"],
  ["duplicate row",c=>c.response.data.push({...c.response.data[0]}),"conflict"],
  ["source athlete mismatch",c=>c.details[0].user="usr_other","conflict"],
  ["source context mismatch",c=>c.details[0].sport="spt_other","conflict"],
  ["date mismatch",c=>c.details[0].date_start="2026-12-03","conflict"],
  ["source mismatch",c=>c.details[0].source="different","conflict"],
  ["record source mismatch",c=>c.response.data[0].source="different","conflict"],
  ["unknown source",c=>{delete c.details[0].source;delete c.calendarMatches[0].source},"conflict"],
  ["duration mismatch",c=>c.details[0].duration.value=3500,"incomplete"],
  ["duration too short",c=>{c.details[0].duration.value=.5;c.calendarMatches[0].duration.value=.5},"incomplete"],
  ["duplicate calendar match",c=>c.calendarMatches.push({...c.calendarMatches[0]}),"incomplete"],
  ["restricted detail",c=>c.details[0].restriction="private","unavailable"],
  ["missing detail",c=>c.details.shift(),"incomplete"],
  ["empty window",c=>c.response.data.shift(),"empty"],
  ["window absent without row",c=>{c.response.data.shift();c.powerWindows.shift()},"window_absent"],
  ["outside frozen window",c=>c.response.data[0].date="2026-09-18","incomplete"]
])test(name,()=>{let c=fixture();mutate(c);const y=inspect(scope(),c);assert.equal(y.cells[0].state,state);assert.equal(y.cells[0].observation,null);});
function locked(s,y){
  assert.equal(y.scientificCandidate,false);assert.equal(y.prescriptionAllowed,false);assert.equal(y.activationAllowed,false);
  assert.equal(y.externalPayload,null);assert.equal(y.profile.goalFit,null);assert.equal(y.profile.score,null);
  assert.equal(y.views.compass,y.profile);assert.equal(y.views.testing,y.profile);assert.equal(y.views.briefLocal,y.profile);
  assert.equal(y.views.hierarchy.profile,y.profile);assert.equal(y.views.hierarchy.existingHierarchy,"unchanged");
  assert.equal(y.views.hierarchy.candidateRanking,null);assert.equal(y.views.hierarchy.weights,null);
  for(const m of y.profile.metrics){assert.equal(m.testingWaived,false);assert.equal(m.usedForPlan,false);assert.equal(m.usedForLimiter,false);}
  assert.deepEqual(y.profile.metrics.filter(m=>m.id!=="record_short_power_windows"),base(s).profile.metrics);
  assert.ok(!JSON.stringify(y).includes("usr_synthetic"));assert.ok(!JSON.stringify(y).includes("trn_synthetic"));
}
test("composite preserves all canonical rows and shares one read-only profile",()=>{
  const s={...scope(),shortPowerContexts:[fixture(),fixture("trainer")]},y=build(s);
  locked(s,y);assert.equal(y.profile.shortPowerHistory.length,2);
  assert.equal(y.profile.metrics.at(-1).observations.length,10);
  assert.equal(y.profile.metrics.at(-1).displayValue,null);
  assert.equal(y.profile.metrics.at(-1).validity,"not_admitted");
  assert.equal(y.profile.metrics.at(-1).uncertainty,"not_calibrated");
});
test("no request leaves base unchanged",()=>{const s=scope();assert.deepEqual(build(s),base(s));});
test("run scope leaves base unchanged",()=>{const s={...scope(),sport:"run",objective:"marathon",shortPowerContexts:[fixture()]};assert.deepEqual(build(s),base(s));});
test("no cross-context pooling even for one native activity ID",()=>{
  const a=fixture(),b=fixture("trainer");b.response.data[0].training_id=a.response.data[0].training_id;
  const s={...scope(),shortPowerContexts:[a,b]},y=build(s);locked(s,y);
  for(const c of y.profile.shortPowerHistory)all(c,"conflict");
});
test("different accounts at context level prevent composite",()=>{
  const a=fixture(),b=fixture("trainer");b.accountId="usr_other";
  const s={...scope(),shortPowerContexts:[a,b]},y=build(s);locked(s,y);
  for(const c of y.profile.shortPowerHistory)all(c,"conflict");
});
test("missing context is unavailable, not zero or automatic testing",()=>{
  const s={...scope(),shortPowerContexts:[fixture()]},y=build(s);locked(s,y);
  all(y.profile.shortPowerHistory[1],"unavailable");assert.equal(y.profile.metrics.at(-1).observations.length,5);
  assert.equal(y.profile.metrics.at(-1).testingAction,"verify_access");
});
