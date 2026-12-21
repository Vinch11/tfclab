import test from "node:test";
import assert from "node:assert/strict";
import {mechanicalReserveLongitudinalComparison as calc} from "./mechanicalReserveLongitudinalComparison.mjs";
const fixture = sport => {
  const bike=sport==="bike";
  const pair=(prefix,date,asOf)=>{
    const common={sport,subjectKey:"private-subject",assessmentKey:prefix,contextKey:"private-context",
      source:"protocol_test",protocolReviewed:true,maximalConfirmed:true,signalReviewed:true,freshConfirmed:true,
      unit:bike?"W":"km/h",date,firmwareKey:"private-fw",protocolVersion:"private-p",processingVersion:"private-processing",
      calibrationProcedureKey:"private-cal",calibrationReviewed:true};
    return {sport,asOf,pairReviewed:true,
      short:{...common,effortKey:prefix+"-sprint",metric:bike?"MPP":"MSS",value:bike?850:28,method:bike?"validated_maximal_sprint_power":"radar_maximal_sprint",repeatedSprintReviewed:true,...(bike?{sprintTrialStatus:"observed_valid",sprintProtocol:{family:"wingate_fixed_load",durationSec:6,peakWindowSec:.1,start:"rolling",loadPctBodyMass:7.5}}:{}),deviceKey:"private-sprint-device"},
      long:{...common,effortKey:prefix+"-ramp",metric:bike?"MAP":"vVO2max",value:bike?350:17,method:bike?"gas_exchange_map":"gas_exchange_vvo2max",deviceKey:"private-ramp-device"}};
  };
  return {comparisonReviewed:true,earlier:pair("A","2026-10-10","2026-10-11"),later:pair("B","2026-12-10","2026-12-11")};
};
for (const sport of ["run","bike"]) test(sport+" same setup descriptive delta only",()=>{
  const x=fixture(sport);x.later.short.value+=2;x.later.long.value+=1;
  const y=calc(x);
  assert.equal(y.status,"descriptive_only");
  assert.equal(y.comparison.shortChange,2);assert.equal(y.comparison.longChange,1);assert.equal(y.comparison.reserveChange,1);
  assert.equal(y.comparison.uncertainty,"not_calibrated");
  assert.equal(y.meaningfulChange,null);assert.equal(y.prescriptionAllowed,false);
  assert.equal(y.scientificCandidate,false);assert.equal(y.vlamax,null);assert.equal(y.glycolyticIndex,null);assert.equal(y.goalFit,null);
  assert.ok(!JSON.stringify(y).includes("private-"));
});
const cases=[
  ["missing comparison review",x=>x.comparisonReviewed=false,"comparison_not_reviewed"],
  ["invalid initial pair",x=>x.earlier.short.value=NaN,"earlier_pair_not_eligible"],
  ["unreviewed later sprint",x=>x.later.short.repeatedSprintReviewed=false,"later_pair_not_eligible"],
  ["other athlete",x=>{x.later.short.subjectKey=x.later.long.subjectKey="B"},"subject_mismatch"],
  ["same assessment",x=>{x.later.short.assessmentKey=x.later.long.assessmentKey="A"},"same_assessment"],
  ["other context",x=>{x.later.short.contextKey=x.later.long.contextKey="B"},"context_mismatch"],
  ["overlapping assessments",x=>{x.later.short.date=x.later.long.date="2026-10-10"},"overlap_or_nonprospective_cutoff"],
  ["earlier cutoff after later measurement",x=>x.earlier.asOf="2026-12-11","overlap_or_nonprospective_cutoff"],
  ["effort reused",x=>x.later.short.effortKey=x.earlier.short.effortKey,"reused_effort"],
  ["invalid changed method",x=>x.later.short.method="v0_video","later_pair_not_eligible"]
];
for(const kind of ["short","long"]){
  for(const field of ["deviceKey","firmwareKey","protocolVersion","processingVersion","calibrationProcedureKey"]){
    cases.push([kind+" missing "+field,x=>delete x.later[kind][field],kind+"_provenance_missing"]);
    cases.push([kind+" changed "+field,x=>x.later[kind][field]="changed",kind+"_provenance_changed"]);
  }
  cases.push([kind+" calibration not checked",x=>x.later[kind].calibrationReviewed=false,kind+"_provenance_missing"]);
}
for(const [name,mutate,reason] of cases) test("abstains: "+name,()=>{
  const x=fixture("run");mutate(x);const y=calc(x);
  assert.equal(y.status,"abstain");assert.ok(y.reasons.includes(reason),JSON.stringify(y));
  assert.equal(y.comparison,null);assert.equal(y.meaningfulChange,null);assert.equal(y.prescriptionAllowed,false);
});
test("no score injection or mutation",()=>{
  const x=fixture("bike");Object.assign(x,{meaningfulChange:true,vlamax:5,goalFit:99,glycolyticIndex:99,prescriptionAllowed:true});
  const old=JSON.stringify(x);const y=calc(x);
  assert.equal(JSON.stringify(x),old);
  for(const k of ["meaningfulChange","vlamax","goalFit","glycolyticIndex"])assert.equal(y[k],null);
  assert.equal(y.prescriptionAllowed,false);
});
test("malformed input",()=>{for(const x of [null,undefined,[],5,{}])assert.equal(calc(x).status,"abstain");});
test("sport mismatch with two separately eligible pairs",()=>{
  const x=fixture("run");x.later=fixture("bike").later;assert.ok(calc(x).reasons.includes("sport_mismatch"));
});
test("same reserve may hide both anchor changes",()=>{
  const x=fixture("run");x.later.short.value+=1;x.later.long.value+=1;const y=calc(x);
  assert.equal(y.comparison.reserveChange,0);assert.equal(y.comparison.shortChange,1);assert.equal(y.comparison.longChange,1);assert.equal(y.meaningfulChange,null);
});
for(const [field,value] of [["loadPctBodyMass",10.5],["peakWindowSec",1],["start","standing"],["durationSec",30]])test("same nominal version but differing "+field,()=>{
 const x=fixture("bike");x.later.short.sprintProtocol[field]=value;
 const y=calc(x);assert.equal(y.status,"abstain");assert.ok(y.reasons.includes("sprint_protocol_changed"));assert.equal(y.meaningfulChange,null);
});
