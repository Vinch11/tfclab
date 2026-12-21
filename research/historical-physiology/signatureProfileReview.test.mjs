import test from "node:test";
import assert from "node:assert/strict";
import {buildSignatureProfile as build,SIGNATURE_CATALOG} from "./signatureProfileReview.mjs";
const make=(sport="run",objective="half_marathon")=>({sport,objective,asOf:"2026-12-20",subjectKey:"ref-private-subject",requestedTargets:sport==="run"?["critical_speed","vma"]:sport==="bike"?["critical_power","pma"]:["css"],evidence:[],coverage:{}});
const row=(x,id,origin="existing_test_report",value=15,key="ref-row")=>{
 const c=SIGNATURE_CATALOG[x.sport][id];
 return {subjectKey:x.subjectKey,sport:x.sport,metric:id,origin,value,key,dependencyKey:"ref-effort",date:"2026-12-10",unit:c.unit,kind:c.kind,method:c.method,context:"lab",provenanceReviewed:true,sensorReviewed:true,protocolReviewed:true,maximalityReviewed:true,review:"accepted"};
};
const get=(o,id)=>o.profile.metrics.find(r=>r.id===id);
const lock=y=>{
 assert.equal(y.scientificCandidate,false);assert.equal(y.prescriptionAllowed,false);
 assert.equal(y.externalPayload,null);assert.equal(y.activationAllowed,false);
 if(y.profile){assert.equal(y.profile.score,null);assert.equal(y.profile.goalFit,null);
 assert.equal(y.views.hierarchy.candidateRanking,null);
 for(const r of y.profile.metrics){assert.equal(r.testingWaived,false);assert.equal(r.usedForPlan,false);assert.equal(r.usedForLimiter,false);}}
};
test("single canonical object used by all review views",()=>{
 const x=make();x.evidence=[row(x,"critical_speed")];const y=build(x);
 for(const v of [y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile])assert.equal(v,y.profile);
 assert.equal(get(y,"critical_speed").displayValue,15);assert.equal(get(y,"critical_speed").testingAction,"review_existing_reference");
 assert.equal(y.views.hierarchy.existingHierarchy,"unchanged");lock(y);
});
test("historical record describes what actually happened, not VMA or CS",()=>{
 const x=make();x.evidence=[row(x,"record_pace_20min","nolio_history",275)];
 const y=build(x);assert.equal(get(y,"record_pace_20min").displayValue,275);
 assert.equal(get(y,"record_pace_20min").testingAction,"describe_existing_observation");
 assert.equal(get(y,"vma").displayValue,null);assert.equal(get(y,"critical_speed").displayValue,null);lock(y);
});
test("an existing compatible test report found in Nolio enters same metric",()=>{
 const x=make();x.evidence=[row(x,"critical_speed","nolio_history",14.8)];
 const y=build(x);assert.equal(get(y,"critical_speed").testingAction,"review_existing_reference");
 assert.equal(get(y,"critical_speed").observations[0].origin,"nolio_history");lock(y);
});
test("two assessments remain distinct, no test or overwrite by date",()=>{
 const x=make();x.evidence=[row(x,"critical_speed","nolio_history",14,"ref-a"),row(x,"critical_speed","existing_test_report",15,"ref-b")];
 const y=build(x),r=get(y,"critical_speed");assert.equal(r.observations.length,2);
 assert.equal(r.displayValue,null);assert.equal(r.testingAction,"review_existing_reference");lock(y);
});
test("unavailable source not absence and no test",()=>{
 const x=make();x.coverage={vma:{history:"unavailable",tests:"complete"}};
 assert.equal(get(build(x),"vma").testingAction,"verify_access");
});
test("incomplete search asks for existing evidence first",()=>{
 const x=make();x.coverage={vma:{history:"partial",tests:"complete"}};
 assert.equal(get(build(x),"vma").testingAction,"retrieve_existing_evidence");
});
test("complete searches and named need only allow discussion",()=>{
 const x=make();x.coverage={vma:{history:"complete",tests:"complete"},mss:{history:"complete",tests:"complete"}};
 const y=build(x);assert.equal(get(y,"vma").testingAction,"discuss_targeted_test");
 assert.equal(get(y,"mss").testingAction,"not_requested");lock(y);
});
test("no history or reports prompts search; no automatic test mandate",()=>{
 const x=make();const y=build(x);assert.equal(get(y,"critical_speed").testingAction,"retrieve_existing_evidence");lock(y);
});
test("short field mean speed does not substitute for gas exchange VMA",()=>{
 const x=make();x.evidence=[row(x,"speed_6min","existing_test_report",16)];const y=build(x);
 assert.equal(get(y,"speed_6min").displayValue,16);assert.equal(get(y,"vma").displayValue,null);lock(y);
});
test("PPO terminal ramp and reported FTP separate from MAP and CP",()=>{
 const x=make("bike","bike_tt");x.evidence=[row(x,"ftp_reported","nolio_history",265,"ref-a"),row(x,"ramp_peak_power","existing_test_report",325,"ref-b")];
 const y=build(x);assert.equal(get(y,"ftp_reported").displayValue,265);assert.equal(get(y,"ramp_peak_power").displayValue,325);
 assert.equal(get(y,"critical_power").displayValue,null);assert.equal(get(y,"pma").displayValue,null);lock(y);
});
test("wearable VO2 estimate is a proxy, not laboratory reference",()=>{
 const x=make();x.evidence=[row(x,"wearable_vo2_estimate","garmin_history",55)];const y=build(x);
 assert.equal(get(y,"wearable_vo2_estimate").kind,"proxy");assert.equal(get(y,"vo2peak").displayValue,null);lock(y);
});
test("CSS for triathlon with separate swim scope",()=>{
 const x=make("swim","ironman");x.evidence=[row(x,"css","existing_test_report",100)];const y=build(x);
 assert.equal(get(y,"css").displayValue,100);lock(y);
});
test("not a common cross-sport physiology value",()=>{
 const x=make("bike","ironman");const r=row(x,"critical_power","existing_test_report",250);r.sport="run";x.evidence=[r];
 const y=build(x);assert.equal(get(y,"critical_power").displayValue,null);assert.equal(get(y,"critical_power").testingAction,"review_source");lock(y);
});
test("shared effort dependency not independent evidence",()=>{
 const x=make();x.evidence=[row(x,"critical_speed","existing_test_report",15,"ref-a"),row(x,"d_prime","existing_test_report",180,"ref-b")];
 const y=build(x);assert.deepEqual(y.profile.sharedDependencyMetricSets,[["critical_speed","d_prime"]]);
 assert.equal(y.profile.independentEvidenceEstablished,false);lock(y);
});
test("duplicate evidence key quarantines both metrics",()=>{
 const x=make();x.evidence=[row(x,"critical_speed"),row(x,"vma")];const y=build(x);
 for(const k of ["critical_speed","vma"]){assert.equal(get(y,k).state,"conflicting");assert.equal(get(y,k).displayValue,null);assert.equal(get(y,k).testingAction,"resolve_conflict");}lock(y);
});
test("deferred slots refuse raw G-Index, VLamax, Goal Fit or ratios",()=>{
 const x=make();x.evidence=[{metric:"g_index",value:93},{metric:"vlamax",value:1},{metric:"goal_fit",value:98},{metric:"cs_vma",value:.9}];
 const y=build(x);for(const k of ["g_index","vlamax","goal_fit","cs_vma"]){assert.equal(get(y,k).displayValue,null);assert.equal(get(y,k).state,"contract_or_calibration_pending");}
 assert.equal(y.profile.unrecognizedRows,4);lock(y);
});
const cases=[
 ["wrong subject",r=>r.subjectKey="ref-other"],
 ["future",r=>r.date="2026-12-21"],["same day unknown order",r=>r.date="2026-12-20"],
 ["bad date",r=>r.date="2026-11-31"],["wrong unit",r=>r.unit="m/s"],
 ["number string",r=>r.value="15"],["zero",r=>r.value=0],["infinity",r=>r.value=Infinity],
 ["history record method",r=>r.method="matched_1200s_record"],["proxy kind",r=>r.kind="proxy"],
 ["unknown context",r=>r.context="unknown"],["unknown source",r=>r.origin="other"],
 ["unreviewed protocol",r=>r.protocolReviewed=false],["unreviewed sensor",r=>r.sensorReviewed=false],
 ["unreviewed provenance",r=>r.provenanceReviewed=false],["unreviewed maximality",r=>r.maximalityReviewed=false],
 ["missing dependency",r=>delete r.dependencyKey],["private unstructured id",r=>r.key="Vincent raw id"],
 ["review pending",r=>r.review="pending"]
];
for(const [name,mutate] of cases)test("quarantine: "+name,()=>{
 const x=make();const a=row(x,"critical_speed");mutate(a);x.evidence=[a];x.coverage={critical_speed:{history:"complete",tests:"complete"}};
 const y=build(x),r=get(y,"critical_speed");assert.equal(r.displayValue,null);assert.equal(r.testingAction,"review_source");lock(y);
});
test("explicit conflict never overwritten by another valid row",()=>{
 const x=make();const r=row(x,"critical_speed","nolio_history",13,"ref-a");r.review="conflict";
 x.evidence=[r,row(x,"critical_speed","existing_test_report",16,"ref-b")];const y=build(x);
 assert.equal(get(y,"critical_speed").state,"conflicting");assert.equal(get(y,"critical_speed").displayValue,null);lock(y);
});
test("no input passthrough of athlete key, flags, arbitrary score or free text",()=>{
 const x=make();x.score=99;x.prescriptionAllowed=true;x.evidence=[row(x,"critical_speed")];x.evidence[0].name="PRIVATE-NAME";
 const before=JSON.stringify(x);const y=build(x),json=JSON.stringify(y);
 assert.equal(JSON.stringify(x),before);assert.ok(!json.includes("PRIVATE-NAME"));assert.ok(!json.includes("ref-private-subject"));lock(y);
});
test("invalid scope aborts entirely",()=>{
 for(const x of [null,undefined,{},make("bike","marathon"),make("toString","ironman"),{...make(),requestedTargets:["g_index"]}]){
  const y=build(x);assert.equal(y.status,"invalid_scope");lock(y);
 }
});
test("ambition is shared context, not a goal-fit result",()=>{
  const x=make();x.ambition={kind:"finish_time",unit:"s",value:5400};const y=build(x);
  assert.deepEqual(y.profile.ambition,x.ambition);assert.equal(y.profile.goalFit,null);lock(y);
  x.ambition={kind:"mean_power",unit:"W",value:300};assert.equal(build(x).status,"invalid_scope");
});
function reserveFixture(sport="run"){
  const x=make(sport,sport==="run"?"half_marathon":"bike_tt");
  const [shortId,longId]=sport==="run"?["mss","vma"]:["mpp","pma"];
  const s=row(x,shortId,"existing_test_report",sport==="run"?28:850,"ref-s");
  const l=row(x,longId,"existing_test_report",sport==="run"?17:350,"ref-l");
  s.dependencyKey="ref-sprint";s.effortCondition="fresh";
  if(sport==="bike"){s.sprintTrialStatus="observed_valid";s.sprintProtocol={family:"wingate_fixed_load",durationSec:6,peakWindowSec:.1,start:"rolling",loadPctBodyMass:7.5};}l.dependencyKey="ref-aerobic";
  x.evidence=[s,l];
  function anchor(r,metric){
    return {sport:x.sport,asOf:x.asOf,subjectKey:x.subjectKey,assessmentKey:"block",contextKey:"test-context",
      source:"protocol_test",protocolReviewed:true,maximalConfirmed:true,signalReviewed:true,freshConfirmed:true,
      effortKey:r.dependencyKey,date:r.date,value:r.value,unit:r.unit,method:r.method,metric,repeatedSprintReviewed:true,...(r.sprintProtocol?{sprintTrialStatus:r.sprintTrialStatus,sprintProtocol:structuredClone(r.sprintProtocol)}:{})};
  }
  x.reservePair={sport:x.sport,asOf:x.asOf,pairReviewed:true,
    short:anchor(s,sport==="run"?"MSS":"MPP"),long:anchor(l,sport==="run"?"vVO2max":"MAP")};
  return x;
}
for(const [sport,id,value] of [["run","asr",11],["bike","apr",500]]){
 test(sport+" reuses exact ASR/APR code and exposes same descriptive arithmetic",()=>{
  const x=reserveFixture(sport);const y=build(x);
  assert.equal(get(y,id).displayValue,value);assert.equal(get(y,"g_index").displayValue,null);
  assert.equal(y.profile.derivedEvidenceDependencies[0].metric,id);lock(y);
 });
}
for(const [name,mutate] of [
  ["value",x=>x.reservePair.short.value+=1],["dependency",x=>x.reservePair.short.effortKey="unmatched"],
  ["source athlete",x=>x.reservePair.long.subjectKey="ref-other"],["review",x=>x.reservePair.short.repeatedSprintReviewed=false],
  ["old cutoff",x=>x.reservePair.asOf="2026-12-19"],["second candidate",x=>x.evidence.push(row(x,"mss","nolio_history",29,"ref-multiple"))],
]){
  test("reserve remains unavailable with mismatched "+name,()=>{
    const x=reserveFixture();mutate(x);const y=build(x);assert.equal(get(y,"asr").displayValue,null);lock(y);
  });
}
test("subject key cannot masquerade as an evidence trace",()=>{
  const x=make();x.evidence=[row(x,"critical_speed","existing_test_report",15,x.subjectKey)];
  const y=build(x);assert.equal(get(y,"critical_speed").displayValue,null);
  assert.ok(!JSON.stringify(y).includes(x.subjectKey));lock(y);
});
test("unmapped records block test discussion until they are reviewed",()=>{
 const x=make();x.coverage={vma:{history:"complete",tests:"complete"}};x.evidence=[{metric:"unknown_record"}];
 const y=build(x);assert.equal(get(y,"vma").testingAction,"review_source");lock(y);
});
const N=()=>({kind:"normoxia"});
const H=(fio2=.147)=>({kind:"normobaric_hypoxia",fio2});
for(const [name,goal,source,status,display] of [
 ["goal and report unknown",undefined,undefined,"goal_not_specified",330],
 ["normoxic report and altitude goal",H(),N(),"different_context",null],
 ["altitude report and normoxic goal",N(),H(),"different_context",null],
 ["different hypoxic dose",H(.147),H(.16),"different_context",null],
 ["explicit goal and unknown report",N(),undefined,"context_not_documented",null],
 ["same dose only syntax",H(),H(),"same_declared_context_not_equivalence",330],
 ["same normoxia only syntax",N(),N(),"same_declared_context_not_equivalence",330],
]){
 test("oxygen context: "+name,()=>{
  const x=make("bike","bike_tt");x.goalOxygenContext=goal;
  x.requestedTargets=["pma"];x.coverage={pma:{history:"complete",tests:"complete"}};
  x.evidence=[{...row(x,"pma","existing_test_report",330),oxygenContext:source}];
  const y=build(x),m=get(y,"pma");
  assert.equal(m.displayValue,display);assert.equal(m.oxygenContextStatus,status);
  assert.equal(m.observations[0].value,330);assert.deepEqual(m.observations[0].oxygenContext,source??null);
  if(display===null)assert.equal(m.testingAction,"review_source");
  for(const key of ["compass","testing","briefLocal"])assert.equal(y.views[key],y.profile);
  assert.equal(y.views.hierarchy.profile,y.profile);lock(y);
 });
}
for(const bad of [{kind:"normobaric_hypoxia",fio2:14.7},{kind:"hypobaric_hypoxia",altitudeM:3000},{kind:"normoxia",note:"private input"},[]]){
 test("unknown or malformed oxygen field fails closed",()=>{
   const x=make("bike","bike_tt");x.goalOxygenContext=bad;assert.equal(build(x).profile,null);
   delete x.goalOxygenContext;x.evidence=[{...row(x,"vo2peak","existing_test_report",55),oxygenContext:bad}];
   const y=build(x),m=get(y,"vo2peak");assert.equal(m.displayValue,null);assert.equal(m.testingAction,"review_source");
   assert.equal(m.observations.length,0);lock(y);
 });
}
test("two environmental reports stay distinct, not overwritten",()=>{
 const x=make("bike","bike_tt");x.goalOxygenContext=H();x.evidence=[
 {...row(x,"ramp_peak_power","existing_test_report",390,"ref-a"),oxygenContext:N()},
 {...row(x,"ramp_peak_power","existing_test_report",330,"ref-b"),oxygenContext:H()}];
 const y=build(x),m=get(y,"ramp_peak_power");
 assert.equal(m.displayValue,null);assert.equal(m.observations.length,2);
 assert.equal(m.testingAction,"review_source");lock(y);
});
for(const [name,goal,a,b,expected] of [
 ["mixed environments",undefined,N(),H(),null],
 ["one known only",undefined,N(),undefined,null],
 ["goal mismatched",H(),N(),N(),null],
 ["goal unknown reports",H(),undefined,undefined,null],
 ["same declared",H(),H(),H(),500],
 ["same legacy unknown",undefined,undefined,undefined,500]
]){
 test("APR oxygen context: "+name,()=>{
  const x=reserveFixture("bike");x.goalOxygenContext=goal;
  x.evidence[0].oxygenContext=a;x.evidence[1].oxygenContext=b;
  const y=build(x);assert.equal(get(y,"apr").displayValue,expected);
  assert.equal(get(y,"g_index").displayValue,null);lock(y);
 });
}
test("explicit oxygen goal outside bike contract is refused",()=>{
 const x=make();x.goalOxygenContext=N();assert.equal(build(x).profile,null);
});
const I="indoor_track",O="outdoor_track";
for(const [name,goal,source,scope,status,display] of [
 ["indoor source outdoor comparison",O,I,"track","different_context",null],
 ["outdoor source indoor comparison",I,O,"track","different_context",null],
 ["generic track cannot prove indoor",I,undefined,"track","context_not_documented",null],
 ["treadmill remains separate observation",I,undefined,"treadmill","context_not_documented",null],
 ["matching explicit track only syntax",I,I,"track","same_declared_context_not_equivalence",16],
 ["no comparison requested preserves description",undefined,O,"track","goal_not_specified",16],
]){
 test("run setting: "+name,()=>{
  const x=make();x.goalRunSetting=goal;x.requestedTargets=["critical_speed"];
  x.evidence=[{...row(x,"critical_speed","existing_test_report",16),context:scope,runSetting:source}];
  const y=build(x),m=get(y,"critical_speed");
  assert.equal(m.displayValue,display);assert.equal(m.runSettingStatus,status);
  assert.equal(m.observations[0].value,16);assert.equal(m.observations[0].runSetting,source??null);
  assert.equal(m.observations[0].trace,"ref-row");assert.equal(m.observations[0].unit,"km/h");
  assert.equal(m.testingAction,display===null?"review_source":"review_existing_reference");
  for(const v of [y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile])assert.equal(v,y.profile);
  lock(y);
 });
}
for(const bad of ["track","unknown",{},["indoor_track"]]){
 test("run setting rejects malformed input "+JSON.stringify(bad),()=>{
  const x=make();x.goalRunSetting=bad;assert.equal(build(x).profile,null);
  delete x.goalRunSetting;
  x.evidence=[{...row(x,"critical_speed"),context:"track",runSetting:bad}];
  const y=build(x);assert.equal(get(y,"critical_speed").testingAction,"review_source");
  assert.equal(get(y,"critical_speed").displayValue,null);lock(y);
 });
}
test("a track label on a non-track row cannot certify setting",()=>{
 const x=make();x.goalRunSetting=I;x.evidence=[{...row(x,"critical_speed"),context:"treadmill",runSetting:I}];
 const y=build(x);assert.equal(get(y,"critical_speed").testingAction,"review_source");
 assert.equal(get(y,"critical_speed").displayValue,null);lock(y);
});
test("run setting is rejected on bike goal or evidence",()=>{
 const x=make("bike","bike_tt");x.goalRunSetting=I;assert.equal(build(x).profile,null);
 delete x.goalRunSetting;x.evidence=[{...row(x,"pma"),runSetting:I,context:"track"}];
 const y=build(x);assert.equal(get(y,"pma").testingAction,"review_source");lock(y);
});
for(const [a,b,display] of [[I,I,11],[I,O,null],[I,undefined,null]]){
 test("ASR declared track comparison keeps anchor selection constraint "+String(b),()=>{
  const x=reserveFixture();x.goalRunSetting=I;
  x.evidence[0].context="track";x.evidence[0].runSetting=a;
  x.evidence[1].context="track";x.evidence[1].runSetting=b;
  const y=build(x);assert.equal(get(y,"asr").displayValue,display);
  assert.equal(get(y,"vma").observations[0].value,17);lock(y);
 });
}
test("no track comparison requested does not invalidate distinct reviewed protocol settings",()=>{
 const x=reserveFixture();x.evidence[0].context="track";x.evidence[0].runSetting=O;
 x.evidence[1].context="treadmill";
 const y=build(x);assert.equal(get(y,"asr").displayValue,11);lock(y);
});
test("missing entire track observation still uses original source search states",()=>{
 const x=make();x.goalRunSetting=O;const y=build(x);
 assert.equal(get(y,"critical_speed").runSettingStatus,"no_observation");
 assert.equal(get(y,"critical_speed").testingAction,"retrieve_existing_evidence");lock(y);
});

const W4="lactate4mmol_power";
const LP=()=>({concentrationMmolL:4,startPowerW:100,stepPowerW:40,stageSeconds:240,sampling:"stage_end",determination:"reported"});
const w4=(x,patch={})=>({...row(x,W4,"existing_test_report",265),lactateProtocol:LP(),...patch});
test("W4 protocol report remains separate and descriptive in all views",()=>{
 const x=make("bike","bike_tt");x.evidence=[w4(x),row(x,"vo2peak","existing_test_report",60,"ref-vo2")];
 const y=build(x),m=get(y,W4);
 assert.equal(m.displayValue,265);assert.equal(m.kind,"reported");assert.equal(m.testingAction,"describe_existing_observation");
 assert.deepEqual(m.observations[0].lactateProtocol,LP());assert.equal(m.validity,"not_admitted");
 assert.deepEqual(y.profile.sharedDependencyMetricSets,[[W4,"vo2peak"]]);
 for(const id of ["lt1","lt2","mlss","critical_power","pma","ftp_reported","vlamax","g_index","goal_fit"])assert.equal(get(y,id).displayValue,null);
 for(const v of [y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile])assert.equal(v,y.profile);
 lock(y);
});
test("a protocolled W4 report found in Nolio is an observation, not a record",()=>{
 const x=make("bike","bike_tt");x.evidence=[w4(x,{origin:"nolio_history"})];const y=build(x);
 assert.equal(get(y,W4).displayValue,265);assert.equal(get(y,W4).observations[0].origin,"nolio_history");lock(y);
});

for(const [name,patch] of [
 ["missing protocol",{lactateProtocol:null}],
 ["other fixed concentration",{lactateProtocol:{...LP(),concentrationMmolL:2.5}}],
 ["IAT method",{method:"iat_stegmann"}],
 ["FTP conversion",{method:"native_dated_ftp"}],
 ["wrong units",{unit:"W/kg"}],
 ["garmin proxy",{origin:"garmin_history"}],
 ["outdoor record",{context:"route"}],
 ["wrong sport",{sport:"run"}],
 ["unknown sampling",{lactateProtocol:{...LP(),sampling:"unknown"}}],
 ["extra metadata",{lactateProtocol:{...LP(),notes:"private"}}],
 ["missing date",{date:null}],
 ["future date",{date:"2026-12-20"}],
 ["zero stage duration",{lactateProtocol:{...LP(),stageSeconds:0}}],
 ["unreviewed protocol",{protocolReviewed:false}],
 ["unreviewed sensor",{sensorReviewed:false}]
]){
 test("W4 blocks "+name,()=>{
  const x=make("bike","bike_tt");x.evidence=[w4(x,patch)];
  const y=build(x),m=get(y,W4);assert.equal(m.displayValue,null);assert.equal(m.testingAction,"review_source");
  assert.equal(m.observations.length,0);assert.equal(get(y,"lt2").displayValue,null);lock(y);
 });
}
test("W4 never creates testing target or takes over a requested CP",()=>{
 const x=make("bike","bike_tt");x.coverage={critical_power:{history:"complete",tests:"complete"}};
 x.evidence=[w4(x)];let y=build(x);
 assert.equal(get(y,"critical_power").testingAction,"discuss_targeted_test");
 assert.equal(get(y,"critical_power").displayValue,null);lock(y);
 x.requestedTargets=[W4];assert.equal(build(x).profile,null);
});
test("W4 separate dated reports remain separate, no newest overwrite",()=>{
 const x=make("bike","bike_tt");x.evidence=[w4(x),w4(x,{key:"ref-other",date:"2026-12-11",value:276,lactateProtocol:{...LP(),stepPowerW:25}})];
 const y=build(x),m=get(y,W4);
 assert.equal(m.displayValue,null);assert.equal(m.observations.length,2);
 assert.equal(m.observations[1].lactateProtocol.stepPowerW,25);lock(y);
});
test("W4 context mismatch retains observation, not selected",()=>{
 const x=make("bike","bike_tt");x.goalOxygenContext=H();x.evidence=[w4(x,{oxygenContext:N()})];
 const y=build(x),m=get(y,W4);
 assert.equal(m.displayValue,null);assert.equal(m.observations.length,1);assert.equal(m.testingAction,"review_source");lock(y);
});
test("lactate protocol cannot certify an unrelated metric",()=>{
 const x=make("bike","bike_tt");x.evidence=[{...row(x,"vo2peak"),lactateProtocol:LP()}];
 const y=build(x);assert.equal(get(y,"vo2peak").displayValue,null);
 assert.equal(get(y,"vo2peak").testingAction,"review_source");lock(y);
});
test("absent W4 does not mandate testing",()=>{
 const x=make("bike","bike_tt");x.coverage={[W4]:{history:"complete",tests:"complete"}};
 const y=build(x);assert.equal(get(y,W4).testingAction,"not_requested");lock(y);
});
const ratioFixture=(sport="run")=>{
 const x=make(sport,sport==="run"?"half_marathon":"bike_tt");
 const ids=sport==="run"?["critical_speed","vma"]:["critical_power","pma"];
 const a=row(x,ids[0],"existing_test_report",sport==="run"?15.3:270,"ref-critical");
 const b=row(x,ids[1],"existing_test_report",sport==="run"?18:360,"ref-aerobic");
 a.dependencyKey="ref-effort-critical";b.dependencyKey="ref-effort-aerobic";
 if(sport==="bike"){a.oxygenContext={kind:"normoxia"};b.oxygenContext={kind:"normoxia"};}
 x.evidence=[a,b];x.utilizationPair={sport,subjectKey:x.subjectKey,asOf:x.asOf,pairReviewed:true,conditionsReviewed:true,criticalTrace:a.key,aerobicTrace:b.key};
 return x;
};
test("CS/VMA is standard mechanical percentage with both source anchors, no score or rank",()=>{
 const x=ratioFixture(),y=build(x),m=get(y,"cs_vma");
 assert.ok(Math.abs(m.displayValue-85)<1e-10);assert.equal(m.unit,"%");
 assert.equal(m.observations[0].interpretation,"mechanical_ratio_not_fractional_vo2");
 assert.equal(m.observations[0].numerator.trace,"ref-critical");
 assert.deepEqual(y.profile.derivedEvidenceDependencies,[{metric:"cs_vma",from:["critical_speed","vma"]}]);
 for(const view of [y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile])assert.equal(view,y.profile);
 lock(y);
});
test("CP/PMA requires gas exchange MAP; no CP/FTP or CP/PPO substitution",()=>{
 const x=ratioFixture("bike"),y=build(x);
 assert.equal(get(y,"cp_pma").displayValue,75);
 for(const id of ["ftp_reported","ramp_peak_power"]){const z=ratioFixture("bike");z.evidence[1]=row(z,id,id==="ftp_reported"?"nolio_history":"existing_test_report",360,"ref-aerobic");const m=get(build(z),"cp_pma");assert.equal(m.displayValue,null);assert.equal(m.testingAction,"review_source");}
 lock(y);
});
test("6-min field speed not VMA denominator",()=>{const x=ratioFixture();x.evidence[1]=row(x,"speed_6min","existing_test_report",18,"ref-aerobic");assert.equal(get(build(x),"cs_vma").displayValue,null)});
test("unreviewed or unlinked pair, same effort, date gap, source conflict, above 100%, multiple reference prevent ratio",()=>{
 const mutations=[x=>x.utilizationPair.pairReviewed=false,x=>x.utilizationPair.conditionsReviewed=false,x=>x.utilizationPair.criticalTrace="ref-other",
 x=>x.utilizationPair.subjectKey="ref-other",x=>x.utilizationPair.asOf="2026-12-19",x=>x.utilizationPair.sport="bike",
 x=>x.evidence[1].dependencyKey=x.evidence[0].dependencyKey,x=>x.evidence[1].date="2026-11-25",
 x=>x.evidence[0].review="conflict",x=>x.evidence[0].value=18.1,
 x=>x.evidence.push({...x.evidence[0],key:"ref-duplicate-cs"}),x=>x.evidence[1].context="treadmill"];
 for(const mutate of mutations){const x=ratioFixture();mutate(x);const y=build(x);const m=get(y,"cs_vma");assert.equal(m.displayValue,null);assert.equal(m.state,"needs_review");assert.equal(m.testingAction,"review_source");lock(y)}
});
test("bike ratio abstains with unknown or different oxygen, or incompatible goal context",()=>{
 for(const mode of ["missing","different","goal"]){const x=ratioFixture("bike");
 if(mode==="missing")delete x.evidence[1].oxygenContext;
 if(mode==="different")x.evidence[1].oxygenContext={kind:"normobaric_hypoxia",fio2:0.15};
 if(mode==="goal")x.goalOxygenContext={kind:"normobaric_hypoxia",fio2:0.15};
 const y=build(x);assert.equal(get(y,"cp_pma").displayValue,null);lock(y)}
});
test("track ratio requires same documented indoor or outdoor context",()=>{
 const x=ratioFixture();x.evidence.forEach(r=>{r.context="track";r.runSetting="outdoor_track"});assert.ok(Math.abs(get(build(x),"cs_vma").displayValue-85)<1e-10);
 x.evidence[1].runSetting="indoor_track";assert.equal(get(build(x),"cs_vma").displayValue,null);
 delete x.evidence[1].runSetting;assert.equal(get(build(x),"cs_vma").displayValue,null);
});
test("an absent pair or injected scalar cannot create a standard ratio or require a test",()=>{
 const x=ratioFixture();delete x.utilizationPair;x.evidence.push({metric:"cs_vma",value:85});
 const y=build(x);assert.equal(get(y,"cs_vma").displayValue,null);assert.equal(get(y,"cs_vma").testingAction,"no_automatic_test");lock(y);
});

for(const sport of ["run","bike"]){
 const id=sport==="run"?"mss":"mpp",reserve=sport==="run"?"asr":"apr";
 for(const [condition,status] of [["post_fatigue","post_fatigue_not_fresh"],[undefined,"freshness_not_documented"],["ambiguous","freshness_not_documented"]]){
  test(sport+" fresh sprint guard: "+String(condition),()=>{
   const x=reserveFixture(sport);x.evidence[0].effortCondition=condition;
   x.requestedTargets=[id];x.coverage={[id]:{history:"complete",tests:"complete"}};
   // Even a contradictory pair attestation cannot resurrect this anchor.
   assert.equal(x.reservePair.short.freshConfirmed,true);
   const y=build(x),m=get(y,id);
   assert.equal(m.sprintConditionStatus,status);
   assert.equal(m.displayValue,null);assert.equal(m.observations.length,0);
   assert.equal(m.state,"needs_review");assert.equal(m.testingAction,"review_source");
   assert.equal(get(y,reserve).displayValue,null);assert.equal(get(y,"vlamax").displayValue,null);
   for(const v of [y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile])assert.equal(v,y.profile);
   lock(y);
  });
 }
 test(sport+" explicitly fresh declaration remains descriptive only",()=>{
  const x=reserveFixture(sport),y=build(x),m=get(y,id);
  assert.equal(m.sprintConditionStatus,"fresh_declared_not_verified");
  assert.equal(m.observations[0].effortCondition,"fresh");
  assert.equal(m.validity,"not_admitted");assert.equal(m.testingWaived,false);lock(y);
 });
 test(sport+" out-of-scope fatigue flag is not exposed",()=>{
  const x=reserveFixture(sport);x.evidence[0].subjectKey="ref-other";
  x.evidence[0].effortCondition="post_fatigue";const y=build(x),m=get(y,id);
  assert.equal(m.sprintConditionStatus,"not_observed");assert.equal(m.displayValue,null);lock(y);
 });
}
for(const [name,edit,status] of [
 ["imputed",x=>x.sprintTrialStatus="imputed","trial_imputed_not_measurement"],
 ["missing quality",x=>delete x.sprintTrialStatus,"trial_quality_not_documented"],
 ["unknown window",x=>delete x.sprintProtocol.peakWindowSec,"protocol_not_documented"],
])test("MPP review avoids selecting "+name,()=>{
 const x=reserveFixture("bike");edit(x.evidence[0]);x.requestedTargets=["mpp"];x.coverage={mpp:{history:"complete",tests:"complete"}};
 const y=build(x),m=get(y,"mpp");assert.equal(m.displayValue,null);assert.equal(m.testingAction,"review_source");
 assert.ok(m.sprintProtocolStatuses.includes(status));assert.equal(get(y,"apr").displayValue,null);
 for(const v of [y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile])assert.equal(v,y.profile);
 lock(y);
});
test("MPP mixed loads are separated and not selected",()=>{
 const x=reserveFixture("bike"); const r=structuredClone(x.evidence[0]);r.key="ref-other-sprint";r.dependencyKey="ref-other-effort";r.sprintProtocol.loadPctBodyMass=10.5;x.evidence.push(r);
 const y=build(x),m=get(y,"mpp");assert.equal(m.displayValue,null);assert.equal(m.testingAction,"review_source");
 assert.deepEqual(m.observations.map(o=>o.sprintProtocol.loadPctBodyMass),[7.5,10.5]);assert.ok(m.sprintProtocolStatuses.includes("different_sprint_protocols"));
 assert.equal(get(y,"apr").displayValue,null);lock(y);
});
test("MPP valid protocol is descriptive, reserve pair must match exact load",()=>{
 const x=reserveFixture("bike");x.reservePair.short.sprintProtocol.loadPctBodyMass=8.5;
 const y=build(x);assert.equal(get(y,"mpp").displayValue,850);assert.equal(get(y,"apr").displayValue,null);lock(y);
});

test("G-Index review distinguishes mechanical evidence from calibration",()=>{
 for(const sport of ["run","bike"]){
  const x=reserveFixture(sport),good=build(x),metric=get(good,"g_index");
  assert.equal(metric.gIndexReviewStatus,"mechanical_pair_descriptive");
  assert.equal(metric.displayValue,null);assert.equal(metric.testingAction,"no_automatic_test");
  assert.equal(metric.state,"contract_or_calibration_pending");assert.equal(metric.observations.length,0);
  for(const view of [good.views.compass,good.views.testing,good.views.briefLocal,good.views.hierarchy.profile])
    assert.equal(view.metrics.find(m=>m.id==="g_index"),metric);
  lock(good);
  delete x.reservePair;
  assert.equal(get(build(x),"g_index").gIndexReviewStatus,"anchors_need_review");
  x.evidence=[x.evidence[0]];
  assert.equal(get(build(x),"g_index").gIndexReviewStatus,"anchors_need_review");
  x.evidence[0].review="conflict";
  assert.equal(get(build(x),"g_index").gIndexReviewStatus,"anchors_need_review");
  x.evidence=[];x.evidence.push({metric:"g_index",value:93,gIndexReviewStatus:"mechanical_pair_descriptive"});
  const empty=build(x);
  assert.equal(get(empty,"g_index").gIndexReviewStatus,"anchors_not_observed");
  assert.equal(get(empty,"g_index").displayValue,null);lock(empty);
 }
 const swim=build(make("swim","ironman"));
 assert.equal(get(swim,"g_index"),undefined);lock(swim);
});

const LP_PEAK="post_sprint_lactate_peak";
const peakRow=x=>({...row(x,LP_PEAK,"existing_test_report",12.3),effortCondition:"fresh",sampledLactateProtocol:{durationSec:30,loadPctBodyMass:9.8,samplingIntervalSec:60,sampleSite:"fingertip",peakRule:"next_sample_not_higher"}});
test("sampled lactate peak appears only with evidence, never as VLamax or rank",()=>{
 const x=make("bike","bike_tt");assert.equal(get(build(x),LP_PEAK),undefined);
 x.evidence=[peakRow(x)];const y=build(x),m=get(y,LP_PEAK);
 assert.equal(m.displayValue,12.3);assert.equal(m.testingAction,"describe_existing_observation");
 assert.equal(m.observations[0].interpretation,"sampled_peak_not_glycolytic_flux");
 assert.equal(get(y,"g_index").displayValue,null);assert.equal(get(y,"vlamax").displayValue,null);assert.equal(get(y,"apr").displayValue,null);
 for(const v of [y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile])assert.equal(v,y.profile);
 lock(y);
});
for(const [name,patch] of [["undated",{date:null}],["future",{date:"2026-12-21"}],["unit",{unit:"mmol/L/s"}],["protocol",{sampledLactateProtocol:null}],["fatigued",{effortCondition:"post_fatigue"}],["freshness",{effortCondition:null}],["peak rule",{sampledLactateProtocol:{durationSec:30,loadPctBodyMass:9.8,samplingIntervalSec:60,sampleSite:"fingertip",peakRule:"modelled"}}],["sport",{sport:"run"}],["source",{origin:"garmin_history"}],["device",{context:"route"}],["unattested",{maximalityReviewed:false}]]){
 test("sampled lactate refuses "+name,()=>{
  const x=make("bike","bike_tt");x.evidence=[{...peakRow(x),...patch}];const y=build(x);
  assert.equal(get(y,LP_PEAK).displayValue,null);assert.equal(get(y,LP_PEAK).testingAction,"review_source");lock(y);
 });
}
test("two sampled peaks retain separate dates, no new delta and no scalar; conflict quarantines",()=>{
 const x=make("bike","bike_tt");x.evidence=[peakRow(x),{...peakRow(x),key:"ref-peak-2",date:"2026-12-15"}];let y=build(x);
 assert.equal(get(y,LP_PEAK).observations.length,2);assert.equal(get(y,LP_PEAK).displayValue,null);lock(y);
 x.evidence[1].review="conflict";y=build(x);assert.equal(get(y,LP_PEAK).testingAction,"resolve_conflict");assert.equal(get(y,LP_PEAK).observations.length,0);lock(y);
});
test("sampled concentration cannot trigger test request",()=>{
 const x=make("bike","bike_tt");x.requestedTargets=[LP_PEAK];assert.equal(build(x).status,"invalid_scope");
});
