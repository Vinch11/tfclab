import assert from "node:assert/strict";
import test from "node:test";
import {criticalPowerFitScreen as run} from "./criticalPowerFitScreen.mjs";
const make=()=>({
  sport:"bike",setting:"laboratory",fitMethod:"power_vs_inverse_time_ols",
  standardErrorMethod:"parameter_regression_se",protocol:"12_7_3_min_tt_60min_rest",
  source:"protocol_test",protocolReviewed:true,fitReviewed:true,subjectLinked:true,sensorReviewed:true,maximalEffortsReviewed:true,
  cp:{value:300,standardError:6,unit:"W"},wPrime:{value:15000,standardError:1500,unit:"J"}
});
function noInference(y){
 assert.equal(y.repeatability,"not_established");assert.equal(y.physiologicalValidity,"not_established");
 assert.equal(y.scientificCandidate,false);assert.equal(y.prescriptionAllowed,false);
 assert.equal(y.dqiGrade,null);assert.equal(y.retestRecommendation,null);
}
test("exact threshold arithmetic, no validation",()=>{
 const y=run(make());assert.equal(y.status,"descriptive_only");
 assert.equal(y.observation.cp.standardErrorPercent,2);assert.equal(y.observation.wPrime.standardErrorPercent,10);
 assert.equal(y.observation.combinedScreen,"within_exploratory_limits");noInference(y);
});
test("above limits describes fit only",()=>{
 const x=make();x.cp.standardError=6.01;x.wPrime.standardError=1501;const y=run(x);
 assert.equal(y.observation.cp.screen,"above_exploratory_limit");
 assert.equal(y.observation.wPrime.screen,"above_exploratory_limit");
 assert.equal(y.observation.combinedScreen,"one_or_more_above_exploratory_limits");noInference(y);
});
test("joint screen cannot mask one failing anchor",()=>{
 const x=make();x.wPrime.standardError=1501;const y=run(x);
 assert.equal(y.observation.cp.screen,"within_exploratory_limit");
 assert.equal(y.observation.combinedScreen,"one_or_more_above_exploratory_limits");noInference(y);
});
test("zero regression error does not prove maximality or reliability",()=>{
 const x=make();x.cp.standardError=x.wPrime.standardError=0;const y=run(x);
 assert.equal(y.observation.combinedScreen,"within_exploratory_limits");noInference(y);
});
const cases=[
 ["CAP",x=>x.sport="run","scope_mismatch"],
 ["outdoors",x=>x.setting="field","scope_mismatch"],
 ["different model",x=>x.fitMethod="distance_time","fit_method_mismatch"],
 ["RMSE substituted for regression SE",x=>x.standardErrorMethod="rmse","fit_method_mismatch"],
 ["2 trials",x=>x.protocol="two_tests","protocol_mismatch"],
 ["raw records",x=>x.source="nolio_record","unreviewed_fit"],
 ["missing fit check",x=>delete x.fitReviewed,"unreviewed_fit"],
 ["missing protocol check",x=>delete x.protocolReviewed,"unreviewed_fit"],
 ["unknown participant",x=>x.subjectLinked=false,"unreviewed_evidence"],
 ["suspect sensor",x=>x.sensorReviewed=false,"unreviewed_evidence"],
 ["unreviewed maximality",x=>x.maximalEffortsReviewed=false,"unreviewed_evidence"],
 ["wrong CP unit",x=>x.cp.unit="W/kg","unit_mismatch"],
 ["wrong Wprime unit",x=>x.wPrime.unit="kJ","unit_mismatch"],
 ["SE negative",x=>x.cp.standardError=-1,"invalid_measurement"],
 ["SE absent",x=>delete x.wPrime.standardError,"invalid_measurement"],
 ["nonfinite SE",x=>x.wPrime.standardError=Infinity,"invalid_measurement"],
 ["CP zero",x=>x.cp.value=0,"invalid_measurement"],
 ["numeric string",x=>x.cp.value="300","invalid_measurement"],
 ["Wprime NaN",x=>x.wPrime.value=NaN,"invalid_measurement"],
 ["invalid derived number",x=>{x.cp.standardError=Number.MAX_VALUE;x.cp.value=Number.MIN_VALUE},"nonfinite_derived_value"],
];
for(const [name,mutate,reason] of cases)test("abstains: "+name,()=>{
 const x=make();mutate(x);const y=run(x);assert.equal(y.status,"abstain");
 assert.equal(y.observation,null);assert.ok(y.reasons.includes(reason));noInference(y);
});
test("score injection not possible and caller unchanged",()=>{
 const x=make();Object.assign(x,{dqiGrade:"Q4",repeatability:"verified",prescriptionAllowed:true,scientificCandidate:true,athleteName:"PRIVATE_TEST"});
 const old=JSON.stringify(x);const y=run(x);assert.equal(old,JSON.stringify(x));noInference(y);
 assert.ok(!JSON.stringify(y).includes("PRIVATE_TEST"));
});
test("malformed input",()=>{for(const x of [undefined,null,3,[],{}]){const y=run(x);assert.equal(y.status,"abstain");noInference(y);}});
