import test from "node:test";
import assert from "node:assert/strict";
import {buildSignatureObjectivePerformanceReview as build} from "./signatureObjectivePerformanceReview.mjs";
import {buildSignatureDurationReview as base} from "./signatureDurationReview.mjs";

const xbase=()=>({sport:"bike",objective:"bike_tt",subjectKey:"ref-private-subject",asOf:"2026-12-21",
  evidence:[],requestedTargets:[],coverage:{},ambition:{kind:"finish_time",unit:"s",value:5400},
  goalCourse:{distanceM:40000,setting:"indoor_simulation",courseRef:"ref-course-a"},
  courseHistoryStatus:"partial",coursePerformances:[]});
const record=x=>({subjectKey:x.subjectKey,sport:"bike",date:"2026-12-01",trace:"ref-tt-a",dependencyKey:"ref-effort-a",
 origin:"existing_test_report",review:"accepted",provenanceReviewed:true,protocolReviewed:true,
 timeSec:5980,unit:"s",completed:true,...x.goalCourse});
const row=y=>y.profile.metrics.find(x=>x.id==="objective_course_time");
function locked(y,x){
 assert.equal(y.scientificCandidate,false);assert.equal(y.prescriptionAllowed,false);assert.equal(y.activationAllowed,false);
 assert.equal(y.externalPayload,null);assert.equal(y.profile.goalFit,null);assert.equal(y.profile.score,null);
 assert.equal(y.views.compass,y.profile);assert.equal(y.views.testing,y.profile);assert.equal(y.views.briefLocal,y.profile);
 assert.equal(y.views.hierarchy.profile,y.profile);assert.equal(y.views.hierarchy.existingHierarchy,"unchanged");
 assert.equal(y.views.hierarchy.candidateRanking,null);
 assert.ok(!JSON.stringify(y).includes(x.subjectKey));
 for(const m of y.profile.metrics){assert.equal(m.testingWaived,false);assert.equal(m.usedForPlan,false);assert.equal(m.usedForLimiter,false);}
 assert.deepEqual(y.profile.metrics.filter(m=>m.id!=="objective_course_time"),base(x).profile.metrics);
 assert.deepEqual(y.profile.ambition,x.ambition);
}
test("exact previously completed course is descriptive only, distinct from goal ambition",()=>{
 const x=xbase();x.coursePerformances=[record(x)];let y=build(x),m=row(y);
 assert.equal(m.displayValue,5980);assert.equal(m.state,"existing_descriptive");
 assert.equal(m.observations[0].objectiveComparison,"same_declared_course_not_equivalence");
 assert.equal(m.testingAction,"review_existing_performance");assert.equal(m.uncertainty,"not_calibrated");
 assert.equal(m.validity,"not_admitted");locked(y,x);
});
for(const [name,mutate,status] of [
 ["simulation not outdoor",r=>r.setting="outdoor_course","different_setting"],
 ["different distance",r=>r.distanceM=39900,"different_distance"],
 ["different course",r=>r.courseRef="ref-course-b","different_course"]
]){
 test("unmatched context preserved without selection: "+name,()=>{
  const x=xbase(),r=record(x);mutate(r);x.coursePerformances=[r];let y=build(x),m=row(y);
  assert.equal(m.state,"existing_other_context");assert.equal(m.displayValue,null);
  assert.equal(m.observations[0].objectiveComparison,status);assert.equal(m.testingAction,"review_source");locked(y,x);
 });
}
for(const [name,mutate,why] of [
 ["unknown date",r=>r.date=null,"source_date_missing"],
 ["same day",r=>r.date="2026-12-21","source_date_not_prior"],
 ["future",r=>r.date="2026-12-22","source_date_not_prior"],
 ["wrong subject",r=>r.subjectKey="ref-other","wrong_scope"],
 ["wrong sport",r=>r.sport="run","wrong_scope"],
 ["incomplete race",r=>r.completed=false,"completion_or_time_not_verified"],
 ["wrong time unit",r=>r.unit="min","completion_or_time_not_verified"],
 ["unreviewed protocol",r=>r.protocolReviewed=false,"unreviewed_source"],
 ["missing course",r=>delete r.courseRef,"course_context_not_verified"],
 ["subject is course ref",r=>r.courseRef="ref-private-subject","course_context_not_verified"]
]){
 test("quarantine: "+name,()=>{
  const x=xbase(),r=record(x);mutate(r);x.coursePerformances=[r];let y=build(x),m=row(y);
  assert.equal(m.displayValue,null);assert.equal(m.state,"needs_review");
  assert.deepEqual(m.rejectedReasons,[why]);assert.equal(m.observations.length,0);locked(y,x);
 });
}
test("multiple exact performance observations not collapsed into a prediction",()=>{
 const x=xbase(),r=record(x);x.coursePerformances=[r,{...r,trace:"ref-tt-b",dependencyKey:"ref-effort-b",date:"2026-12-02",timeSec:5920}];
 let y=build(x);assert.equal(row(y).exactContextCount,2);assert.equal(row(y).displayValue,null);
 assert.equal(row(y).observations.length,2);locked(y,x);
});
test("duplicate trace cannot create two pieces of evidence",()=>{
 const x=xbase(),r=record(x);x.coursePerformances=[r,{...r,timeSec:5700}];let y=build(x);
 assert.equal(row(y).state,"needs_review");assert.equal(row(y).displayValue,null);
 assert.deepEqual(row(y).rejectedReasons,["ambiguous_trace"]);locked(y,x);
});
test("shared effort with existing record is marked non-independent",()=>{
 const x=xbase();x.coursePerformances=[record(x)];x.evidence=[{sport:"bike",subjectKey:x.subjectKey,metric:"record_power_20min",
  kind:"observation",method:"matched_1200s_record",unit:"W",value:220,context:"trainer",date:"2026-12-01",
  key:"ref-power-record",dependencyKey:"ref-effort-a",origin:"nolio_history",provenanceReviewed:true,
  protocolReviewed:true,sensorReviewed:false,review:"accepted"}];
 const y=build(x);assert.deepEqual(y.profile.sharedDependencyMetricSets,[["objective_course_time","record_power_20min"]]);locked(y,x);
});
test("history missing/partial/access unavailable not confused, no targeted test",()=>{
 for(const [coverage,state,action] of [
  ["not_searched","history_not_complete","retrieve_existing_evidence"],
  ["partial","history_not_complete","retrieve_existing_evidence"],
  ["unavailable","source_unavailable","verify_access"],
  ["complete","no_match_in_reviewed_history","no_automatic_test"]
 ]){const x=xbase();x.courseHistoryStatus=coverage;let y=build(x),m=row(y);
 assert.equal(m.state,state);assert.equal(m.testingAction,action);assert.equal(m.displayValue,null);locked(y,x);}
});
test("no explicit objective course cannot select prior course",()=>{
 const x=xbase();x.coursePerformances=[record(x)];delete x.goalCourse;let y=build(x);
 assert.equal(row(y).displayValue,null);assert.equal(row(y).observations[0].objectiveComparison,"goal_not_defined");locked(y,x);
});
test("unsupported objective and sport keep original profile",()=>{
 for(const [sport,objective] of [["bike","70.3"],["run","marathon"],["swim","swim_event"]]){
  const x=xbase();x.sport=sport;x.objective=objective;let y=build(x);
  assert.deepEqual(y,base(x));assert.equal(row(y),undefined);
 }
});
