import test from "node:test";
import assert from "node:assert/strict";
import {buildSignatureDurationReview as run} from "./signatureDurationReview.mjs";
import {auditRunReferenceExposure} from "./runReferenceExposureAudit.mjs";
const xbase=(sport="bike",objective="70.3")=>{
 const run=sport==="run",subjectKey="ref-own-subject";
 const base={sport,objective,subjectKey,asOf:"2026-12-20",coverage:{},requestedTargets:[],evidence:[]};
 base.evidence.push({sport,subjectKey,metric:run?"critical_speed":"critical_power",kind:"protocol_calculation",
  method:run?"cs_distance_time_maximal_trials":"cp_protocol_maximal_trials",unit:run?"km/h":"W",value:run?14.4:270,
  context:"lab",date:"2026-12-01",key:"ref-anchor",dependencyKey:"ref-anchor-effort",origin:"existing_test_report",
  provenanceReviewed:true,protocolReviewed:true,sensorReviewed:true,maximalityReviewed:true,review:"accepted"});
 return base;
};
const proof=(x,ref,day,sport=x.sport)=>({sport,subjectKey:x.subjectKey,origin:"existing_test_report",review:"accepted",
  sensorReviewed:true,protocolReviewed:true,provenanceReviewed:true,contextReviewed:true,
  protocol:"ref-protocol",date:day,evidenceRefs:[ref]});
const anchor=x=>({kind:x.sport==="run"?"CS":"CP",value:x.sport==="run"?4:270,unit:x.sport==="run"?"m/s":"W",
  method:x.evidence[0].method,protocol:"ref-anchor-protocol",date:"2026-12-01",evidenceRefs:["ref-anchor"]});
function tte(x,stop="exhaustion"){return {...proof(x,"ref-tte","2026-12-03"),kind:"observed",minutes:40,context:"fresh",
  continuous:true,atReference:true,stop,anchor:anchor(x),...(x.sport==="run"?{realizedExposure:{distanceM:9600,durationSec:2400,trace:"ref-tte"}}:{})};}
function dur(x,kind="paired"){
 const post=x.sport==="run"&&["70.3","ironman"].includes(x.objective),loadSport=post?"bike":x.sport;
 const common={...proof(x,"ref-dur","2026-12-06"),kind,context:post?"post_bike":"same_sport",loadRef:"ref-load",loadDate:"2026-12-06",
 preloadMinutes:120,comparable:true,loadEvidence:{...proof(x,"ref-load","2026-12-06",loadSport),durationMin:120,completed:true}};
 if(kind==="decoupling")return {...common,pct:8.2};
 const run=x.sport==="run";
 return {...common,fresh:{...proof(x,"ref-fresh","2026-12-04"),condition:"fresh",metric:run?"mean_speed":"mean_power",unit:run?"m/s":"W",value:run?5:300,durationSec:1200},
 fatigued:{...proof(x,"ref-fatigued","2026-12-06"),condition:"fatigued",metric:run?"mean_speed":"mean_power",unit:run?"m/s":"W",value:run?4.5:270,durationSec:1200}};
}
const get=(y,id)=>y.profile.metrics.find(r=>r.id===id);
function locked(y){assert.equal(y.prescriptionAllowed,false);assert.equal(y.scientificCandidate,false);assert.equal(y.activationAllowed,false);
 assert.equal(y.externalPayload,null);assert.equal(y.views.compass,y.profile);assert.equal(y.views.testing,y.profile);assert.equal(y.views.briefLocal,y.profile);
 assert.equal(y.views.hierarchy.profile,y.profile);assert.equal(y.views.hierarchy.candidateRanking,null);assert.equal(y.profile.score,null);
 for(const m of y.profile.metrics){assert.equal(m.usedForLimiter,false);assert.equal(m.usedForPlan,false);assert.equal(m.testingWaived,false);}}
test("paired independent observations in all four views",()=>{
 const x=xbase();x.tte=tte(x);x.durability=dur(x);const y=run(x);
 assert.equal(get(y,"tte").state,"observed_tte_unvalidated");assert.equal(get(y,"tte").displayValue,40);
 assert.equal(get(y,"durability").state,"paired_change_unvalidated");assert.ok(Math.abs(get(y,"durability").displayValue-10)<1e-8);
 assert.deepEqual(y.profile.derivedEvidenceDependencies,[{metric:"tte",from:["critical_power"]}]);locked(y);
});
test("planned stop is explicitly a lower bound, not an exact TTE",()=>{
 const x=xbase();x.tte=tte(x,"planned");const y=run(x);const m=get(y,"tte");
 assert.equal(m.state,"lower_bound");assert.equal(m.displayValue,null);assert.equal(m.observations[0].value,40);
 assert.equal(m.observations[0].relation,"at_least");locked(y);
});
test("decoupling shows proxy not scalar durability",()=>{
 const x=xbase();x.durability=dur(x,"decoupling");const y=run(x),m=get(y,"durability");
 assert.equal(m.state,"proxy_only");assert.equal(m.displayValue,null);assert.equal(m.observations[0].value,8.2);locked(y);
});
test("triathlon CAP explicitly requires post-bike load",()=>{
 const x=xbase("run","ironman");x.tte=tte(x);x.durability=dur(x);const y=run(x);
 assert.equal(get(y,"tte").displayValue,40);assert.equal(get(y,"durability").observations[0].context,"post_bike");locked(y);
});
test("marathon CAP same sport, no post-bike inference",()=>{
 const x=xbase("run","marathon");x.durability=dur(x);const y=run(x);
 assert.equal(get(y,"durability").state,"paired_change_unvalidated");assert.equal(get(y,"durability").observations[0].context,"same_sport");locked(y);
});
test("estimation refused, no numeric TTE",()=>{const x=xbase();x.tte={kind:"estimated",minutes:55};const y=run(x);
 assert.equal(get(y,"tte").state,"estimate_not_admitted");assert.equal(get(y,"tte").displayValue,null);locked(y);});
test("shared effort is not two independent signals",()=>{
 const x=xbase();x.tte=tte(x);
 x.durability=dur(x);x.durability.fresh.evidenceRefs=["ref-tte"];const y=run(x);
 assert.deepEqual(y.profile.sharedDependencyMetricSets,[["durability","tte"]]);assert.equal(y.profile.independentEvidenceEstablished,false);locked(y);
});
test("same anchor needed for TTE-derived durability",()=>{
 const x=xbase();x.durability=dur(x);for(const q of [x.durability.fresh,x.durability.fatigued]){
  q.metric="tte";q.unit="min";q.value=q.condition==="fresh"?40:35;q.anchor=anchor(x);q.stop="exhaustion";q.continuous=true;q.atReference=true;
 }
 const y=run(x);assert.equal(get(y,"durability").state,"paired_change_unvalidated");
 assert.deepEqual(y.profile.derivedEvidenceDependencies,[{metric:"durability",from:["critical_power"]}]);locked(y);
});
const cases=[
 ["missing anchor",x=>delete x.tte.anchor,"tte"],["anchor mismatch",x=>x.tte.anchor.value=290,"tte"],
 ["anchor source mismatch",x=>x.tte.anchor.evidenceRefs=["ref-other"],"tte"],
 ["future test",x=>x.tte.date="2026-12-21","tte"],["wrong athlete",x=>x.tte.subjectKey="ref-other","tte"],
 ["noncontinuous",x=>x.tte.continuous=false,"tte"],["no maximal stop confirmation",x=>x.tte.stop="unknown","tte"],
 ["unsafe identifier",x=>x.tte.protocol="private name","tte"],["unreviewed sensor",x=>x.tte.sensorReviewed=false,"tte"],
 ["identical anchor and effort",x=>x.tte.evidenceRefs=["ref-anchor"],"tte"],
 ["no load proof",x=>delete x.durability.loadEvidence,"durability"],["planned load",x=>x.durability.loadEvidence.completed=false,"durability"],
 ["wrong load sport",x=>x.durability.loadEvidence.sport="run","durability"],
 ["load duration mismatch",x=>x.durability.loadEvidence.durationMin=60,"durability"],
 ["fresh after load",x=>x.durability.fresh.date="2026-12-07","durability"],
 ["future fatigue",x=>x.durability.fatigued.date="2026-12-21","durability"],
 ["no comparable efforts",x=>x.durability.comparable=false,"durability"],
 ["different duration",x=>x.durability.fatigued.durationSec=600,"durability"],
 ["different method",x=>x.durability.fatigued.protocol="ref-another","durability"],
 ["same effort reused",x=>x.durability.fatigued.evidenceRefs=x.durability.fresh.evidenceRefs,"durability"],
 ["fatigued wrong athlete",x=>x.durability.fatigued.subjectKey="ref-other","durability"],
 ["load masquerades as fresh effort",x=>x.durability.fresh.evidenceRefs=["ref-load"],"durability"],
 ["mismatched context",x=>x.durability.context="post_bike","durability"]
];
for(const [name,mutate,id] of cases)test("quarantine: "+name,()=>{
 const x=xbase();x.tte=tte(x);x.durability=dur(x);mutate(x);const y=run(x);
 assert.equal(get(y,id).state,"review_required");assert.equal(get(y,id).displayValue,null);assert.equal(get(y,id).observations.length,0);locked(y);
});
test("observation_only never infers a goal, unsupported swim unchanged",()=>{
 const x=xbase();x.objective="observation_only";x.tte=tte(x);const y=run(x);
 assert.equal(get(y,"tte").displayValue,null);locked(y);
});
test("no passthrough of subject identifier or free text, no mutation",()=>{
 const x=xbase();x.tte=tte(x);x.tte.arbitrary="PRIVATE TXT";x.prescriptionAllowed=true;
 const before=JSON.stringify(x);const y=run(x);assert.equal(JSON.stringify(x),before);
 assert.ok(!JSON.stringify(y).includes(x.subjectKey));assert.ok(!JSON.stringify(y).includes("PRIVATE TXT"));locked(y);
});
test("a questioned CS test cannot become a TTE anchor through the duration adapter",()=>{
 const x=xbase("run","marathon");x.tte=tte(x);x.durability=dur(x);
 x.criticalTest={key:"ref-anchor-effort",subjectKey:x.subjectKey,sport:"run",date:"2026-12-01",protocol:"run_3000_1500_1000",origin:"nolio_history",sourceReviewed:true,unrestricted:true,lapsComplete:false};
 x.priorRaceSearch={complete:false,matches:[]};
 const y=run(x);
 assert.equal(get(y,"critical_speed").state,"conflicting");assert.equal(get(y,"tte").state,"review_required");
 assert.equal(get(y,"tte").displayValue,null);
 assert.equal(get(y,"durability").state,"paired_change_unvalidated");
 assert.equal(y.profile.criticalTestReview.status,"review_required");locked(y);
});
test("a questioned test cannot become an anchor for TTE-derived durability",()=>{
 const x=xbase("run","marathon");
 x.durability=dur(x);
 for(const q of [x.durability.fresh,x.durability.fatigued]){q.metric="tte";q.unit="min";q.value=q.condition==="fresh"?40:35;q.anchor=anchor(x);q.stop="exhaustion";q.continuous=true;q.atReference=true;}
 x.criticalTest={key:"ref-anchor-effort",subjectKey:x.subjectKey,sport:"run",date:"2026-12-01",protocol:"run_3000_1500_1000",origin:"nolio_history",sourceReviewed:true,unrestricted:true,lapsComplete:false};
 const y=run(x);
 assert.equal(get(y,"durability").state,"review_required");assert.equal(get(y,"durability").displayValue,null);locked(y);
});
for(const [sport,goal,source,ok] of [
 ["run","indoor_track","indoor_track",true],
 ["run","outdoor_track","indoor_track",false],
 ["run","outdoor_track",undefined,false],
 ["bike",{kind:"normoxia"},{kind:"normoxia"},true],
 ["bike",{kind:"normobaric_hypoxia",fio2:.147},{kind:"normoxia"},false],
 ["bike",{kind:"normoxia"},undefined,false],
]){
 test("TTE anchor context cannot bypass comparison "+sport+" "+JSON.stringify(source)+" "+ok,()=>{
  const x=xbase(sport,sport==="run"?"marathon":"bike_tt");
  if(sport==="run"){x.goalRunSetting=goal;x.evidence[0].context="track";x.evidence[0].runSetting=source;}
  else{x.goalOxygenContext=goal;x.evidence[0].oxygenContext=source;}
  x.tte=tte(x);const y=run(x);
  assert.equal(get(y,"tte").state,ok?"observed_tte_unvalidated":"review_required");
  assert.equal(get(y,"tte").displayValue,ok?40:null);
  assert.equal(get(y,sport==="run"?"critical_speed":"critical_power").observations.length,1);
  assert.equal(y.profile.derivedEvidenceDependencies.length,ok?1:0);locked(y);
 });
}
test("paired TTE durability cannot bypass wrong track context anchor",()=>{
 const x=xbase("run","marathon");x.goalRunSetting="outdoor_track";
 x.evidence[0].context="track";x.evidence[0].runSetting="indoor_track";x.durability=dur(x);
 for(const q of [x.durability.fresh,x.durability.fatigued]){
  q.metric="tte";q.unit="min";q.value=q.condition==="fresh"?40:35;q.anchor=anchor(x);q.stop="exhaustion";q.continuous=true;q.atReference=true;
 }
 const y=run(x);assert.equal(get(y,"durability").state,"review_required");
 assert.equal(get(y,"durability").displayValue,null);
 assert.equal(get(y,"critical_speed").observations.length,1);
 assert.deepEqual(y.profile.derivedEvidenceDependencies,[]);locked(y);
});

function runTtePair(x){
 x.durability=dur(x);
 for(const q of [x.durability.fresh,x.durability.fatigued]){
  q.metric="tte";q.unit="min";q.value=q.condition==="fresh"?40:35;
  q.anchor=anchor(x);q.stop="exhaustion";q.continuous=true;q.atReference=true;
  q.realizedExposure={distanceM:q.value*60*4,durationSec:q.value*60,trace:q.evidenceRefs[0]};
 }
}
test("mechanical consistency does not admit a reference",()=>{
 assert.equal(auditRunReferenceExposure(1000,250,4).status,"mechanically_consistent_only");
 assert.equal(auditRunReferenceExposure(1031,250,4).consistent,false);
 assert.equal(auditRunReferenceExposure(1030,250,4).consistent,true);
 for(const v of [null,NaN,Infinity,-1,0,"1000"])assert.equal(auditRunReferenceExposure(v,250,4).consistent,false);
});
for(const [name,mutate,reason] of [
 ["missing exposure",x=>delete x.tte.realizedExposure,"run_exposure_source_required"],
 ["wrong trace",x=>x.tte.realizedExposure.trace="ref-other","run_exposure_source_required"],
 ["missing distance",x=>delete x.tte.realizedExposure.distanceM,"run_exposure_source_required"],
 ["wrong units or scale",x=>x.tte.realizedExposure.distanceM=9.6,"run_exposure_distance_conflict"],
 ["duration mismatch",x=>x.tte.realizedExposure.durationSec=2300,"run_exposure_duration_conflict"],
 ["incompatible distance despite accepted atReference",x=>x.tte.realizedExposure.distanceM=7800,"run_exposure_distance_conflict"],
 ["bound also requires realized intensity",x=>{x.tte.stop="planned";x.tte.realizedExposure.distanceM=11000},"run_exposure_distance_conflict"]
]){
 test("run exposure quarantine: "+name,()=>{
  const x=xbase("run","marathon");x.tte=tte(x);mutate(x);const y=run(x),m=get(y,"tte");
  assert.equal(m.state,"review_required");assert.equal(m.reviewReason,reason);assert.equal(m.displayValue,null);
  assert.equal(m.testingAction,"review_source");assert.equal(m.observations.length,0);
  assert.equal(get(y,"critical_speed").observations.length,1);locked(y);
 });
}
test("mechanically consistent CAP planned bound remains a bound",()=>{
 const x=xbase("run","marathon");x.tte=tte(x,"planned");const y=run(x),m=get(y,"tte");
 assert.equal(m.state,"lower_bound");assert.equal(m.displayValue,null);assert.equal(m.observations[0].value,40);locked(y);
});
test("paired CAP TTE durability: both realized exposures required",()=>{
 const x=xbase("run","marathon");runTtePair(x);let y=run(x);
 assert.equal(get(y,"durability").state,"paired_change_unvalidated");locked(y);
 x.durability.fatigued.realizedExposure.distanceM=6000;y=run(x);
 assert.equal(get(y,"durability").state,"review_required");assert.equal(get(y,"durability").displayValue,null);
 assert.equal(get(y,"durability").reviewReason,"run_exposure_distance_conflict");locked(y);
});
test("paired CAP TTE durability: missing fresh source prevents derived change",()=>{
 const x=xbase("run","marathon");runTtePair(x);delete x.durability.fresh.realizedExposure;const y=run(x);
 assert.equal(get(y,"durability").state,"review_required");assert.equal(get(y,"durability").reviewReason,"run_exposure_source_required");
 assert.equal(get(y,"durability").displayValue,null);locked(y);
});
