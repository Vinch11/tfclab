/** TFCL Signature — local, source-bound adapter of existing TTE / durability
 * research semantics. Never estimates TTE, waives testing, or admits ranks.
 * Origin/review attestations are not original source verification.
 */
import {buildSignatureCriticalTestReview} from "./signatureCriticalTestReview.mjs";
import {projectTteDurability} from "./tteDurabilityProjection.mjs";
import {auditRunReferenceExposure} from "./runReferenceExposureAudit.mjs";
const freeze=Object.freeze;
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
const positive=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const origins=["nolio_history","garmin_history","existing_test_report"];
const goals=["5k","10k","half_marathon","marathon","ultra","bike_tt","70.3","ironman"];
const anchors={run:{CS:"critical_speed"},bike:{CP:"critical_power",FTP:"ftp_reported"}};
const mkRefs=(r,subject)=>Array.isArray(r)&&r.length>0&&new Set(r).size===r.length&&r.every(x=>opaque(x)&&x!==subject);
const safeProtocol=(r,subject)=>opaque(r)&&r!==subject;
const attest=(r,s,sport)=>r&&r.subjectKey===s.subjectKey&&r.sport===sport&&origins.includes(r.origin)&&
  r.review==="accepted"&&r.provenanceReviewed===true&&r.protocolReviewed===true&&r.sensorReviewed===true&&r.contextReviewed===true&&safeProtocol(r.protocol,s.subjectKey);
const proof=(r,s,sport)=>attest(r,s,sport)&&date(r.date)&&r.date<s.asOf&&mkRefs(r.evidenceRefs,s.subjectKey);
const overlap=(a,b)=>a.some(x=>b.includes(x));
function linkAnchor(a,s,base,day){
  if(!a||!Object.hasOwn(anchors[s.sport],a.kind)||!date(a.date)||a.date>=day||
     !positive(a.value)||!safeProtocol(a.protocol,s.subjectKey)||!mkRefs(a.evidenceRefs,s.subjectKey)||a.evidenceRefs.length!==1)return null;
  const id=anchors[s.sport][a.kind],m=base.metrics.find(x=>x.id===id);
  if(m?.state!=="existing_descriptive")return null;
  const v=m.observations.find(x=>x.trace===a.evidenceRefs[0]&&x.date===a.date&&x.method===a.method);
  if(!v)return null;
  // An explicitly requested comparison setting must not be bypassed through a trace link.
  if(s.sport==="run"&&base.goalRunSetting&&v.runSetting!==base.goalRunSetting)return null;
  const oxygen=base.goalOxygenContext;
  if(s.sport==="bike"&&oxygen&&(!v.oxygenContext||v.oxygenContext.kind!==oxygen.kind||v.oxygenContext.fio2!==oxygen.fio2))return null;
  const compatible=s.sport==="bike"?v.unit==="W"&&a.unit==="W"&&v.value===a.value:
    v.unit==="km/h"&&a.unit==="m/s"&&Math.abs(v.value/3.6-a.value)<=1e-8;
  return compatible?{id,observation:v}:null;
}
function realizedRunExposure(r,minutes){
  const q=r.realizedExposure;
  if(!q||!positive(q.distanceM)||!positive(q.durationSec)||!opaque(q.trace)||
     !r.evidenceRefs.includes(q.trace))return "run_exposure_source_required";
  if(!positive(minutes)||Math.abs(q.durationSec-minutes*60)>1e-8)return "run_exposure_duration_conflict";
  const audit=auditRunReferenceExposure(q.distanceM,q.durationSec,r.anchor?.value);
  return audit.consistent?null:"run_exposure_distance_conflict";
}
function checkedTte(t,s,base){
  if(!t)return {state:"missing",r:null,links:[]};
  if(t.kind==="estimated")return {state:"estimate_not_admitted",r:null,links:[]};
  if(!proof(t,s,s.sport)||t.context!=="fresh")return {state:"review_required",r:null,links:[]};
  const link=linkAnchor(t.anchor,s,base,t.date);
  if(!link||overlap(t.evidenceRefs,t.anchor.evidenceRefs))return {state:"review_required",r:null,links:[]};
  if(s.sport==="run"){
    const reviewReason=realizedRunExposure(t,t.minutes);
    if(reviewReason)return {state:"review_required",r:null,links:[],reviewReason};
  }
  return {state:"ready",r:t,links:[link.id]};
}
function checkedLoad(d,s,expectedSport){
  const q=d.loadEvidence;
  return proof(q,s,expectedSport)&&q.date===d.loadDate&&q.durationMin===d.preloadMinutes&&
    positive(q.durationMin)&&q.completed===true&&q.evidenceRefs.length===1&&q.evidenceRefs[0]===d.loadRef;
}
function checkedDurability(d,s,base){
  if(!d)return {state:"missing",r:null,links:[]};
  const postBike=s.sport==="run"&&["70.3","ironman"].includes(s.objective);
  const expected=postBike?"post_bike":"same_sport",loadSport=postBike?"bike":s.sport;
  const fail={state:"review_required",r:null,links:[]};
  if(!attest(d,s,s.sport)||d.context!==expected||!date(d.loadDate)||d.loadDate>=s.asOf||
     !checkedLoad(d,s,loadSport)||d.comparable!==true)return fail;
  if(d.kind==="decoupling"){
    if(!proof(d,s,s.sport)||d.date!==d.loadDate||d.evidenceRefs.includes(d.loadRef))return fail;
    return {state:"ready",r:d,links:[]};
  }
  if(d.kind!=="paired")return fail;
  const a=d.fresh,b=d.fatigued;
  if(!proof(a,s,s.sport)||!proof(b,s,s.sport)||a.condition!=="fresh"||b.condition!=="fatigued"||
     a.date>=d.loadDate||d.loadDate>b.date||overlap(a.evidenceRefs,b.evidenceRefs)||
     a.evidenceRefs.includes(d.loadRef)||b.evidenceRefs.includes(d.loadRef))return fail;
  const links=[];
  if(a.metric==="tte"){
    const la=linkAnchor(a.anchor,s,base,a.date),lb=linkAnchor(b.anchor,s,base,b.date);
    if(!la||!lb||overlap(a.evidenceRefs,a.anchor.evidenceRefs)||overlap(b.evidenceRefs,b.anchor.evidenceRefs)||
       a.anchor.evidenceRefs.includes(d.loadRef)||b.anchor.evidenceRefs.includes(d.loadRef))return fail;
    if(s.sport==="run"){
      const reviewReason=realizedRunExposure(a,a.value)||realizedRunExposure(b,b.value);
      if(reviewReason)return {...fail,reviewReason};
    }
    links.push(la.id,lb.id);
  }
  return {state:"ready",r:d,links:[...new Set(links)]};
}
const sourceSummary=r=>freeze({date:r.date,origin:r.origin,trace:freeze([...r.evidenceRefs])});
function row(old,a,state,checked){
  if(state==="missing")return old;
  const kind=old.id==="tte"?"tte":"durability";
  const value=a?.value;
  const supported=["lower_bound","observed_tte_unvalidated","paired_change_unvalidated","proxy_only"].includes(state)&&Number.isFinite(value);
  let observations=[];
  if(supported){
    const r=checked.r;
    const common={value,unit:a.unit,interpretation:state,evidenceStatus:"caller_attested_not_independently_verified"};
    if(kind==="tte") observations=[freeze({...common,source:sourceSummary(r),
      reference:freeze({kind:a.reference,value:a.referenceValue,unit:a.referenceUnit,date:r.anchor.date,trace:freeze([...r.anchor.evidenceRefs])}),
      relation:state==="lower_bound"?"at_least":"observed_time_to_exhaustion"})];
    else if(state==="proxy_only")observations=[freeze({...common,source:sourceSummary(r),
      relation:"cardiac_decoupling_proxy_not_durability",context:r.context,load:freeze({...sourceSummary(r.loadEvidence),minutes:r.preloadMinutes})})];
    else observations=[freeze({...common,relation:"paired_change_not_a_score",metric:a.metric,context:a.context,
      fresh:freeze({...sourceSummary(r.fresh),value:r.fresh.value,unit:r.fresh.unit}),
      fatigued:freeze({...sourceSummary(r.fatigued),value:r.fatigued.value,unit:r.fatigued.unit}),
      load:freeze({...sourceSummary(r.loadEvidence),minutes:r.preloadMinutes})})];
  }
  return freeze({...old,kind:supported?"descriptive_observation":"deferred",state,
    unit:supported?a.unit:null,observations:freeze(observations),
    ...(checked.reviewReason?{reviewReason:checked.reviewReason}:{}),
    // A lower bound or proxy must not be transported as an exact scalar.
    displayValue:supported&&["observed_tte_unvalidated","paired_change_unvalidated"].includes(state)?value:null,
    testingAction:supported?"review_existing_observation":"review_source",
    validity:"not_admitted",uncertainty:"not_calibrated",testingWaived:false,usedForPlan:false,usedForLimiter:false});
}
export function buildSignatureDurationReview(input){
  const base=buildSignatureCriticalTestReview(input);
  if(!base.profile||!["run","bike"].includes(input.sport)||!goals.includes(input.objective))return base;
  const t=checkedTte(input.tte,input,base.profile),d=checkedDurability(input.durability,input,base.profile);
  const o=projectTteDurability({sport:input.sport,objective:input.objective,tte:t.r,durability:d.r});
  const ts=t.state==="ready"?o.axes.tte.status:t.state,ds=d.state==="ready"?o.axes.durability.status:d.state;
  const metrics=freeze(base.profile.metrics.map(m=>m.id==="tte"?row(m,o.axes.tte,ts,t):m.id==="durability"?row(m,o.axes.durability,ds,d):m));
  const links=[...base.profile.derivedEvidenceDependencies];
  if(t.links.length&&["observed_tte_unvalidated","lower_bound"].includes(ts))links.push(freeze({metric:"tte",from:freeze(t.links)}));
  if(d.links.length&&ds==="paired_change_unvalidated")links.push(freeze({metric:"durability",from:freeze(d.links)}));
  const shared=o.sharedEvidence.length>0&&["observed_tte_unvalidated","lower_bound"].includes(ts)&&["paired_change_unvalidated","proxy_only"].includes(ds);
  const sharedSets=freeze([...base.profile.sharedDependencyMetricSets,...(shared?[freeze(["durability","tte"])]:[])]);
  const profile=freeze({...base.profile,metrics,derivedEvidenceDependencies:freeze(links),sharedDependencyMetricSets:sharedSets});
  return freeze({...base,profile,views:freeze({compass:profile,testing:profile,briefLocal:profile,
    hierarchy:freeze({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})})});
}
