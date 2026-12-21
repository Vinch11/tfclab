import test from "node:test";
import assert from "node:assert/strict";
import {buildSignatureObjectivePerformanceReview as build} from "./signatureObjectivePerformanceReview.mjs";
import {buildSignatureDurationReview as base} from "./signatureDurationReview.mjs";
const id="objective_run_course_time";
const xbase=()=>({sport:"run",objective:"10k",subjectKey:"ref-subject",asOf:"2026-12-21",evidence:[],requestedTargets:[],coverage:{},
 goalRunSetting:"outdoor_track",ambition:{kind:"finish_time",unit:"s",value:2400},runHistoryStatus:"partial",
 goalRunCourse:{distanceM:10000,setting:"outdoor_track",courseRef:"ref-track-a",trackLengthM:400,distanceReviewed:true},runPerformances:[]});
const record=x=>({...x.goalRunCourse,subjectKey:x.subjectKey,sport:"run",trace:"ref-perf-a",dependencyKey:"ref-effort",date:"2026-12-01",
 origin:"existing_test_report",review:"accepted",protocolReviewed:true,provenanceReviewed:true,completed:true,timeSec:2450,unit:"s",
 timeConventionReviewed:true,timing:"electronic",timingReviewed:true});
const row=y=>y.profile.metrics.find(m=>m.id===id);
function locked(x,y){
 assert.deepEqual(y.profile.metrics.filter(r=>r.id!==id),base(x).profile.metrics);
 assert.equal(y.profile.goalFit,null);assert.equal(y.profile.score,null);assert.equal(y.profile.ambition.value,2400);
 assert.equal(y.views.compass,y.profile);assert.equal(y.views.testing,y.profile);assert.equal(y.views.briefLocal,y.profile);assert.equal(y.views.hierarchy.profile,y.profile);
 assert.equal(y.views.hierarchy.existingHierarchy,"unchanged");assert.equal(y.views.hierarchy.candidateRanking,null);
 assert.equal(y.scientificCandidate,false);assert.equal(y.prescriptionAllowed,false);assert.equal(y.activationAllowed,false);assert.equal(y.externalPayload,null);
 assert.ok(!JSON.stringify(y).includes(x.subjectKey));assert.ok(y.profile.metrics.every(m=>!m.testingWaived&&!m.usedForPlan&&!m.usedForLimiter));
}
test("exact dated track 10k is descriptive, not target ambition",()=>{const x=xbase();x.runPerformances=[record(x)];const y=build(x),m=row(y);
 assert.equal(m.displayValue,2450);assert.equal(m.state,"existing_descriptive");assert.equal(m.testingAction,"review_existing_performance");locked(x,y);});
for(const [name,mutate,why] of [
 ["road",r=>{r.setting="road_course";r.trackLengthM=null},"different_setting"],
 ["different course",r=>r.courseRef="ref-track-b","different_course"],["different track length",r=>r.trackLengthM=200,"different_track_length"],
 ["different distance",r=>r.distanceM=5000,"different_distance"]
])test(name+" retained as other context",()=>{const x=xbase(),r=record(x);mutate(r);x.runPerformances=[r];const y=build(x),m=row(y);
 assert.equal(m.displayValue,null);assert.equal(m.state,"existing_other_context");assert.equal(m.observations[0].objectiveComparison,why);locked(x,y);});
for(const [name,mutate,why] of [
 ["date absent",r=>r.date=null,"source_date_missing"],["same day",r=>r.date="2026-12-21","source_date_not_prior"],["future",r=>r.date="2027-01-01","source_date_not_prior"],
 ["other athlete",r=>r.subjectKey="ref-other","wrong_scope"],["other sport",r=>r.sport="bike","wrong_scope"],["unit unreviewed",r=>r.timeConventionReviewed=false,"completion_or_time_not_verified"],
 ["wrong unit",r=>r.unit="min","completion_or_time_not_verified"],["uncompleted",r=>r.completed=false,"completion_or_time_not_verified"],
 ["timing withheld",r=>r.timing=null,"timing_method_not_verified"],["unreviewed timer",r=>r.timingReviewed=false,"timing_method_not_verified"],
 ["invalid track length",r=>r.trackLengthM=300,"course_context_not_verified"],["unreviewed distance",r=>r.distanceReviewed=false,"course_context_not_verified"]
])test(name+" requires review",()=>{const x=xbase(),r=record(x);mutate(r);x.runPerformances=[r];const y=build(x),m=row(y);
 assert.equal(m.state,"needs_review");assert.equal(m.displayValue,null);assert.equal(m.observations.length,0);assert.deepEqual(m.rejectedReasons,[why]);locked(x,y);});
test("date plus timing missing remains distinct",()=>{const x=xbase();x.runPerformances=[{...record(x),date:null,timing:null,timingReviewed:false}];const y=build(x);
 assert.deepEqual(row(y).rejectedReasons,["source_date_missing","timing_method_not_verified"]);locked(x,y);});
test("malformed goal distance cannot select otherwise valid record",()=>{const x=xbase();x.runPerformances=[record(x)];x.goalRunCourse.distanceM=5000;const y=build(x);
 assert.equal(row(y).displayValue,null);assert.deepEqual(row(y).rejectedReasons,["goal_course_not_verified"]);locked(x,y);});
test("distinct exact records no single selected value",()=>{const x=xbase();x.runPerformances=[record(x),{...record(x),trace:"ref-perf-b",date:"2026-12-02"}];const y=build(x);
 assert.equal(row(y).observations.length,2);assert.equal(row(y).displayValue,null);locked(x,y);});
test("duplicate trace",()=>{const x=xbase();x.runPerformances=[record(x),{...record(x),timeSec:2440}];const y=build(x);
 assert.deepEqual(row(y).rejectedReasons,["ambiguous_trace"]);locked(x,y);});
test("access failure distinct from reviewed empty",()=>{const x=xbase();x.runHistoryStatus="unavailable";assert.equal(row(build(x)).testingAction,"verify_access");x.runHistoryStatus="complete";assert.equal(row(build(x)).testingAction,"no_automatic_test");});
test("same dependency not independent of existing observation",()=>{const x=xbase();x.runPerformances=[record(x)];
 x.evidence=[{subjectKey:x.subjectKey,sport:"run",metric:"critical_speed",kind:"protocol_calculation",method:"cs_distance_time_maximal_trials",unit:"km/h",value:15,key:"ref-cs",dependencyKey:"ref-effort",date:"2026-12-01",context:"track",runSetting:"outdoor_track",origin:"existing_test_report",review:"accepted",provenanceReviewed:true,sensorReviewed:true,protocolReviewed:true,maximalityReviewed:true}];
 const y=build(x);assert.ok(y.profile.sharedDependencyMetricSets.some(g=>g.includes(id)&&g.includes("critical_speed")));locked(x,y);});
