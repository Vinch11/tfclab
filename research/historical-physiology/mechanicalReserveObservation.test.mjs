import test from "node:test";
import assert from "node:assert/strict";
import {mechanicalReserveObservation as calc, MAX_PAIR_GAP_DAYS} from "./mechanicalReserveObservation.mjs";
const fixture = sport => {
  const bike = sport === "bike";
  const common = {sport, subjectKey:"synthetic-A", assessmentKey:"test-block", contextKey:"test-context",
    unit:bike?"W":"km/h", source:"protocol_test", protocolReviewed:true, maximalConfirmed:true, signalReviewed:true, freshConfirmed:true, date:"2026-12-05"};
  return {sport, asOf:"2026-12-20", pairReviewed:true,
    short:{...common, effortKey:"sprint", metric:bike?"MPP":"MSS", value:bike?850:28, method:bike?"validated_maximal_sprint_power":"radar_maximal_sprint", repeatedSprintReviewed:true,...(bike?{sprintTrialStatus:"observed_valid",sprintProtocol:{family:"wingate_fixed_load",durationSec:6,peakWindowSec:.1,start:"rolling",loadPctBodyMass:7.5}}:{})},
    long:{...common, effortKey:"ramp", metric:bike?"MAP":"vVO2max", value:bike?350:17, method:bike?"gas_exchange_map":"gas_exchange_vvo2max", date:"2026-12-12"}};
};
for (const [sport, type, diff, unit] of [["run","ASR",11,"km/h"],["bike","APR",500,"W"]]) {
  test(sport+" retains both anchors, emits arithmetic only", () => {
    const x=fixture(sport);
    const y=calc(x);
    assert.equal(y.status,"descriptive_only"); assert.equal(y.observation.type,type);
    assert.equal(y.observation.difference,diff); assert.equal(y.observation.unit,unit);
    assert.equal(y.observation.shortToLongRatio,x.short.value/x.long.value);
    assert.equal(y.observation.short.value,x.short.value); assert.equal(y.observation.long.value,x.long.value);
    assert.equal(y.observation.pairGapDays,7); assert.equal(y.observation.uncertainty,"not_calibrated");
    assert.equal(y.scientificCandidate,false); assert.equal(y.prescriptionAllowed,false);
    for(const k of ["goalFit","glycolyticIndex","vlamax"]) assert.equal(y[k],null);
    assert.ok(!JSON.stringify(y).includes("synthetic-A"));
  });
}
const cases = [
  ["missing anchor",x=>delete x.short,"missing_anchor"],
  ["swimming unsupported",x=>x.sport="swim","unsupported_sport"],
  ["cross sport",x=>x.long.sport="bike","sport_mismatch"],
  ["other athlete",x=>x.short.subjectKey="synthetic-B","subject_mismatch"],
  ["missing athlete",x=>delete x.short.subjectKey,"subject_mismatch"],
  ["other assessment",x=>x.long.assessmentKey="another","assessment_mismatch"],
  ["other context",x=>x.short.contextKey="other-device","context_mismatch"],
  ["same effort",x=>x.short.effortKey=x.long.effortKey,"independent_efforts_required"],
  ["unit mismatch",x=>x.long.unit="m/s","unit_mismatch"],
  ["FTP/CS substituted",x=>x.long.metric="CS","wrong_anchor"],
  ["6 minute estimated vVO2max",x=>x.long.method="six_minute_record","unsupported_method"],
  ["raw GPS one-second peak",x=>x.short.method="gps_peak_1s","unsupported_method"],
  ["historical record",x=>x.short.source="nolio_record","unconfirmed_protocol"],
  ["unreviewed protocol",x=>x.long.protocolReviewed=false,"unconfirmed_protocol"],
  ["nonmaximal",x=>x.long.maximalConfirmed=false,"unconfirmed_protocol"],
  ["bad sensor",x=>x.short.signalReviewed=false,"unconfirmed_protocol"],
  ["fatigued ramp",x=>x.long.freshConfirmed=false,"unconfirmed_protocol"],
  ["unreplicated sprint",x=>x.short.repeatedSprintReviewed=false,"unconfirmed_sprint"],
  ["pair not reviewed",x=>x.pairReviewed=false,"pair_not_reviewed"],
  ["NaN",x=>x.short.value=NaN,"invalid_value"],
  ["infinity",x=>x.long.value=Infinity,"invalid_value"],
  ["numeric string",x=>x.long.value="17","invalid_value"],
  ["zero",x=>x.long.value=0,"invalid_value"],
  ["negative reserve",x=>x.long.value=29,"nonpositive_reserve"],
  ["equal anchors",x=>x.long.value=28,"nonpositive_reserve"],
  ["invalid date",x=>x.short.date="2026-11-31","invalid_date"],
  ["future measurement",x=>x.short.date="2026-12-21","future_anchor"],
  ["stale pairing",x=>x.short.date="2026-11-27","pair_gap"],
  ["invalid cutoff",x=>x.asOf="today","invalid_date"],
  ["overflow",x=>{x.short.value=Number.MAX_VALUE;x.long.value=Number.MIN_VALUE},"invalid_derived_value"],
];
for(const [name,mutate,reason] of cases) test("abstains: "+name,()=>{
  const x=fixture("run"); mutate(x); const y=calc(x);
  assert.equal(y.status,"abstain"); assert.ok(y.reasons.includes(reason),JSON.stringify(y));
  assert.equal(y.observation,null); assert.equal(y.prescriptionAllowed,false);
  assert.equal(y.glycolyticIndex,null); assert.equal(y.goalFit,null); assert.equal(y.vlamax,null);
});
test("pair gap exactly at experimental boundary",()=>{
  assert.equal(MAX_PAIR_GAP_DAYS,14);
  const x=fixture("run"); x.short.date="2026-11-28"; assert.equal(calc(x).status,"descriptive_only");
});
test("malformed input and prototype sport names fail closed",()=>{
  for(const x of [null,undefined,42,[],{sport:"toString"},{sport:"__proto__"}]) assert.equal(calc(x).status,"abstain");
});
test("athlete-supplied scores or flags never pass through",()=>{
  const x=fixture("bike"); Object.assign(x,{glycolyticIndex:100,vlamax:1.5,goalFit:99,prescriptionAllowed:true,scientificCandidate:true});
  x.short.athleteName="private-synthetic"; const y=calc(x);
  assert.equal(y.prescriptionAllowed,false); assert.equal(y.scientificCandidate,false);
  assert.equal(y.glycolyticIndex,null); assert.equal(y.vlamax,null); assert.equal(y.goalFit,null);
  assert.ok(!JSON.stringify(y).includes("private-synthetic"));
});
test("bike 815W isolated 1s record is not a protocolled MPP",()=>{
  const x=fixture("bike"); x.short.value=815; x.short.source="nolio_record"; x.short.repeatedSprintReviewed=false;
  assert.equal(calc(x).status,"abstain");
});
test("bike P5 and post-load terminal power are not MAP",()=>{
  for(const method of ["five_minute_record","post_load_ramp"]){const x=fixture("bike"); x.long.method=method;assert.equal(calc(x).status,"abstain");}
});

test("old assessment remains explicitly dated, never current or prescriptive",()=>{
  const x=fixture("run"); x.asOf="2027-12-20"; const y=calc(x);
  assert.equal(y.status,"descriptive_only"); assert.equal(y.observation.asOf,x.asOf);
  assert.ok(y.observation.shortAgeDays>365); assert.ok(y.observation.longAgeDays>365);
  assert.equal(y.prescriptionAllowed,false);
});
test("does not mutate the source anchors",()=>{
  const x=fixture("run"); const before=JSON.stringify(x); calc(x); assert.equal(JSON.stringify(x),before);
});
for(const [name,edit,reason] of [
 ["imputed",x=>x.sprintTrialStatus="imputed","trial_imputed_not_measurement"],
 ["invalid",x=>x.sprintTrialStatus="invalid","trial_invalid"],
 ["unknown quality",x=>delete x.sprintTrialStatus,"trial_quality_not_documented"],
 ["unknown load",x=>delete x.sprintProtocol.loadPctBodyMass,"protocol_not_documented"],
 ["unknown window",x=>delete x.sprintProtocol.peakWindowSec,"protocol_not_documented"],
 ["oversize window",x=>x.sprintProtocol.peakWindowSec=7,"protocol_not_documented"],
 ["unexpected content",x=>x.sprintProtocol.note="private-raw","protocol_not_documented"],
])test("bike sprint provenance "+name,()=>{
 const x=fixture("bike");edit(x.short);const y=calc(x);
 assert.equal(y.status,"abstain");assert.ok(y.reasons.includes(reason));assert.equal(y.prescriptionAllowed,false);
 assert.equal(y.observation,null);assert.equal(y.glycolyticIndex,null);
});
