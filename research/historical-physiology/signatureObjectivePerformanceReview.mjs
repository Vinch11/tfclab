/** Research-only objective course time review, never a Goal Fit model.
 * Caller attestations and exact context matching are not scientific equivalence.
 */
import {buildSignatureDurationReview} from "./signatureDurationReview.mjs";

export const OBJECTIVE_COURSE_REVIEW_VERSION="signature-course-performance-v1";
const freeze=Object.freeze;
const positive=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
const safe=(x,s)=>opaque(x)&&x!==s;
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const settings=new Set(["outdoor_course","indoor_simulation"]);
const origins=new Set(["nolio_history","garmin_history","existing_test_report"]);
const levels=new Set(["complete","partial","unavailable","not_searched"]);
const ID="objective_course_time";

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
function reason(r,input,duplicates,existingKeys){
  if(!r||typeof r!=="object")return "invalid_source";
  if(r.subjectKey!==input.subjectKey||r.sport!=="bike")return "wrong_scope";
  if(r.date===undefined||r.date===null||r.date==="")return "source_date_missing";
  if(!date(r.date)||r.date>=input.asOf)return "source_date_not_prior";
  if(!safe(r.trace,input.subjectKey)||!safe(r.dependencyKey,input.subjectKey)||
     duplicates.get(r.trace)>1||existingKeys.has(r.trace))return "ambiguous_trace";
  if(r.review!=="accepted"||r.provenanceReviewed!==true||r.protocolReviewed!==true||
     !origins.has(r.origin))return "unreviewed_source";
  if(r.completed!==true||!positive(r.timeSec)||r.unit!=="s")return "completion_or_time_not_verified";
  if(!course(r,input.subjectKey))return "course_context_not_verified";
  return null;
}
export function buildSignatureObjectivePerformanceReview(input){
  const base=buildSignatureDurationReview(input);
  if(!base.profile||input.sport!=="bike"||input.objective!=="bike_tt")return base;
  const goal=course(input.goalCourse,input.subjectKey);
  const goalMalformed=input.goalCourse!=null&&!goal;
  const rows=Array.isArray(input.coursePerformances)?input.coursePerformances:[];
  const malformedRows=input.coursePerformances!=null&&!Array.isArray(input.coursePerformances);
  const level=levels.has(input.courseHistoryStatus)?input.courseHistoryStatus:"not_searched";
  const duplicates=new Map();
  for(const r of rows)if(opaque(r?.trace))duplicates.set(r.trace,(duplicates.get(r.trace)||0)+1);
  const existingKeys=new Set(input.evidence.map(e=>e?.key).filter(opaque));
  const observations=[], validDeps=new Set(), rejectedReasons=new Set();
  for(const r of rows){
    const why=reason(r,input,duplicates,existingKeys);
    if(why){rejectedReasons.add(why);continue;}
    const sourceCourse=course(r,input.subjectKey);
    validDeps.add(r.dependencyKey);
    observations.push(freeze({value:r.timeSec,unit:"s",date:r.date,origin:r.origin,trace:r.trace,
      course:sourceCourse,objectiveComparison:compatibility(sourceCourse,goal),
      evidenceStatus:"caller_attested_not_independently_verified"}));
  }
  observations.sort((a,b)=>a.date.localeCompare(b.date)||a.trace.localeCompare(b.trace));
  const exact=observations.filter(o=>o.objectiveComparison==="same_declared_course_not_equivalence");
  const needsReview=goalMalformed||malformedRows||rejectedReasons.size>0;
  let state,action;
  if(needsReview){state="needs_review";action="review_source";}
  else if(exact.length){state="existing_descriptive";action="review_existing_performance";}
  else if(observations.length){state="existing_other_context";action="review_source";}
  else if(!goal){state="goal_context_not_defined";action="review_source";}
  else if(level==="unavailable"){state="source_unavailable";action="verify_access";}
  else if(level==="complete"){state="no_match_in_reviewed_history";action="no_automatic_test";}
  else {state="history_not_complete";action="retrieve_existing_evidence";}
  if(goalMalformed)rejectedReasons.add("goal_context_not_verified");
  if(malformedRows)rejectedReasons.add("invalid_source_collection");
  // Retain already reviewed values from different contexts, but do not select a
  // scalar when the input collection is ambiguous or has multiple exact matches.
  const row=freeze({id:ID,axis:"objective_performance",kind:"observed_performance",unit:"s",
    state,observations:freeze(observations),displayValue:!needsReview&&exact.length===1?exact[0].value:null,
    coverage:freeze({history:level}),exactContextCount:exact.length,
    rejectedReasons:freeze([...rejectedReasons].sort()),requestedForReview:true,testingAction:action,
    validity:"not_admitted",uncertainty:"not_calibrated",testingWaived:false,usedForLimiter:false,usedForPlan:false});
  // Shared effort is a dependency, not independent evidence. Existing unrelated
  // metrics are not recalculated; keep their original rows intact.
  const existingMetrics=base.profile.metrics;
  const shared=[...base.profile.sharedDependencyMetricSets];
  for(const dep of validDeps){
    const sourceMetrics=new Set(input.evidence.filter(e=>e?.dependencyKey===dep)
      .filter(e=>existingMetrics.some(m=>m.id===e.metric&&m.observations?.some(o=>o.trace===e.key)))
      .map(e=>e.metric));
    if(sourceMetrics.size){
      const ids=[...sourceMetrics,ID].sort();
      if(!shared.some(x=>x.length===ids.length&&x.every((id,i)=>id===ids[i])))shared.push(freeze(ids));
    }
  }
  const profile=freeze({...base.profile,objectiveCourseReviewVersion:OBJECTIVE_COURSE_REVIEW_VERSION,
    goalCourse:goal,metrics:freeze([...existingMetrics,row]),sharedDependencyMetricSets:freeze(shared)});
  return freeze({...base,profile,views:freeze({compass:profile,testing:profile,briefLocal:profile,
    hierarchy:freeze({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})})});
}
