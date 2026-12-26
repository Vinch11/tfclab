/** Aggregate audit, caller supplies authorized local source objects. No fetch. */
import {buildNolioSourceReview} from "./signatureNolioSourceReview.mjs";
import {adaptNolio20minRecord} from "./signatureNolioRecordAdapter.mjs";
import {buildSignatureProfile} from "./signatureProfileReview.mjs";
import {assessRecord,checkActivity,routeHistory} from "./nolioSourcedRecord.mjs";
const increment=(x,k)=>x[k]=(x[k]??0)+1;
function expected(src,account){
 const state=assessRecord(src.spec,src.response);
 const matched=state==="sourced"?checkActivity(src.response.data[0],src.activity,account):state;
 const final=matched==="matched"?"sourced":matched;
 const route=routeHistory(final,"describe_20min");
 return {state:final==="sourced"?"sourced_observation_only":final,
   action:route==="describe_observation"?"describe_existing_observation":
     route==="search_existing_activity"?"retrieve_existing_activity":
     route==="verify_source"?(final==="unavailable"?"verify_access":"review_source"):"locked"};
}
export function auditNolioSourceReplay(profiles){
 const out={profiles:0,sources:0,expectedObservations:0,observationsPreserved:0,statesMatched:0,actionsMatched:0,
   noObservationWhenInadmissible:0,inadmissibleSources:0,canonicalParity:0,noCrossContextSelection:0,
   dualContextProfiles:0,lockedProfiles:0,retainedSourceStatuses:0,missingActionsNew:0,
   v1RetainedSourceStatuses:0,v1MissingActions:0,byContext:{},errors:{}};
 for(const input of profiles){
   out.profiles++;
   const y=buildNolioSourceReview(input),profile=y.profile;
   if(!profile){increment(out.errors,"profile_rejected");continue;}
   const metric=input.sport==="bike"?"record_power_20min":"record_pace_20min";
   const m=profile.metrics.find(x=>x.id===metric);
   if([y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile].every(v=>v===profile))out.canonicalParity++;
   if(m.observations.length>1){out.dualContextProfiles++;if(m.displayValue===null)out.noCrossContextSelection++;else increment(out.errors,"cross_context_selection");}
   if(y.scientificCandidate===false&&y.prescriptionAllowed===false&&y.activationAllowed===false&&y.externalPayload===null&&
      y.views.hierarchy.existingHierarchy==="unchanged"&&y.views.hierarchy.candidateRanking===null&&profile.score===null&&profile.goalFit===null&&
      profile.metrics.every(v=>v.testingWaived===false&&v.usedForLimiter===false&&v.usedForPlan===false&&
        v.validity==="not_admitted"&&(v.id===metric||v.displayValue===null)&&v.testingAction!=="discuss_targeted_test"&&v.uncertainty==="not_calibrated")&&
      m.coverage.history!=="complete")out.lockedProfiles++;else increment(out.errors,"unsafe_profile");
   const v1=buildSignatureProfile({sport:input.sport,subjectKey:input.subjectKey,asOf:"2026-12-20",
     objective:"observation_only",requestedTargets:[],evidence:input.sources.flatMap(src=>{
       const q=adaptNolio20minRecord({...src,sport:input.sport,account:input.account,subjectKey:input.subjectKey});
       return q.evidence?[q.evidence]:[];
     })});
   const prev=v1.profile.metrics.find(x=>x.id===metric);
   for(const src of input.sources){
     out.sources++;
     const context=src.context;
     const by=out.byContext[input.sport+"_"+context]??={};
     const e=expected(src,input.account);
     const o=m.sourceSearch.find(x=>x.context===context);
     increment(by,e.state);
     if(o){out.retainedSourceStatuses++;if(o.state===e.state)out.statesMatched++;else increment(out.errors,"state_mismatch");
       if(o.action===e.action)out.actionsMatched++;else increment(out.errors,"action_mismatch");}
     if(prev.sourceSearch?.find(x=>x.context===context))out.v1RetainedSourceStatuses++;
     const obs=m.observations.filter(x=>x.context===context);
     if(e.state==="sourced_observation_only"){
       out.expectedObservations++;
       const rec=src.response.data[0];
       const v=obs[0];
       if(obs.length===1&&v.value===rec.value&&v.date===rec.date&&v.unit===(input.sport==="run"?"s/km":"W")&&
          v.origin==="nolio_history"&&v.kind==="observation"&&v.method==="matched_1200s_record"&&
          v.sensorStatus==="not_verified"&&v.maximalityStatus==="not_verified"&&v.evidenceStatus==="caller_attested_not_independently_verified"&&
          v.trace===src.traceKey&&o?.trace===src.traceKey)out.observationsPreserved++;
       else increment(out.errors,"native_observation_mismatch");
     }else{
       out.inadmissibleSources++;
       if(!obs.length&&o?.trace===null)out.noObservationWhenInadmissible++;else increment(out.errors,"invalid_observation_displayed");
       if(o?.action===e.action&&e.action!=="locked")out.missingActionsNew++;
       if(prev.testingAction==="retrieve_existing_activity"||prev.testingAction==="verify_access"||prev.testingAction==="review_source")out.v1MissingActions++;
     }
   }
 }
 out.functionalGate=out.profiles===10&&out.sources===15&&out.canonicalParity===10&&out.lockedProfiles===10&&
 out.expectedObservations>0&&out.observationsPreserved===out.expectedObservations&&out.statesMatched===15&&out.actionsMatched===15&&
 out.noObservationWhenInadmissible===out.inadmissibleSources&&out.noCrossContextSelection===out.dualContextProfiles&&
 Object.keys(out.errors).length===0;
 return {...out,scientificCandidate:false,coachingValidityEvaluated:false,intervalCalibrationEvaluated:false};
}
