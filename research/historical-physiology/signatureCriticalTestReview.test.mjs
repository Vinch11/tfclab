import test from "node:test";
import assert from "node:assert/strict";
import {reviewCriticalTestAgainstHistory,buildSignatureCriticalTestReview,linkCriticalTestCalendarDetail} from "./signatureCriticalTestReview.mjs";
const scope={sport:"run",subjectKey:"ref-athlete",asOf:"2026-03-01"};
const lap=(n,d,t,i)=>({key:"ref-lap-"+i,nominalMetres:n,distance:d,distanceUnit:"m",duration:t,durationUnit:"s",start:i*100,end:i*100+80,roleReviewed:true});
const fixture=()=>({subjectKey:scope.subjectKey,sport:"run",key:"ref-test",date:"2026-02-20",origin:"nolio_history",sourceReviewed:true,unrestricted:true,protocol:"run_3000_1500_1000",lapsComplete:true,maximalityReviewed:true,sensorReviewed:true,protocolReviewed:true,laps:[lap(3000,3000,750,1),lap(1500,1500,330,2),lap(1000,1000,190,3)]});
const race=(over={})=>({complete:true,matches:[{subjectKey:scope.subjectKey,sport:"run",date:"2026-02-01",key:"ref-race",sourceReviewed:true,unrestricted:true,origin:"competition_calendar",namedRaceReviewed:true,distance:21000,distanceUnit:"m",duration:5000,durationUnit:"s",...over}]});
const check=(t=fixture(),r=race(),s=scope)=>reviewCriticalTestAgainstHistory(s,t,r);
const denied=(r)=>{assert.equal(r.criticalSpeed,null);assert.equal(r.dPrime,null);assert.equal(r.testingWaived,false);assert.equal(r.usedForPlan,false);assert.equal(r.usedForLimiter,false);assert.equal(r.scientificCandidate,false);assert.equal(r.activationAllowed,false);};
test("synthetic contrast: longer faster prompts review, arithmetic fit only",()=>{const r=check();assert.equal(r.comparison.relation,"longer_performance_faster_review");assert.equal(r.lapIntegrity,true);assert.equal(r.fit.interpretation,"arithmetic_only_not_cs_or_d_prime");assert.equal(r.status,"review_required");denied(r)});
test("slower longer race is not proof of maximality",()=>{const r=check(fixture(),race({duration:6000}));assert.equal(r.status,"arithmetic_only");assert.equal(r.comparison.relation,"no_faster_longer_performance_observed");denied(r)});
test("distance outside +/-1% and unreviewed roles: no fit",()=>{const t=fixture();t.laps[1].distance=1530;t.laps.forEach(l=>l.roleReviewed=false);const r=check(t,{complete:false,matches:[]});assert.deepEqual(r.distanceCandidateCounts,[1,0,1]);assert.equal(r.reviewedLapCount,0);assert.equal(r.fit,null);assert.equal(r.comparison,null);assert.ok(r.reasons.includes("race_search_incomplete"));denied(r)});
test("inclusive 1% boundary is an integrity screen only",()=>{const t=fixture();t.laps[0].distance=3030;t.laps[1].distance=1485;t.laps[2].distance=1010;assert.equal(check(t).lapIntegrity,true);denied(check(t))});
test("duplicate candidate distance not cherry-picked",()=>{const t=fixture();t.laps.push(lap(1500,1502,310,4));const r=check(t);assert.deepEqual(r.distanceCandidateCounts,[1,2,1]);assert.equal(r.fit,null);denied(r)});
test("duplicate trace or unknown lap units block evidence",()=>{for(const modify of [t=>t.laps[1].key=t.laps[0].key,t=>t.laps[1].distanceUnit="km",t=>t.laps[1].durationUnit="minutes",t=>t.laps[1].duration=0,t=>t.laps[1].end=t.laps[1].start]){const t=fixture();modify(t);const r=check(t);assert.ok(r.reasons.includes("lap_metadata_invalid"));assert.equal(r.fit,null);assert.equal(r.comparison,null);denied(r)}});
test("overlapping independently selected laps cannot be fitted",()=>{const t=fixture();t.laps[1].start=t.laps[0].end;const r=check(t);assert.ok(r.reasons.includes("laps_overlap"));assert.equal(r.fit,null);denied(r)});
test("distance match is not a reviewed effort role",()=>{const t=fixture();t.laps[0].nominalMetres=1500;const r=check(t);assert.equal(r.reviewedLapCount,2);assert.equal(r.fit,null);assert.equal(r.comparison,null);denied(r)});
test("no fit if durations coincide",()=>{const t=fixture();t.laps.forEach(l=>l.duration=400);const r=check(t);assert.ok(r.reasons.includes("fit_arithmetic_invalid"));assert.equal(r.fit,null);denied(r)});
test("test scope, completeness and source review required",()=>{for(const over of [{subjectKey:"ref-other"},{sport:"bike"},{lapsComplete:false},{sourceReviewed:false},{unrestricted:false},{protocol:"other"},{date:scope.asOf},{origin:"garmin_history"}]){const r=check({...fixture(),...over});assert.ok(r.reasons.includes("test_source_unverified"));assert.equal(r.fit,null);assert.equal(r.comparison,null);denied(r)}});
test("race incomplete, empty, ambiguous: no comparison",()=>{for(const s of [{complete:false,matches:race().matches},{complete:true,matches:[]},{complete:true,matches:[...race().matches,...race().matches]}]){const r=check(fixture(),s);assert.equal(r.comparison,null);denied(r)}});
test("race wrong subject, sport, date, restriction, name, units, distance, source: no comparison",()=>{for(const over of [{subjectKey:"ref-other"},{sport:"bike"},{date:"2026-02-20"},{unrestricted:false},{namedRaceReviewed:false},{distanceUnit:"km"},{distance:5000},{duration:0},{origin:"generic_activity"},{key:"ref-test"}]){const r=check(fixture(),race(over));assert.ok(r.reasons.includes("race_reference_unverified"));assert.equal(r.comparison,null);denied(r)}});
test("unreviewed protocol, sensor or maximality never inferred from fit",()=>{const r=check({...fixture(),maximalityReviewed:false,sensorReviewed:false,protocolReviewed:false});assert.ok(r.reasons.includes("maximality_not_established"));assert.ok(r.reasons.includes("sensor_not_verified"));assert.ok(r.reasons.includes("protocol_not_verified"));denied(r)});
const record=(dependencyKey="ref-test",metric="critical_speed")=>({subjectKey:scope.subjectKey,sport:"run",date:"2026-02-20",key:"ref-value-"+metric.replaceAll("_","-"),dependencyKey,metric,value:metric==="critical_speed"?16:200,unit:metric==="critical_speed"?"km/h":"m",method:"cs_distance_time_maximal_trials",kind:"protocol_calculation",origin:"existing_test_report",context:"track",provenanceReviewed:true,sensorReviewed:true,protocolReviewed:true,maximalityReviewed:true,review:"accepted"});
const profile=(evidence=[],over={})=>buildSignatureCriticalTestReview({...scope,objective:"half_marathon",requestedTargets:["critical_speed"],coverage:{critical_speed:{history:"complete",tests:"complete"}},evidence,criticalTest:fixture(),priorRaceSearch:{complete:false,matches:[]},...over});
const metric=(r,id)=>r.profile.metrics.find(m=>m.id===id);
test("shared four views never select CS/D-prime from same test, no ranking",()=>{const r=profile([record(),record("ref-test","d_prime")]);for(const id of ["critical_speed","d_prime"]){assert.equal(metric(r,id).state,"conflicting");assert.equal(metric(r,id).displayValue,null);assert.equal(metric(r,id).testingWaived,false)}assert.equal(r.views.compass,r.profile);assert.equal(r.views.testing,r.profile);assert.equal(r.views.briefLocal,r.profile);assert.equal(r.views.hierarchy.profile,r.profile);assert.equal(r.views.hierarchy.candidateRanking,null);assert.equal(r.activationAllowed,false);denied(r.profile.criticalTestReview)});
test("an unrelated reference is not overwritten by selected-test review",()=>{const r=profile([record("ref-unrelated")]);assert.equal(metric(r,"critical_speed").displayValue,16);assert.equal(metric(r,"critical_speed").usedForPlan,false);assert.equal(r.profile.criticalTestReview.status,"review_required")});
test("existing test with missing evidence requests review not another test",()=>{const r=profile();assert.equal(metric(r,"critical_speed").testingAction,"review_source");assert.equal(metric(r,"critical_speed").displayValue,null);assert.equal(metric(r,"d_prime").testingAction,"review_source")});
test("without selected test, existing profile behavior remains",()=>{const r=profile([],{criticalTest:null});assert.equal(r.profile.criticalTestReview,undefined);assert.equal(metric(r,"critical_speed").testingAction,"discuss_targeted_test")});
test("wrong subject test cannot quarantine unrelated or correctly scoped reference",()=>{const r=profile([record()],{criticalTest:{...fixture(),subjectKey:"ref-other"}});assert.equal(metric(r,"critical_speed").displayValue,16);assert.equal(r.profile.criticalTestReview.comparison,null)});
test("reject invalid base profile",()=>{const r=profile([],{objective:"not-supported"});assert.equal(r.profile,null);assert.equal(r.activationAllowed,false)});

const normalized=()=>({subjectKey:scope.subjectKey,sport:"run",key:"ref-test",date:"2026-02-20",startTime:"09:30:00",origin:"nolio_history",
  realized:true,unrestricted:true,protocol:"run_3000_1500_1000",distance:8000,distanceUnit:"m",duration:2500,durationUnit:"s",lapsComplete:true});
test("calendar-detail linkage neither imports raw payload nor certifies roles/sensor/maximality",()=>{
  const r=normalized(),t=linkCriticalTestCalendarDetail(scope,r,{...r},fixture().laps.map(l=>({...l,rawId:"private-fixture",comment:"not exported"})));
  assert.ok(t);assert.equal(t.sourceReviewed,true);assert.equal(t.sensorReviewed,false);assert.equal(t.maximalityReviewed,false);
  assert.equal(t.laps.every(l=>l.roleReviewed===false),true);assert.equal(JSON.stringify(t).includes("private-fixture"),false);
  const review=check(t,{complete:true,matches:[]});assert.equal(review.reviewedLapCount,0);assert.equal(review.fit,null);denied(review);
});
test("calendar-detail mismatch or restricted source cannot be promoted by linkage adapter",()=>{
  const r=normalized();for(const delta of [{subjectKey:"ref-other"},{sport:"bike"},{key:"ref-other"},{date:"2026-02-19"},{startTime:"09:31:00"},
    {startTime:"25:30:00"},{distance:8001},{duration:2499},{durationUnit:"min"},{distanceUnit:"km"},{realized:false},{unrestricted:false}]){
    assert.equal(linkCriticalTestCalendarDetail(scope,r,{...r,...delta},fixture().laps),null);
  }
});
test("a questioned CS cannot survive indirectly as the standard CS/VMA ratio",()=>{
 const a=record(),b={...record("ref-vma-effort"),metric:"vma",key:"ref-vma",value:20,kind:"protocol_reference",method:"gas_exchange_vvo2max"};
 a.context="lab";b.context="lab";
 const pair={sport:"run",subjectKey:scope.subjectKey,asOf:scope.asOf,pairReviewed:true,conditionsReviewed:true,criticalTrace:a.key,aerobicTrace:b.key};
 const clean=profile([a,b],{criticalTest:null,utilizationPair:pair});
 assert.equal(metric(clean,"cs_vma").displayValue,80);
 const challenged=profile([a,b],{utilizationPair:pair});
 assert.equal(metric(challenged,"critical_speed").state,"conflicting");
 assert.equal(metric(challenged,"cs_vma").displayValue,null);
 assert.equal(metric(challenged,"cs_vma").testingAction,"review_source");
 assert.equal(challenged.profile.derivedEvidenceDependencies.some(x=>x.metric==="cs_vma"),false);
 assert.equal(challenged.views.hierarchy.candidateRanking,null);
});
