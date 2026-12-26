import test from "node:test";
import assert from "node:assert/strict";
import {adaptNolio20minRecord as adapt} from "./signatureNolioRecordAdapter.mjs";
import {buildSignatureProfile as build} from "./signatureProfileReview.mjs";
const make=(sport="run",context="route")=>{
 const run=sport==="run",cat=run?"par":"ppr",unit=run?"s/km":"W";
 const spec={sportsRead:true,category:cat,count:1,sport:"private-sport",available:true};
 const response={has_more:false,data:[{date:"2026-12-10",inner_val:1200,record_type:"time",cat,sport_id:spec.sport,unit,value:run?270:260,training_id:"trn_private_activity"}]};
 const activity={id:"trn_private_activity",user:"private-account",sport:spec.sport,date_start:"2026-12-10"};
 return {spec,response,activity,account:activity.user,subjectKey:"ref-subject",sport,context,scopeReviewed:true,traceKey:"ref-trace",dependencyKey:"ref-effort"};
};
for(const [sport,context,value,id] of [["run","route",270,"record_pace_20min"],["bike","route",260,"record_power_20min"],["bike","trainer",260,"record_power_20min"]]){
 test(sport+" "+context+" exact sourced observation travels to all views",()=>{
  const x=make(sport,context);const a=adapt(x);
  assert.equal(a.state,"sourced_observation_only");assert.equal(a.evidence.value,value);
  assert.equal(a.evidence.sensorReviewed,false);assert.equal(a.evidence.maximalityReviewed,false);
  const y=build({sport,objective:sport==="run"?"marathon":"bike_tt",asOf:"2026-12-20",subjectKey:x.subjectKey,
    coverage:{},requestedTargets:[],evidence:[a.evidence]});
  const m=y.profile.metrics.find(r=>r.id===id);
  assert.equal(m.displayValue,value);assert.equal(m.observations[0].sensorStatus,"not_verified");
  assert.equal(y.views.compass,y.views.testing);assert.equal(y.views.compass,y.views.briefLocal);
  assert.equal(y.prescriptionAllowed,false);assert.equal(y.externalPayload,null);
  assert.ok(!JSON.stringify(a).includes("private-"));assert.ok(!JSON.stringify(y).includes("private-"));
 });
}
const cases=[
 ["missing scope",x=>x.scopeReviewed=false,"invalid_scope"],["sport mismatch",x=>x.sport="bike","invalid_scope"],
 ["missing pagination",x=>x.response.has_more=true,"unavailable"],
 ["restricted",x=>x.response.restriction=true,"unavailable"],["no record",x=>x.response.data=[],"empty"],
 ["wrong date window",x=>x.response.data[0].date="2026-09-18","incomplete"],
 ["wrong duration",x=>x.response.data[0].inner_val=60,"incomplete"],
 ["wrong unit",x=>x.response.data[0].unit="km/h","incomplete"],
 ["activity different subject",x=>x.activity.user="other","conflict"],
 ["activity not accessible",x=>x.activity.restriction=true,"unavailable"],
 ["activity date conflict",x=>x.activity.date_start="2026-12-11","conflict"],
 ["raw trace",x=>x.traceKey="trn_private_activity","invalid_scope"]
];
for(const [name,mutate,state] of cases)test(name,()=>{
 const x=make();mutate(x);const y=adapt(x);assert.equal(y.state,state);
 assert.equal(y.evidence,null);assert.equal(y.testingWaived,false);assert.equal(y.prescriptionAllowed,false);
});
