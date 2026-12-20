/** Research-only guard for the nominal 3000/1500/1000 m existing run test.
 * Distance matching is a source-integrity screen, not proof of effort or a
 * CS validity threshold. Caller attestations are not independent review.
 */
import {buildSignatureProfile} from "./signatureProfileReview.mjs";
const freeze=Object.freeze;
const NOMINAL=[3000,1500,1000];
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
const positive=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const index=x=>Number.isSafeInteger(x)&&x>=0;
const validLap=l=>l&&opaque(l.key)&&positive(l.distance)&&l.distanceUnit==="m"&&positive(l.duration)&&l.durationUnit==="s"&&index(l.start)&&index(l.end)&&l.end>l.start;
const noOverlap=ls=>ls.every((l,i)=>ls.every((m,j)=>i===j||l.end<m.start||m.end<l.start));
const finiteSpeed=l=>positive(l.distance/l.duration);
function sameSubject(r,s){
  return r&&r.subjectKey===s.subjectKey&&r.sport==="run"&&opaque(r.key)&&r.key!==s.subjectKey&&date(r.date)&&r.date<s.asOf&&r.sourceReviewed===true&&r.unrestricted===true;
}
/**
 * Normalize a paired, realized Nolio calendar/detail source before it enters the
 * local guard. Matching normalized metadata establishes source linkage only.
 * It cannot establish the roles of the device laps, sensor or maximality.
 * No IDs, timestamps or raw payloads are persisted by this pure function.
 */
export function linkCriticalTestCalendarDetail(scope,calendar,detail,laps){
  const validScope=scope?.sport==="run"&&opaque(scope.subjectKey)&&date(scope.asOf);
  const row=r=>r&&r.subjectKey===scope.subjectKey&&r.sport==="run"&&opaque(r.key)&&r.key!==scope.subjectKey&&
    date(r.date)&&r.date<scope.asOf&&typeof r.startTime==="string"&&/^([01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?$/.test(r.startTime)&&
    r.origin==="nolio_history"&&r.realized===true&&r.unrestricted===true&&positive(r.distance)&&
    r.distanceUnit==="m"&&positive(r.duration)&&r.durationUnit==="s";
  if(!validScope||!row(calendar)||!row(detail)||calendar.protocol!=="run_3000_1500_1000"||
    !["key","date","startTime","distance","duration"].every(k=>calendar[k]===detail[k])||
    !Array.isArray(laps)||!laps.length||!laps.every(validLap))return null;
  // Copy only the allowlisted lap fields. Never include a device name, raw
  // ID, free text, coordinate, or original source object.
  return freeze({subjectKey:scope.subjectKey,sport:"run",key:calendar.key,date:calendar.date,
    origin:"nolio_history",unrestricted:true,sourceReviewed:true,protocol:calendar.protocol,
    lapsComplete:detail.lapsComplete===true,sensorReviewed:false,protocolReviewed:false,maximalityReviewed:false,
    laps:freeze(laps.map(l=>freeze({key:l.key,distance:l.distance,distanceUnit:l.distanceUnit,
      duration:l.duration,durationUnit:l.durationUnit,start:l.start,end:l.end,roleReviewed:false})))});
}

function descriptiveFit(laps){
  const n=laps.length, t=laps.reduce((s,l)=>s+l.duration,0)/n,d=laps.reduce((s,l)=>s+l.distance,0)/n;
  const den=laps.reduce((s,l)=>s+(l.duration-t)**2,0);
  const a=laps.reduce((s,l)=>s+(l.duration-t)*(l.distance-d),0)/den,b=d-a*t;
  return den>0&&Number.isFinite(a)&&Number.isFinite(b)?freeze({slope:a,intercept:b,slopeUnit:"m/s",interceptUnit:"m",interpretation:"arithmetic_only_not_cs_or_d_prime"}):null;
}
export function reviewCriticalTestAgainstHistory(scope,test,raceSearch){
  const why=[];
  let candidates=[0,0,0],linked=[],fit=null,comparison=null;
  const validScope=scope?.sport==="run"&&opaque(scope.subjectKey)&&date(scope.asOf);
  const validSource=validScope&&sameSubject(test,scope)&&test.origin==="nolio_history"&&test.protocol==="run_3000_1500_1000"&&test.lapsComplete===true&&Array.isArray(test.laps)&&test.laps.length>0;
  let integrity=false;
  if(!validSource)why.push("test_source_unverified");
  else {
    const allValid=test.laps.every(validLap)&&new Set(test.laps.map(l=>l.key)).size===test.laps.length&&test.laps.every(l=>l.key!==test.key&&l.key!==scope.subjectKey);
    if(!allValid)why.push("lap_metadata_invalid");
    else {
      const byNominal=NOMINAL.map(n=>test.laps.filter(l=>Math.abs(l.distance-n)<=n/100));
      candidates=byNominal.map(x=>x.length);
      linked=byNominal.map((x,i)=>x.length===1&&x[0].roleReviewed===true&&x[0].nominalMetres===NOMINAL[i]?x[0]:null);
      if(candidates.some(n=>n!==1))why.push("distance_candidates_missing_or_ambiguous");
      if(linked.some(x=>x===null))why.push("lap_role_unverified");
      if(linked.every(Boolean)) {
        if(!noOverlap(linked))why.push("laps_overlap");
        else if(!linked.every(finiteSpeed))why.push("lap_arithmetic_invalid");
        else {integrity=true;fit=descriptiveFit(linked);if(!fit)why.push("fit_arithmetic_invalid");}
      }
    }
  }
  let race=null;
  if(raceSearch?.complete!==true)why.push("race_search_incomplete");
  else if(!Array.isArray(raceSearch.matches)||raceSearch.matches.length!==1)why.push("race_reference_missing_or_ambiguous");
  else {
    const r=raceSearch.matches[0];
    if(!validSource||!sameSubject(r,scope)||r.key===test.key||r.date>=test.date||r.namedRaceReviewed!==true||
       !["competition_calendar","real_training_calendar"].includes(r.origin)||!positive(r.distance)||r.distanceUnit!=="m"||
       r.distance<20000||r.distance>22000||!positive(r.duration)||r.durationUnit!=="s"||!finiteSpeed(r))
      why.push("race_reference_unverified");
    else race=r;
  }
  // The primary contrast needs only the explicitly reviewed 3000-m lap,
  // not a fit. The longer performance is not presumed comparable in context.
  if(race&&linked[0]&&finiteSpeed(linked[0])&&race.distance>linked[0].distance){
    const longer=race.distance/race.duration,shorter=linked[0].distance/linked[0].duration;
    comparison=freeze({relation:longer>shorter?"longer_performance_faster_review":"no_faster_longer_performance_observed",interpretation:"context_not_controlled_not_maximality_proof"});
    if(longer>shorter)why.push("contrasting_prior_performance");
  }
  if(test?.maximalityReviewed!==true)why.push("maximality_not_established");
  if(test?.sensorReviewed!==true)why.push("sensor_not_verified");
  if(test?.protocolReviewed!==true)why.push("protocol_not_verified");
  return freeze({status:why.length?"review_required":"arithmetic_only",reasons:freeze(why),distanceCandidateCounts:freeze(candidates),
    reviewedLapCount:linked.filter(Boolean).length,lapIntegrity:integrity,comparison,fit,
    criticalSpeed:null,dPrime:null,testingWaived:false,usedForPlan:false,usedForLimiter:false,
    uncertainty:"not_calibrated",scientificCandidate:false,prescriptionAllowed:false,activationAllowed:false});
}
/** Keep review and provenance consistent across the shared local views.
 * A reviewed test is never admitted through this adapter. Only evidence
 * explicitly dependent on the selected test is quarantined: unrelated
 * existing references are not overwritten or discarded.
 */
export function buildSignatureCriticalTestReview(input){
  const base=buildSignatureProfile(input);
  if(!base.profile||input.sport!=="run"||!input.criticalTest)return base;
  const test=input.criticalTest;
  const review=reviewCriticalTestAgainstHistory(input,test,input.priorRaceSearch);
  const canLink=opaque(test.key)&&test.key!==input.subjectKey&&test.subjectKey===input.subjectKey&&test.sport==="run";
  const evidence=canLink?input.evidence.map(r=>r&&["critical_speed","d_prime"].includes(r.metric)&&r.dependencyKey===test.key?{...r,review:"conflict"}:r):input.evidence;
  const screened=buildSignatureProfile({...input,evidence});
  const metrics=freeze(screened.profile.metrics.map(m=>["critical_speed","d_prime"].includes(m.id)&&m.state==="unavailable"?
    freeze({...m,testingAction:"review_source",state:"needs_review"}):m));
  const profile=freeze({...screened.profile,metrics,criticalTestReview:review});
  return freeze({...screened,profile,views:freeze({compass:profile,testing:profile,briefLocal:profile,
    hierarchy:freeze({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})})});
}
