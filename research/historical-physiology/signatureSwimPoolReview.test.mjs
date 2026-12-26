import test from "node:test";
import assert from "node:assert/strict";
import {buildSignatureObjectivePerformanceReview as build} from "./signatureObjectivePerformanceReview.mjs";
import {buildSignatureDurationReview as base} from "./signatureDurationReview.mjs";

const xbase=()=>({sport:"swim",objective:"swim_event",subjectKey:"ref-private-subject",asOf:"2026-12-21",
  evidence:[],requestedTargets:[],coverage:{},ambition:{kind:"finish_time",unit:"s",value:120},
  goalSwimPool:{distanceM:200,poolLengthM:25,stroke:"freestyle",start:"dive",timing:"electronic",poolRef:"ref-pool"},
  swimHistoryStatus:"partial",swimPerformances:[]});
const row=y=>y.profile.metrics.find(x=>x.id==="objective_swim_pool_time");
const record=x=>({subjectKey:x.subjectKey,sport:"swim",date:"2026-12-01",trace:"ref-swim-a",dependencyKey:"ref-effort-a",
  origin:"existing_test_report",review:"accepted",provenanceReviewed:true,protocolReviewed:true,
  timeSec:126,unit:"s",completed:true,finishMeasured:true,...x.goalSwimPool});
const locked=(x,y)=>{
  assert.deepEqual(y.profile.metrics.filter(m=>m.id!=="objective_swim_pool_time"),base(x).profile.metrics);
  for(const name of ["compass","testing","briefLocal"])assert.equal(y.views[name],y.profile);
  assert.equal(y.views.hierarchy.profile,y.profile);
  assert.equal(y.views.hierarchy.existingHierarchy,"unchanged");
  assert.equal(y.views.hierarchy.candidateRanking,null);
  for(const a of ["scientificCandidate","prescriptionAllowed","activationAllowed"])assert.equal(y[a],false);
  assert.equal(y.externalPayload,null);assert.equal(y.profile.goalFit,null);assert.equal(y.profile.score,null);
  for(const m of y.profile.metrics){assert.equal(m.testingWaived,false);assert.equal(m.usedForLimiter,false);assert.equal(m.usedForPlan,false);}
  assert.ok(!JSON.stringify(y).includes(x.subjectKey));
};
test("100 m and 200 m retained independently, no physiological conversion",()=>{
  const x=xbase();x.swimPerformances=[record(x),{...record(x),trace:"ref-swim-b",dependencyKey:"ref-effort-b",distanceM:100,timeSec:59}];
  const y=build(x),m=row(y);
  assert.equal(m.displayValue,126);assert.equal(m.observations.length,2);
  assert.equal(m.observations[1].objectiveComparison,"different_distance");
  assert.equal(m.validity,"not_admitted"); assert.equal(m.uncertainty,"not_calibrated");
  assert.equal(m.testingAction,"review_existing_performance");locked(x,y);
});
for(const [field,value,reason] of [
  ["poolLengthM",50,"different_pool_length"],["stroke","backstroke","different_stroke"],
  ["start","push","different_start"],["timing","manual","different_timing"],["poolRef","ref-other-pool","different_pool"]]){
  test("pool mismatch not selected: "+field,()=>{
    const x=xbase();x.swimPerformances=[{...record(x),[field]:value}];
    const y=build(x),m=row(y);assert.equal(m.displayValue,null);assert.equal(m.observations[0].objectiveComparison,reason);
    assert.equal(m.state,"existing_other_context");assert.equal(m.testingAction,"review_source");locked(x,y);
  });
}
for(const [field,value,reason] of [
  ["date",null,"source_date_missing"],["date","2026-12-21","source_date_not_prior"],
  ["date","2026-12-22","source_date_not_prior"],["sport","bike","wrong_scope"],["subjectKey","ref-other","wrong_scope"],
  ["distanceM",199,"pool_context_not_verified"],["start",null,"pool_context_not_verified"],["timing",null,"pool_context_not_verified"],
  ["completed",false,"completion_or_time_not_verified"],["finishMeasured",false,"completion_or_time_not_verified"],
  ["unit","min","completion_or_time_not_verified"],["protocolReviewed",false,"unreviewed_source"]]){
  test("quarantine pool record: "+field+" "+value,()=>{
    const x=xbase();x.swimPerformances=[{...record(x),[field]:value}];
    const y=build(x),m=row(y);assert.equal(m.displayValue,null);assert.equal(m.observations.length,0);
    assert.deepEqual(m.rejectedReasons,[reason]);assert.equal(m.testingAction,"review_source");locked(x,y);
  });
}
test("multiple exact results stay distinct, duplicated trace blocks selection",()=>{
 const x=xbase();x.swimPerformances=[record(x),{...record(x),trace:"ref-swim-b",date:"2026-12-02",timeSec:122}];
 let y=build(x);assert.equal(row(y).exactContextCount,2);assert.equal(row(y).displayValue,null);locked(x,y);
 x.swimPerformances[1].trace=x.swimPerformances[0].trace;y=build(x);
 assert.deepEqual(row(y).rejectedReasons,["ambiguous_trace"]);assert.equal(row(y).observations.length,0);locked(x,y);
});
test("shared effort with CSS marked without modifying CSS; same trace rejected",()=>{
 const x=xbase();x.swimPerformances=[record(x)];x.evidence=[{subjectKey:x.subjectKey,sport:"swim",metric:"css",
 origin:"existing_test_report",value:99,key:"ref-css",dependencyKey:"ref-effort-a",date:"2026-12-01",unit:"s/100m",
 kind:"protocol_calculation",method:"css_pool_protocol_maximal_trials",context:"pool",provenanceReviewed:true,
 sensorReviewed:true,protocolReviewed:true,maximalityReviewed:true,review:"accepted"}];
 let y=build(x);assert.deepEqual(y.profile.sharedDependencyMetricSets,[["css","objective_swim_pool_time"]]);
 assert.equal(y.profile.metrics.find(m=>m.id==="css").displayValue,99);locked(x,y);
 x.swimPerformances[0].trace="ref-css";y=build(x);
 assert.deepEqual(row(y).rejectedReasons,["ambiguous_trace"]);locked(x,y);
});
test("absence of data and source outage are not new testing requirements",()=>{
 for(const [history,state,action] of [["partial","history_not_complete","retrieve_existing_evidence"],
  ["not_searched","history_not_complete","retrieve_existing_evidence"],["unavailable","source_unavailable","verify_access"],
  ["complete","no_match_in_reviewed_history","no_automatic_test"]]){
  const x=xbase();x.swimHistoryStatus=history;const y=build(x);
  assert.equal(row(y).state,state);assert.equal(row(y).testingAction,action);locked(x,y);
 }
});
test("unknown goal and malformed pool preserve lock",()=>{
 const x=xbase(); x.swimPerformances=[record(x)];delete x.goalSwimPool;
 let y=build(x);assert.equal(row(y).displayValue,null);assert.equal(row(y).observations[0].objectiveComparison,"goal_not_defined");locked(x,y);
 x.goalSwimPool={distanceM:200};y=build(x);assert.deepEqual(row(y).rejectedReasons,["goal_pool_not_verified"]);locked(x,y);
});
