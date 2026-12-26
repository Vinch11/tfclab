/** Research-only objective course time/whole-course mean power review, never a Goal Fit model.
 * Caller attestations and exact context matching are not scientific equivalence.
 */
import {buildSignatureDurationReview} from "./signatureDurationReview.mjs";

export const OBJECTIVE_COURSE_REVIEW_VERSION="signature-course-performance-v3";
const freeze=Object.freeze;
const positive=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
const safe=(x,s)=>opaque(x)&&x!==s;
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const settings=new Set(["outdoor_course","indoor_simulation"]);
const origins=new Set(["nolio_history","garmin_history","existing_test_report"]);
const levels=new Set(["complete","partial","unavailable","not_searched"]);
const ID="objective_course_time";
const POWER_ID="objective_course_mean_power";

function course(c,subject){
  return c&&positive(c.distanceM)&&settings.has(c.setting)&&safe(c.courseRef,subject)
    ?freeze({distanceM:c.distanceM,setting:c.setting,courseRef:c.courseRef}):null;
}
function compatibility(c,goal){
  if(!goal)return "goal_not_defined";
  if(c.setting!==goal.setting)return "different_setting";
  if(c.distanceM!==goal.distanceM)return "different_distance";
  if(c.courseRef!==goal.courseRef)return "different_course";
  return "same_declared_course_not_equivalence";
}
function reason(r,input,duplicates,existingKeys,crossAmbiguous,power){
  if(!r||typeof r!=="object")return "invalid_source";
  if(r.subjectKey!==input.subjectKey||r.sport!=="bike")return "wrong_scope";
  if(r.date===undefined||r.date===null||r.date==="")return "source_date_missing";
  if(!date(r.date)||r.date>=input.asOf)return "source_date_not_prior";
  if(!safe(r.trace,input.subjectKey)||!safe(r.dependencyKey,input.subjectKey)||
     duplicates.get(r.trace)>1||existingKeys.has(r.trace)||crossAmbiguous.has(r.trace))return "ambiguous_trace";
  if(r.review!=="accepted"||r.provenanceReviewed!==true||r.protocolReviewed!==true||
     !origins.has(r.origin))return "unreviewed_source";
  if(power){
    if(r.completed!==true||!positive(r.meanPowerW)||r.unit!=="W"||
      r.method!=="whole_completed_course_mean_power"||r.sensorReviewed!==true||r.averagingReviewed!==true)
      return "completion_or_mean_power_not_verified";
  }else if(r.completed!==true||!positive(r.timeSec)||r.unit!=="s")return "completion_or_time_not_verified";
  if(!course(r,input.subjectKey))return "course_context_not_verified";
  return null;
}
// Two observations on one trace are not independent. Inconsistent source
// identity, date or course on that trace quarantines both, not just one.
function crossConflicts(timeRows,powerRows){
  const found=new Set();
  for(const a of timeRows)for(const b of powerRows){
    if(!opaque(a?.trace)||a.trace!==b?.trace)continue;
    if(a.dependencyKey!==b.dependencyKey||a.date!==b.date||a.subjectKey!==b.subjectKey||
       a.sport!==b.sport||a.courseRef!==b.courseRef||a.distanceM!==b.distanceM||a.setting!==b.setting)
      found.add(a.trace);
  }
  return found;
}
function reviewCollection(input,goal,goalMalformed,rawRows,rawLevel,power,crossAmbiguous){
  const rows=Array.isArray(rawRows)?rawRows:[];
  const malformedRows=rawRows!=null&&!Array.isArray(rawRows);
  const level=levels.has(rawLevel)?rawLevel:"not_searched";
  const duplicates=new Map();
  for(const r of rows)if(opaque(r?.trace))duplicates.set(r.trace,(duplicates.get(r.trace)||0)+1);
  const existingKeys=new Set(input.evidence.map(e=>e?.key).filter(opaque));
  const observations=[], validDeps=new Set(), rejectedReasons=new Set();
  for(const r of rows){
    const why=reason(r,input,duplicates,existingKeys,crossAmbiguous,power);
    if(why){
      rejectedReasons.add(why);
      // The public Borg source uses equal-distance bins. A missing date cannot
      // resolve the independent incompatibility of this averaging convention.
      if(power&&r?.subjectKey===input.subjectKey&&r?.sport==="bike"&&
         r?.method==="equal_distance_bin_mean_power")
        rejectedReasons.add("distance_bin_mean_not_temporal_mean");
      continue;
    }
    const sourceCourse=course(r,input.subjectKey);
    validDeps.add(r.dependencyKey);
    observations.push(freeze({value:power?r.meanPowerW:r.timeSec,unit:power?"W":"s",date:r.date,
      origin:r.origin,trace:r.trace,course:sourceCourse,
      ...(power?{method:"whole_completed_course_mean_power"}:{}),
      objectiveComparison:compatibility(sourceCourse,goal),
      evidenceStatus:"caller_attested_not_independently_verified"}));
  }
  observations.sort((a,b)=>a.date.localeCompare(b.date)||a.trace.localeCompare(b.trace));
  const exact=observations.filter(o=>o.objectiveComparison==="same_declared_course_not_equivalence");
  const needsReview=goalMalformed||malformedRows||rejectedReasons.size>0;
  const goalMetricMatches=input.ambition==null?null:input.ambition.kind===(power?"mean_power":"finish_time");
  let state,action;
  if(needsReview){state="needs_review";action="review_source";}
  else if(exact.length&&goalMetricMatches===false){state="existing_other_metric";action="review_existing_performance";}
  else if(exact.length){state="existing_descriptive";action="review_existing_performance";}
  else if(observations.length){state="existing_other_context";action="review_source";}
  else if(!goal){state="goal_context_not_defined";action="review_source";}
  else if(level==="unavailable"){state="source_unavailable";action="verify_access";}
  else if(level==="complete"){state="no_match_in_reviewed_history";action="no_automatic_test";}
  else {state="history_not_complete";action="retrieve_existing_evidence";}
  if(goalMalformed)rejectedReasons.add("goal_context_not_verified");
  if(malformedRows)rejectedReasons.add("invalid_source_collection");
  const row=freeze({id:power?POWER_ID:ID,axis:"objective_performance",kind:"observed_performance",unit:power?"W":"s",
    state,observations:freeze(observations),displayValue:!needsReview&&goalMetricMatches!==false&&exact.length===1?exact[0].value:null,
    goalMetricMatches,coverage:freeze({history:level}),exactContextCount:exact.length,
    rejectedReasons:freeze([...rejectedReasons].sort()),requestedForReview:true,testingAction:action,
    validity:"not_admitted",uncertainty:"not_calibrated",testingWaived:false,usedForLimiter:false,usedForPlan:false});
  return {row,validDeps};
}
// Pool results have their own context. Never treat a shorter result as a CSS,
// speed reference or extrapolation to a longer race.
export const SWIM_POOL_REVIEW_VERSION="signature-swim-pool-time-v1";
const SWIM_ID="objective_swim_pool_time";
const strokes=new Set(["freestyle","backstroke","breaststroke","butterfly","individual_medley"]);
function pool(c,subject){
  return c&&[25,50].includes(c.poolLengthM)&&Number.isSafeInteger(c.distanceM)&&c.distanceM>0&&
    c.distanceM%c.poolLengthM===0&&strokes.has(c.stroke)&&["dive","push"].includes(c.start)&&
    ["electronic","manual"].includes(c.timing)&&safe(c.poolRef,subject)
    ?freeze({distanceM:c.distanceM,poolLengthM:c.poolLengthM,stroke:c.stroke,start:c.start,
      timing:c.timing,poolRef:c.poolRef}):null;
}
function poolComparison(c,g){
  if(!g)return "goal_not_defined";
  for(const [key,reason] of [["distanceM","different_distance"],["poolLengthM","different_pool_length"],
    ["stroke","different_stroke"],["start","different_start"],["timing","different_timing"],["poolRef","different_pool"]])
    if(c[key]!==g[key])return reason;
  return "same_declared_pool_not_equivalence";
}
function swimReview(input,base){
  const goal=pool(input.goalSwimPool,input.subjectKey),raw=input.swimPerformances;
  const rows=Array.isArray(raw)?raw:[],level=levels.has(input.swimHistoryStatus)?input.swimHistoryStatus:"not_searched";
  const malformed=raw!=null&&!Array.isArray(raw),badGoal=input.goalSwimPool!=null&&!goal;
  const duplicates=new Map(),oldKeys=new Set(input.evidence.map(e=>e?.key).filter(opaque));
  for(const r of rows)if(opaque(r?.trace))duplicates.set(r.trace,(duplicates.get(r.trace)||0)+1);
  const observations=[],deps=new Set(),rejected=new Set();
  for(const r of rows){
    let why=null;
    if(!r||typeof r!=="object")why="invalid_source";
    else if(r.subjectKey!==input.subjectKey||r.sport!=="swim")why="wrong_scope";
    else if(r.date==null||r.date==="")why="source_date_missing";
    else if(!date(r.date)||r.date>=input.asOf)why="source_date_not_prior";
    else if(!safe(r.trace,input.subjectKey)||!safe(r.dependencyKey,input.subjectKey)||
      duplicates.get(r.trace)>1||oldKeys.has(r.trace))why="ambiguous_trace";
    else if(r.review!=="accepted"||r.provenanceReviewed!==true||r.protocolReviewed!==true||
      !origins.has(r.origin))why="unreviewed_source";
    else if(r.completed!==true||r.finishMeasured!==true||r.unit!=="s"||!positive(r.timeSec))why="completion_or_time_not_verified";
    else if(!pool(r,input.subjectKey))why="pool_context_not_verified";
    if(why){rejected.add(why);continue;}
    const source=pool(r,input.subjectKey);deps.add(r.dependencyKey);
    observations.push(freeze({value:r.timeSec,unit:"s",date:r.date,origin:r.origin,trace:r.trace,
      pool:source,objectiveComparison:poolComparison(source,goal),
      evidenceStatus:"caller_attested_not_independently_verified"}));
  }
  observations.sort((a,b)=>a.date.localeCompare(b.date)||a.trace.localeCompare(b.trace));
  if(badGoal)rejected.add("goal_pool_not_verified");
  if(malformed)rejected.add("invalid_source_collection");
  const exact=observations.filter(o=>o.objectiveComparison==="same_declared_pool_not_equivalence");
  let state,action;
  if(rejected.size){state="needs_review";action="review_source";}
  else if(exact.length){state="existing_descriptive";action="review_existing_performance";}
  else if(observations.length){state="existing_other_context";action="review_source";}
  else if(!goal){state="goal_context_not_defined";action="review_source";}
  else if(level==="unavailable"){state="source_unavailable";action="verify_access";}
  else if(level==="complete"){state="no_match_in_reviewed_history";action="no_automatic_test";}
  else {state="history_not_complete";action="retrieve_existing_evidence";}
  const row=freeze({id:SWIM_ID,axis:"objective_performance",kind:"observed_performance",unit:"s",
    state,observations:freeze(observations),displayValue:!rejected.size&&exact.length===1?exact[0].value:null,
    exactContextCount:exact.length,coverage:freeze({history:level}),rejectedReasons:freeze([...rejected].sort()),
    requestedForReview:true,testingAction:action,validity:"not_admitted",uncertainty:"not_calibrated",
    testingWaived:false,usedForLimiter:false,usedForPlan:false});
  const old=base.profile.metrics,shared=[...base.profile.sharedDependencyMetricSets];
  for(const dep of deps){
    const ids=[...new Set(input.evidence.filter(e=>e?.dependencyKey===dep&&
      old.some(m=>m.id===e.metric&&m.observations?.some(o=>o.trace===e.key))).map(e=>e.metric)),SWIM_ID].sort();
    if(ids.length>1&&!shared.some(x=>x.length===ids.length&&x.every((id,i)=>id===ids[i])))shared.push(freeze(ids));
  }
  const profile=freeze({...base.profile,swimPoolReviewVersion:SWIM_POOL_REVIEW_VERSION,goalSwimPool:goal,
    metrics:freeze([...old,row]),sharedDependencyMetricSets:freeze(shared)});
  return freeze({...base,profile,views:freeze({compass:profile,testing:profile,briefLocal:profile,
    hierarchy:freeze({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})})});
}

// Qualified course time in running is not CS/VMA, TTE or an extrapolation.
export const RUN_COURSE_REVIEW_VERSION="signature-run-course-time-v1";
const RUN_ID="objective_run_course_time";
const RUN_DISTANCES=Object.freeze({"5k":5000,"10k":10000,half_marathon:21097.5,marathon:42195});
const runSettings=new Set(["outdoor_track","indoor_track","road_course"]);
const timings=new Set(["manual","electronic"]);
function runCourse(c,subject){
  if(!c||!positive(c.distanceM)||!runSettings.has(c.setting)||!safe(c.courseRef,subject)||c.distanceReviewed!==true)return null;
  if(c.setting==="road_course"?c.trackLengthM!=null:![200,400].includes(c.trackLengthM))return null;
  return freeze({distanceM:c.distanceM,setting:c.setting,courseRef:c.courseRef,trackLengthM:c.trackLengthM??null});
}
function runComparison(c,g){
  if(!g)return "goal_not_defined";
  for(const [key,why] of [["distanceM","different_distance"],["setting","different_setting"],["trackLengthM","different_track_length"],["courseRef","different_course"]])
    if(c[key]!==g[key])return why;
  return "same_declared_course_not_equivalence";
}
function runReview(input,base){
  const goalCandidate=runCourse(input.goalRunCourse,input.subjectKey);
  const goal=goalCandidate&&goalCandidate.distanceM===RUN_DISTANCES[input.objective]&&
    (!base.profile.goalRunSetting||base.profile.goalRunSetting===goalCandidate.setting)?goalCandidate:null;
  const raw=input.runPerformances,rows=Array.isArray(raw)?raw:[],level=levels.has(input.runHistoryStatus)?input.runHistoryStatus:"not_searched";
  const duplicates=new Map(),oldKeys=new Set(input.evidence.map(e=>e?.key).filter(opaque));
  for(const r of rows)if(opaque(r?.trace))duplicates.set(r.trace,(duplicates.get(r.trace)||0)+1);
  const observations=[],deps=new Set(),rejected=new Set();
  for(const r of rows){
    if(!r||typeof r!=="object"){rejected.add("invalid_source");continue;}
    if(r.subjectKey!==input.subjectKey||r.sport!=="run"){rejected.add("wrong_scope");continue;}
    const bad=[];
    if(r.date==null||r.date==="")bad.push("source_date_missing");
    else if(!date(r.date)||r.date>=input.asOf)bad.push("source_date_not_prior");
    if(!safe(r.trace,input.subjectKey)||!safe(r.dependencyKey,input.subjectKey)||duplicates.get(r.trace)>1||oldKeys.has(r.trace))bad.push("ambiguous_trace");
    if(r.review!=="accepted"||r.provenanceReviewed!==true||r.protocolReviewed!==true||!origins.has(r.origin))bad.push("unreviewed_source");
    if(r.completed!==true||!positive(r.timeSec)||r.unit!=="s"||r.timeConventionReviewed!==true)bad.push("completion_or_time_not_verified");
    if(!timings.has(r.timing)||r.timingReviewed!==true)bad.push("timing_method_not_verified");
    const c=runCourse(r,input.subjectKey);
    if(!c)bad.push("course_context_not_verified");
    if(bad.length){bad.forEach(x=>rejected.add(x));continue;}
    deps.add(r.dependencyKey);
    observations.push(freeze({value:r.timeSec,unit:"s",date:r.date,origin:r.origin,trace:r.trace,course:c,timing:r.timing,
      objectiveComparison:runComparison(c,goal),evidenceStatus:"caller_attested_not_independently_verified"}));
  }
  observations.sort((a,b)=>a.date.localeCompare(b.date)||a.trace.localeCompare(b.trace));
  if(input.goalRunCourse!=null&&!goal)rejected.add("goal_course_not_verified");
  if(raw!=null&&!Array.isArray(raw))rejected.add("invalid_source_collection");
  const exact=observations.filter(o=>o.objectiveComparison==="same_declared_course_not_equivalence");
  let state,action;
  if(rejected.size){state="needs_review";action="review_source";}
  else if(exact.length){state="existing_descriptive";action="review_existing_performance";}
  else if(observations.length){state="existing_other_context";action="review_source";}
  else if(!goal){state="goal_context_not_defined";action="review_source";}
  else if(level==="unavailable"){state="source_unavailable";action="verify_access";}
  else if(level==="complete"){state="no_match_in_reviewed_history";action="no_automatic_test";}
  else {state="history_not_complete";action="retrieve_existing_evidence";}
  const row=freeze({id:RUN_ID,axis:"objective_performance",kind:"observed_performance",unit:"s",state,observations:freeze(observations),
    displayValue:!rejected.size&&exact.length===1?exact[0].value:null,exactContextCount:exact.length,coverage:freeze({history:level}),
    rejectedReasons:freeze([...rejected].sort()),requestedForReview:true,testingAction:action,validity:"not_admitted",uncertainty:"not_calibrated",
    testingWaived:false,usedForLimiter:false,usedForPlan:false});
  const old=base.profile.metrics,shared=[...base.profile.sharedDependencyMetricSets];
  for(const dep of deps){
    const ids=[...new Set(input.evidence.filter(e=>e?.dependencyKey===dep&&
      old.some(m=>m.id===e.metric&&m.observations?.some(o=>o.trace===e.key))).map(e=>e.metric)),RUN_ID].sort();
    if(ids.length>1&&!shared.some(x=>x.length===ids.length&&x.every((id,i)=>id===ids[i])))shared.push(freeze(ids));
  }
  const profile=freeze({...base.profile,runCourseReviewVersion:RUN_COURSE_REVIEW_VERSION,goalRunCourse:goal,
    metrics:freeze([...old,row]),sharedDependencyMetricSets:freeze(shared)});
  return freeze({...base,profile,views:freeze({compass:profile,testing:profile,briefLocal:profile,
    hierarchy:freeze({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})})});
}

export function buildSignatureObjectivePerformanceReview(input){
  const base=buildSignatureDurationReview(input);
  if(base.profile&&input.sport==="run"&&Object.hasOwn(RUN_DISTANCES,input.objective)&&
     ["goalRunCourse","runPerformances","runHistoryStatus"].some(k=>Object.hasOwn(input,k)))return runReview(input,base);
  if(base.profile&&input.sport==="swim"&&input.objective==="swim_event"&&
     ["goalSwimPool","swimPerformances","swimHistoryStatus"].some(k=>Object.hasOwn(input,k)))
    return swimReview(input,base);
  if(!base.profile||input.sport!=="bike"||input.objective!=="bike_tt")return base;
  const goal=course(input.goalCourse,input.subjectKey);
  const goalMalformed=input.goalCourse!=null&&!goal;
  const withPower=input.ambition?.kind==="mean_power"||input.coursePowerPerformances!=null;
  const crossAmbiguous=crossConflicts(Array.isArray(input.coursePerformances)?input.coursePerformances:[],
    Array.isArray(input.coursePowerPerformances)?input.coursePowerPerformances:[]);
  const time=reviewCollection(input,goal,goalMalformed,input.coursePerformances,input.courseHistoryStatus,false,crossAmbiguous);
  const cols=[time];
  if(withPower)cols.push(reviewCollection(input,goal,goalMalformed,input.coursePowerPerformances,input.coursePowerHistoryStatus,true,crossAmbiguous));
  // Shared effort is a dependency, not independent evidence. Existing unrelated
  // metrics are not recalculated; keep their original rows intact.
  const existingMetrics=base.profile.metrics;
  const shared=[...base.profile.sharedDependencyMetricSets];
  const allDeps=new Set(cols.flatMap(c=>[...c.validDeps]));
  for(const dep of allDeps){
    const sourceMetrics=new Set(input.evidence.filter(e=>e?.dependencyKey===dep)
      .filter(e=>existingMetrics.some(m=>m.id===e.metric&&m.observations?.some(o=>o.trace===e.key)))
      .map(e=>e.metric));
    for(const c of cols)if(c.validDeps.has(dep))sourceMetrics.add(c.row.id);
    if(sourceMetrics.size>1){
      const ids=[...sourceMetrics].sort();
      if(!shared.some(x=>x.length===ids.length&&x.every((id,i)=>id===ids[i])))shared.push(freeze(ids));
    }
  }
  const profile=freeze({...base.profile,objectiveCourseReviewVersion:OBJECTIVE_COURSE_REVIEW_VERSION,
    goalCourse:goal,metrics:freeze([...existingMetrics,...cols.map(c=>c.row)]),sharedDependencyMetricSets:freeze(shared)});
  return freeze({...base,profile,views:freeze({compass:profile,testing:profile,briefLocal:profile,
    hierarchy:freeze({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})})});
}
