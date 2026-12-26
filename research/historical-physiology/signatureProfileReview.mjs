/** TFCL Signature — research-only, local coach review. Single metric catalog,
 * no scoring, no historical/lab equivalence assumed, no test waiver or plan.
 * This module consumes *attestations*, not original Nolio/Garmin or test files.
 */
import {mechanicalReserveObservation,MAX_PAIR_GAP_DAYS} from "./mechanicalReserveObservation.mjs";
import {bikeSprintProtocol,bikeSprintTrialStatus,sameBikeSprintProtocol} from "./bikeSprintProtocol.mjs";
export const VERSION="tfcl-signature-review-v9";
const metric=(unit,method,kind,goal,testable=false)=>Object.freeze({unit,method,kind,axis:goal,testable});
const run=Object.freeze({
  record_pace_20min:metric("s/km","matched_1200s_record","observation","performance"),
  speed_6min:metric("km/h","6min_field_mean_speed","observation","aerobic_capacity"),
  critical_speed:metric("km/h","cs_distance_time_maximal_trials","protocol_calculation","aerobic_utilisation",true),
  d_prime:metric("m","cs_distance_time_maximal_trials","protocol_calculation","aerobic_utilisation"),
  vma:metric("km/h","gas_exchange_vvo2max","protocol_reference","aerobic_capacity",true),
  mss:metric("km/h","radar_maximal_sprint","protocol_reference","sprint_endurance",true),
  vo2peak:metric("mL/kg/min","gas_exchange_vo2peak","protocol_reference","aerobic_capacity",true),
  wearable_vo2_estimate:metric("mL/kg/min","wearable_vo2_estimate","proxy","aerobic_capacity"),
});
const bike=Object.freeze({
  record_power_20min:metric("W","matched_1200s_record","observation","performance"),
  ftp_reported:metric("W","native_dated_ftp","reported","performance"),
  ramp_peak_power:metric("W","terminal_ramp_power","observation","aerobic_capacity"),
  post_sprint_lactate_peak:metric("mmol/L","sampled_capillary_post_sprint_peak","reported","lactate_reference_observation"),
  lactate4mmol_power:metric("W","gxt_lactate_4mmol_reported","reported","lactate_reference_observation"),
  critical_power:metric("W","cp_protocol_maximal_trials","protocol_calculation","aerobic_utilisation",true),
  w_prime:metric("J","cp_protocol_maximal_trials","protocol_calculation","aerobic_utilisation"),
  pma:metric("W","gas_exchange_map","protocol_reference","aerobic_capacity",true),
  mpp:metric("W","validated_maximal_sprint_power","protocol_reference","sprint_endurance",true),
  vo2peak:metric("mL/kg/min","gas_exchange_vo2peak","protocol_reference","aerobic_capacity",true),
  wearable_vo2_estimate:metric("mL/kg/min","wearable_vo2_estimate","proxy","aerobic_capacity"),
});
const swim=Object.freeze({
  css:metric("s/100m","css_pool_protocol_maximal_trials","protocol_calculation","aerobic_utilisation",true),
});
export const SIGNATURE_CATALOG=Object.freeze({run,bike,swim});
const GOALS=Object.freeze({
  observation_only:["run","bike","swim"], // no real objective inferred in observation replay
  "5k":["run"],"10k":["run"],half_marathon:["run"],marathon:["run"],ultra:["run"],
  bike_tt:["bike"],swim_event:["swim"],"70.3":["swim","bike","run"],ironman:["swim","bike","run"],
});
// Context-specific semantic contracts needed before admitting values; no
// scalar intake for these axes, scores or model-derived physiology.
const DEFERRED=Object.freeze({
  run:["lt1","lt2","mlss","vlamax","cs_vma","asr","tte","durability","economy","g_index","goal_fit"],
  bike:["lt1","lt2","mlss","vlamax","cp_pma","apr","tte","durability","economy","g_index","goal_fit"],
  swim:["technique","goal_fit"],
});
const own=(o,k)=>Object.hasOwn(o,k);
function ambition(x,objective){
  if(x===undefined||x===null)return null;
  if(!x||typeof x!=="object"||Array.isArray(x)||!pos(x.value))return undefined;
  if(x.kind==="finish_time"&&x.unit==="s")return clone({kind:x.kind,unit:x.unit,value:x.value});
  if(objective==="bike_tt"&&x.kind==="mean_power"&&x.unit==="W")return clone({kind:x.kind,unit:x.unit,value:x.value});
  return undefined;
}
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
const pos=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const originKinds=Object.freeze(["nolio_history","garmin_history","existing_test_report"]);
const levels=Object.freeze(["complete","partial","unavailable","not_searched"]);
const scopes=Object.freeze(["route","track","treadmill","pool","lab","trainer","other_reviewed"]);
const proofKinds=new Set(["protocol_calculation","protocol_reference"]);
// A peak/maximal sprint observation after fatigue is not a fresh MSS/MPP.
const freshSprintMetrics=new Set(["mss","mpp"]);
function sprintConditionStatus(entries,sport,subjectKey){
  const scoped=entries.filter(r=>r.subjectKey===subjectKey&&r.sport===sport);
  if(!scoped.length)return "not_observed";
  if(scoped.some(r=>r.effortCondition==="post_fatigue"))return "post_fatigue_not_fresh";
  if(scoped.some(r=>r.effortCondition!=="fresh"))return "freshness_not_documented";
  return "fresh_declared_not_verified";
}

const recordsOrigin=Object.freeze({record_pace_20min:"nolio_history",record_power_20min:"nolio_history",ftp_reported:"nolio_history",wearable_vo2_estimate:"garmin_history"});
const deny=()=>Object.freeze({version:VERSION,status:"invalid_scope",profile:null,views:null,
  scientificCandidate:false,prescriptionAllowed:false,externalPayload:null,activationAllowed:false});
const clone=o=>Object.freeze(o);
// Oxygen contexts are descriptive attestations, not evidence of physiological equivalence.
function oxygenContext(x){
  if(x===undefined||x===null)return null;
  if(!x||typeof x!=="object"||Array.isArray(x))return undefined;
  const keys=Object.keys(x);
  if(x.kind==="normoxia"&&keys.length===1&&own(x,"kind"))return clone({kind:"normoxia"});
  if(x.kind==="normobaric_hypoxia"&&keys.length===2&&own(x,"kind")&&own(x,"fio2")&&pos(x.fio2)&&x.fio2<0.209)
    return clone({kind:x.kind,fio2:x.fio2});
  return undefined;
}
function sameOxygen(a,b){return !!a&&!!b&&a.kind===b.kind&&a.fio2===b.fio2;}
function oxygenComparison(goal,values){
  if(!goal)return "goal_not_specified";
  if(!values.length)return "no_observation";
  if(values.some(v=>v.oxygenContext&&!sameOxygen(goal,v.oxygenContext)))return "different_context";
  if(values.some(v=>!v.oxygenContext))return "context_not_documented";
  return "same_declared_context_not_equivalence";
}
// Indoor/outdoor attestations are not a physiological equivalence or correction.
function runSetting(x){
  if(x===undefined||x===null)return null;
  return x==="indoor_track"||x==="outdoor_track"?x:undefined;
}
function runSettingComparison(goal,values){
  if(!goal)return "goal_not_specified";
  if(!values.length)return "no_observation";
  if(values.some(v=>v.runSetting&&v.runSetting!==goal))return "different_context";
  if(values.some(v=>!v.runSetting))return "context_not_documented";
  return "same_declared_context_not_equivalence";
}
// A fixed-concentration report is not any other physiological threshold.
function w4Protocol(x){
  if(!x||typeof x!=="object"||Array.isArray(x))return null;
  const keys=["concentrationMmolL","startPowerW","stepPowerW","stageSeconds","sampling","determination"];
  if(Object.keys(x).length!==keys.length||keys.some(k=>!own(x,k))||
     x.concentrationMmolL!==4||!pos(x.startPowerW)||!pos(x.stepPowerW)||
     !Number.isSafeInteger(x.stageSeconds)||x.stageSeconds<=0||
     x.sampling!=="stage_end"||x.determination!=="reported")return null;
  return clone(Object.fromEntries(keys.map(k=>[k,x[k]])));
}
// A sampled peak concentration is neither a rate nor a continuous peak.
export function sampledLactatePeakProtocol(x){
  const keys=["durationSec","loadPctBodyMass","samplingIntervalSec","sampleSite","peakRule"];
  if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length!==keys.length||
     keys.some(k=>!own(x,k))||!Number.isSafeInteger(x.durationSec)||x.durationSec<=0||
     !pos(x.loadPctBodyMass)||!Number.isSafeInteger(x.samplingIntervalSec)||x.samplingIntervalSec<=0||
     !["fingertip","earlobe"].includes(x.sampleSite)||x.peakRule!=="next_sample_not_higher")return null;
  return clone(Object.fromEntries(keys.map(k=>[k,x[k]])));
}
function reviewed(r,c,sport,asOf,subjectKey){
  return r.subjectKey===subjectKey&&r.sport===sport&&date(r.date)&&r.date<asOf&&
    opaque(r.key)&&r.key!==subjectKey&&opaque(r.dependencyKey)&&r.dependencyKey!==subjectKey&&pos(r.value)&&r.unit===c.unit&&
    r.method===c.method&&r.kind===c.kind&&originKinds.includes(r.origin)&&scopes.includes(r.context)&&
    (!own(recordsOrigin,r.metric)||r.origin===recordsOrigin[r.metric])&&
    (r.metric==="lactate4mmol_power"?(sport==="bike"&&["existing_test_report","nolio_history"].includes(r.origin)&&["lab","trainer"].includes(r.context)&&!!w4Protocol(r.lactateProtocol)):r.lactateProtocol==null)&&
    (r.metric==="post_sprint_lactate_peak"?(sport==="bike"&&["existing_test_report","nolio_history"].includes(r.origin)&&r.context==="lab"&&r.effortCondition==="fresh"&&r.maximalityReviewed===true&&!!sampledLactatePeakProtocol(r.sampledLactateProtocol)):r.sampledLactateProtocol==null)&&
    r.provenanceReviewed===true&&(r.sensorReviewed===true||(["record_pace_20min","record_power_20min","ftp_reported","wearable_vo2_estimate"].includes(r.metric)&&r.sensorReviewed===false))&&r.protocolReviewed===true&&
    r.review==="accepted"&&(!proofKinds.has(c.kind)||r.maximalityReviewed===true)&&
    (!freshSprintMetrics.has(r.metric)||r.effortCondition==="fresh")&&
    (r.metric!=="mpp"||bikeSprintTrialStatus(r)==="declared_protocol_and_trial_not_independently_verified")&&
    (sport==="bike"?oxygenContext(r.oxygenContext)!==undefined:r.oxygenContext==null)&&
    (sport==="run"?runSetting(r.runSetting)!==undefined&&(!r.runSetting||r.context==="track"):r.runSetting==null);
}
function states(input,metricId){
  const c=input.coverage?.[metricId];
  return {history:levels.includes(c?.history)?c.history:"not_searched",
          tests:levels.includes(c?.tests)?c.tests:"not_searched"};
}
function route({target,entry,conflict,invalid,values,coverage}){
  if(conflict)return "resolve_conflict";
  if(invalid)return "review_source";
  if(values.length){
    if(entry.testable)return "review_existing_reference";
    return "describe_existing_observation";
  }
  if(!entry.testable||!target)return "not_requested";
  if(coverage.history==="unavailable"||coverage.tests==="unavailable")return "verify_access";
  if(coverage.history!=="complete"||coverage.tests!=="complete")return "retrieve_existing_evidence";
  // A discussion, not an automatic test mandate: only for selected metric
  // where both searches were attested complete and no competing row exists.
  return "discuss_targeted_test";
}
// Derived solely from the already reviewed, canonical mechanical observations.
 // It is not a metabolic phenotype, score, test prescription or waiver.
export function gIndexReviewStatus(sport,metrics){
  if(!["run","bike"].includes(sport)||!Array.isArray(metrics))return null;
  const [short,long,reserve]=sport==="run"?["mss","vma","asr"]:["mpp","pma","apr"];
  const pair=metrics.find(m=>m.id===reserve);
  if(pair?.kind==="descriptive_arithmetic"&&pair.state==="existing_descriptive"&&pos(pair.displayValue)&&pair.observations?.length===1)
    return "mechanical_pair_descriptive";
  if(metrics.some(m=>[short,long].includes(m.id)&&["existing_descriptive","conflicting","needs_review"].includes(m.state)))
    return "anchors_need_review";
  return "anchors_not_observed";
}
export function buildSignatureProfile(input) {
  if(!input||typeof input!=="object"||Array.isArray(input)||!own(SIGNATURE_CATALOG,input.sport)||
     !own(GOALS,input.objective)||!GOALS[input.objective].includes(input.sport)||
     !date(input.asOf)||!opaque(input.subjectKey)||!Array.isArray(input.evidence)||
     !Array.isArray(input.requestedTargets))return deny();
  const goalAmbition=ambition(input.ambition,input.objective);
  if(goalAmbition===undefined)return deny();
  const goalOxygen=oxygenContext(input.goalOxygenContext);
  if(goalOxygen===undefined||(goalOxygen&&input.sport!=="bike"))return deny();
  const goalRun=runSetting(input.goalRunSetting);
  if(goalRun===undefined||(goalRun&&input.sport!=="run"))return deny();
  const catalog=SIGNATURE_CATALOG[input.sport];
  if(input.requestedTargets.some(k=>!own(catalog,k)||!catalog[k].testable))return deny();
  // Quarantine unauthorized/malformed scope rather than coerce into metrics.
  const sourceRows=input.evidence, byKey=new Map();
  let unrecognized=0;
  const rowsByMetric=new Map(Object.keys(catalog).map(k=>[k,[]]));
  for(const r of sourceRows){
    if(!r||typeof r!=="object"||!own(catalog,r.metric)){
      unrecognized++;continue;
    }
    rowsByMetric.get(r.metric).push(r);
    if(opaque(r.key)){if(!byKey.has(r.key))byKey.set(r.key,[]);byKey.get(r.key).push(r);}
  }
  const metrics=[];
  const dependencyGroups=new Map();
  for(const [metricId,entry] of Object.entries(catalog)){
    const entries=rowsByMetric.get(metricId);
    if(metricId==="post_sprint_lactate_peak"&&!entries.length)continue;
    const coverage=clone(states(input,metricId));
    const conflict=entries.some(r=>r.review==="conflict"||(opaque(r.key)&&byKey.get(r.key).length>1));
    const candidates=entries.filter(r=>reviewed(r,entry,input.sport,input.asOf,input.subjectKey));
    const invalid=entries.length!==candidates.length;
    // Do not select or overwrite a number when multiple observations exist.
    // Even accepted declarations are not independent validation.
    const values=conflict||invalid?[]:candidates.map(r=>{
      if(!dependencyGroups.has(r.dependencyKey))dependencyGroups.set(r.dependencyKey,new Set());
      dependencyGroups.get(r.dependencyKey).add(metricId);
      return clone({value:r.value,unit:entry.unit,date:r.date,origin:r.origin,kind:entry.kind,
        method:entry.method,context:r.context,trace:r.key,
        ...(freshSprintMetrics.has(metricId)?{effortCondition:"fresh"}:{}),
        ...(metricId==="mpp"?{sprintProtocol:bikeSprintProtocol(r.sprintProtocol),sprintTrialStatus:"observed_valid"}:{}),
        ...(metricId==="post_sprint_lactate_peak"?{sampledLactateProtocol:sampledLactatePeakProtocol(r.sampledLactateProtocol),interpretation:"sampled_peak_not_glycolytic_flux"}:{}),
        ...(metricId==="lactate4mmol_power"?{lactateProtocol:w4Protocol(r.lactateProtocol)}:{}),
        ...(input.sport==="bike"?{oxygenContext:oxygenContext(r.oxygenContext)}:{}),
        ...(input.sport==="run"?{runSetting:runSetting(r.runSetting)}:{}),
        sensorStatus:r.sensorReviewed===true?"caller_reviewed":"not_verified",
        maximalityStatus:r.maximalityReviewed===true?"caller_reviewed":"not_verified",
        evidenceStatus:"caller_attested_not_independently_verified"});
    });
    const target=input.requestedTargets.includes(metricId);
    const oxygenStatus=input.sport==="bike"?oxygenComparison(goalOxygen,values):null;
    const trackStatus=input.sport==="run"?runSettingComparison(goalRun,values):null;
    const scopedMpp=metricId==="mpp"?entries.filter(r=>r.subjectKey===input.subjectKey&&r.sport===input.sport):[];
    const mppStatuses=[...new Set(scopedMpp.flatMap(r=>[bikeSprintTrialStatus(r),...(!bikeSprintProtocol(r.sprintProtocol)?["protocol_not_documented"]:[])]))];
    const mixedMpp=metricId==="mpp"&&values.length>1&&values.some(v=>!sameBikeSprintProtocol(v.sprintProtocol,values[0].sprintProtocol));
    if(mixedMpp)mppStatuses.push("different_sprint_protocols");
    const contextNeedsReview=mixedMpp||[oxygenStatus,trackStatus].some(v=>["different_context","context_not_documented"].includes(v));
    const action=route({target,entry,conflict,invalid:invalid||contextNeedsReview||(target&&values.length===0&&unrecognized>0),values,coverage});
    metrics.push(clone({id:metricId,axis:entry.axis,kind:entry.kind,unit:entry.unit,
      state:conflict?"conflicting":invalid?"needs_review":values.length?"existing_descriptive":"unavailable",
      observations:clone(values),
      ...(freshSprintMetrics.has(metricId)?{sprintConditionStatus:sprintConditionStatus(entries,input.sport,input.subjectKey)}:{}),
      ...(metricId==="mpp"?{sprintProtocolStatuses:clone(mppStatuses)}:{}),
      displayValue:values.length===1&&!contextNeedsReview?values[0].value:null,
      ...(input.sport==="bike"?{oxygenContextStatus:oxygenStatus}:{}),
      ...(input.sport==="run"?{runSettingStatus:trackStatus}:{}),
      coverage,requestedForReview:target,testingAction:action,
      validity:"not_admitted",uncertainty:"not_calibrated",testingWaived:false,usedForLimiter:false,usedForPlan:false}));
  }
  // Reuse the previously tested ASR/APR arithmetic, only if the two
  // ledger anchors can be linked exactly to that reviewed protocol pair.
  // Never accept a raw ASR/APR value or translate it into G-Index.
  const reserveId=input.sport==="run"?"asr":input.sport==="bike"?"apr":null;
  const pair=input.reservePair;
  let reserve=null;
  if(reserveId&&pair&&pair.sport===input.sport&&pair.asOf===input.asOf){
    const ids=input.sport==="run"?["mss","vma"]:["mpp","pma"];
    const compatible=ids.every((id,i)=>{
      const m=metrics.find(x=>x.id===id);
      const a=i===0?pair.short:pair.long;
      if(!a||m?.state!=="existing_descriptive"||m.observations.length!==1||(input.sport==="run"&&goalRun&&m.displayValue===null))return false;
      const v=m.observations[0],r=rowsByMetric.get(id)[0];
      return a.subjectKey===input.subjectKey&&a.effortKey===r.dependencyKey&&
        a.value===v.value&&a.unit===v.unit&&a.date===v.date&&a.method===v.method&&
        (id!=="mpp"||bikeSprintTrialStatus(a)==="declared_protocol_and_trial_not_independently_verified"&&sameBikeSprintProtocol(a.sprintProtocol,v.sprintProtocol));
    });
    const anchorContexts=ids.map(id=>metrics.find(m=>m.id===id)?.observations[0]?.oxygenContext);
    const contextsPermit=input.sport!=="bike"||
      ((!goalOxygen&&!anchorContexts.some(Boolean))||sameOxygen(anchorContexts[0],anchorContexts[1])&&(!goalOxygen||sameOxygen(goalOxygen,anchorContexts[0])));
    if(compatible&&contextsPermit){
      const o=mechanicalReserveObservation(pair);
      if(o.status==="descriptive_only")reserve=o.observation;
    }
  }
  // Existing CS/VMA and CP/PMA are mechanical ratios, not additional
  // independent axes, nor the fraction of VO2max or a glycolytic estimate.
  // Never reuse terminal ramp/6-min/FTP as the named denominators.
  const utilizationId=input.sport==="run"?"cs_vma":input.sport==="bike"?"cp_pma":null;
  const utilizationIds=input.sport==="run"?["critical_speed","vma"]:input.sport==="bike"?["critical_power","pma"]:[];
  const u=input.utilizationPair;
  let utilization=null;
  if(utilizationId&&u&&u.pairReviewed===true&&u.conditionsReviewed===true&&u.subjectKey===input.subjectKey&&u.sport===input.sport&&u.asOf===input.asOf){
    const [a,b]=utilizationIds.map(id=>metrics.find(m=>m.id===id));
    const [ra,rb]=utilizationIds.map(id=>rowsByMetric.get(id)?.[0]);
    const [va,vb]=[a?.observations?.[0],b?.observations?.[0]];
    const selected=[a,b].every(m=>m?.state==="existing_descriptive"&&m.observations.length===1&&pos(m.displayValue));
    const contextValid=va&&vb&&va.context===vb.context&&
      (input.sport==="bike"?sameOxygen(va.oxygenContext,vb.oxygenContext):
        va.context==="track"?!!va.runSetting&&va.runSetting===vb.runSetting:!va.runSetting&&!vb.runSetting);
    const gap=va&&vb?Math.abs(Date.parse(va.date)-Date.parse(vb.date))/86400000:Infinity;
    if(selected&&contextValid&&gap<=MAX_PAIR_GAP_DAYS&&ra.dependencyKey!==rb.dependencyKey&&
       u.criticalTrace===va.trace&&u.aerobicTrace===vb.trace&&va.trace!==vb.trace&&va.unit===vb.unit&&va.value<=vb.value){
      const value=100*(va.value/vb.value);
      if(pos(value))utilization=clone({value,unit:"%",interpretation:"mechanical_ratio_not_fractional_vo2",
        numerator:clone({metric:utilizationIds[0],value:va.value,unit:va.unit,date:va.date,method:va.method,trace:va.trace}),
        denominator:clone({metric:utilizationIds[1],value:vb.value,unit:vb.unit,date:vb.date,method:vb.method,trace:vb.trace}),
        context:va.context,pairGapDays:gap,
        ...(input.sport==="bike"?{oxygenContext:va.oxygenContext}:{}),
        ...(input.sport==="run"&&va.runSetting?{runSetting:va.runSetting}:{}),
        evidenceStatus:"caller_attested_not_independently_verified"});
    }
  }
  for(const id of DEFERRED[input.sport]) {
    if(id===utilizationId&&u){
      metrics.push(clone({id,axis:"aerobic_utilisation",kind:utilization?"descriptive_arithmetic":"deferred",unit:utilization?"%":null,
        state:utilization?"existing_descriptive":"needs_review",observations:clone(utilization?[utilization]:[]),
        displayValue:utilization?.value??null,coverage:null,requestedForReview:false,
        testingAction:utilization?"no_automatic_test":"review_source",validity:"not_admitted",uncertainty:"not_calibrated",
        testingWaived:false,usedForPlan:false,usedForLimiter:false}));
      continue;
    }
    if(id===reserveId&&reserve){
      metrics.push(clone({id,axis:"sprint_endurance",kind:"descriptive_arithmetic",unit:reserve.unit,
        state:"existing_descriptive",observations:clone([clone({value:reserve.difference,unit:reserve.unit,
          short:reserve.short,long:reserve.long,shortToLongRatio:reserve.shortToLongRatio,
          ...(input.sport==="bike"?{oxygenContext:metrics.find(m=>m.id==="mpp")?.observations[0]?.oxygenContext??null}:{}),
          ...(input.sport==="run"&&goalRun?{runSetting:goalRun}:{}),
          evidenceStatus:"caller_attested_not_independently_verified"})]),
        displayValue:reserve.difference,coverage:null,requestedForReview:false,
        testingAction:"no_automatic_test",validity:"not_admitted",uncertainty:"not_calibrated",
        testingWaived:false,usedForLimiter:false,usedForPlan:false}));
      continue;
    }
    metrics.push(clone({
    id,axis:id==="g_index"?"sprint_endurance":id==="goal_fit"?"objective_fit":id,
    kind:"deferred",unit:null,state:"contract_or_calibration_pending",observations:clone([]),
    ...(id==="g_index"?{gIndexReviewStatus:gIndexReviewStatus(input.sport,metrics)}:{}),
    displayValue:null,coverage:null,requestedForReview:false,
    testingAction:"no_automatic_test",validity:"not_admitted",uncertainty:"not_calibrated",
    testingWaived:false,usedForLimiter:false,usedForPlan:false}));
  }
  const sharedDependencyMetricSets=clone([...dependencyGroups.values()].filter(x=>x.size>1).map(x=>clone([...x].sort())));
  const canonical=clone({version:VERSION,sport:input.sport,objective:input.objective,asOf:input.asOf,
    ambition:goalAmbition,...(input.sport==="bike"?{goalOxygenContext:goalOxygen}:{}),...(input.sport==="run"?{goalRunSetting:goalRun}:{}),metrics:clone(metrics),sharedDependencyMetricSets,unrecognizedRows:unrecognized,
    derivedEvidenceDependencies:clone([
      ...(reserve?[clone({metric:reserveId,from:clone(input.sport==="run"?["mss","vma"]:["mpp","pma"])})]:[]),
      ...(utilization?[clone({metric:utilizationId,from:clone(utilizationIds)})]:[])]),
    independentEvidenceEstablished:false,score:null,goalFit:null});
  return clone({version:VERSION,status:"local_descriptive_review",profile:canonical,
    views:clone({compass:canonical,testing:canonical,briefLocal:canonical,
      hierarchy:clone({profile:canonical,existingHierarchy:"unchanged",candidateRanking:null,weights:null})}),
    scientificCandidate:false,prescriptionAllowed:false,externalPayload:null,activationAllowed:false});
}

