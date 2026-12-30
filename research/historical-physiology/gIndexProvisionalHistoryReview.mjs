/** Research-only provisional G-Index review; observations, not physiology. No I/O. */
import {checkActivity} from "./nolioSourcedRecord.mjs";
const config=Object.freeze({
  bike_route:{sport:"bike",context:"route",cat:"ppr",unit:"W",windows:[15,30,60,300]},
  bike_trainer:{sport:"bike",context:"trainer",cat:"ppr",unit:"W",windows:[15,30,60,300]},
  run_route:{sport:"run",context:"route",cat:"par",unit:"s/km",windows:[15,300]},
});
export const HISTORY_REVIEW_CONFIG=config;
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const positive=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const prior=x=>date(x)&&x>="2026-09-19"&&x<="2026-12-17"&&x<"2026-12-27";
const cell=(durationSec,state,observation=null)=>({durationSec,state,observation});
const validShape=(c,r,n,d,inPeriod)=>r?.record_type==="time"&&r.cat===d.cat&&r.inner_val===n&&r.sport_id===c.sport&&r.unit===d.unit&&positive(r.value)&&inPeriod(r.date)&&typeof r.training_id==="string"&&/^trn_\S+$/.test(r.training_id)&&typeof r.source==="string"&&!!r.source;
const completeRow=(r,a,subject,n)=>checkActivity(r,a,subject)==="matched"&&a.source===r.source&&a.duration?.unit==="s"&&positive(a.duration.value)&&a.duration.value>=n;
const states=new Set(["sourced_observation_only","empty","window_absent","sport_absent","incomplete","conflict","unavailable"]);
function reviewCell(c,n,d,subject,inPeriod){
  if(c.scope==="sport_absent")return cell(n,"sport_absent");
  if(c.scope==="conflict")return cell(n,"conflict");
  if(c.scope!=="ready"||typeof c.sport!=="string"||!Array.isArray(c.catalogWindows))return cell(n,"unavailable");
  if(!c.catalogWindows.includes(n))return cell(n,"window_absent");
  const res=c.response;
  if(res?.ok!==true||res.restriction||res.has_more!==false||!Array.isArray(res.data))return cell(n,"unavailable");
  if(res.data.some(x=>!x||!d.windows.includes(x.inner_val)||!c.catalogWindows.includes(x.inner_val)))return cell(n,"incomplete");
  const rec=res.data.filter(r=>r.inner_val===n);
  if(!rec.length)return cell(n,"empty");
  if(rec.length!==1)return cell(n,"conflict");
  const [r]=rec;
  if(r.restriction)return cell(n,"unavailable");
  if(!validShape(c,r,n,d,inPeriod))return cell(n,"incomplete");
  const cal=c.calendars?.[r.date];
  if(cal?.ok!==true||cal.complete!==true||!Array.isArray(cal.matches))return cell(n,"unavailable");
  const matches=cal.matches.filter(a=>a?.id===r.training_id);
  if(matches.length!==1)return cell(n,matches.length?"conflict":"incomplete");
  const [a]=matches;
  if(a.restriction)return cell(n,"unavailable");
  if(checkActivity(r,a,subject)!=="matched"||a.source!==r.source)return cell(n,"conflict");
  if(!completeRow(r,a,subject,n))return cell(n,"incomplete");
  const detail=c.details?.[r.training_id];
  if(detail?.ok!==true||detail.restricted||!detail.detail||detail.detail.restriction)return cell(n,"unavailable");
  const b=detail.detail;
  if(checkActivity(r,b,subject)!=="matched"||b.source!==r.source||b.duration?.value!==a.duration.value)return cell(n,"conflict");
  if(!completeRow(r,b,subject,n))return cell(n,"incomplete");
  return cell(n,"sourced_observation_only",{durationSec:n,value:r.value,unit:r.unit,date:r.date,
    origin:"nolio_history",source:r.source,context:d.context,
    // Source-local ordinal: no native ID leaves this module.
    activityRef:"activity-"+(res.data.findIndex(x=>x.training_id===r.training_id)+1),
    sensorStatus:"not_verified",maximalityStatus:"not_verified"});
}
function contextReview(c,subject,inPeriod){
 const d=config[c?.context];
 if(!d)return null;
 const cells=d.windows.map(n=>reviewCell(c,n,d,subject,inPeriod));
 const obs=cells.flatMap(x=>x.observation?[x.observation]:[]);
 const shorts=obs.filter(o=>o.durationSec<300),long=obs.find(o=>o.durationSec===300);
 const pair=!!long&&shorts.length>0;
 // Same-context order check for top-1 records, no physiologic interpretation.
 const monotonic=obs.every((a,i)=>obs.slice(i+1).every(b=>d.cat==="ppr"?a.value>=b.value:a.value<=b.value));
 const comparison=pair?(monotonic?"mechanical_comparison_available":"mechanical_source_conflict"):"missing_comparable_observations";
 const dependency=!pair?null:shorts.some(o=>o.activityRef===long.activityRef)?"at_least_one_shared_activity":"distinct_activities_not_independent_proof";
 return {context:c.context,sport:d.sport,cells,comparison,dependency,monotonic,
    hasShort:shorts.length>0,has300:!!long,profile:"indeterminate",goalFit:null,
    scientificAdmission:false,rank:null,prescriptionAllowed:false,testingWaived:false,externalPayload:null};
}
function reviewScopedHistory(input,size,inPeriod=prior){
 if(!Array.isArray(input)||input.length!==size||new Set(input.map(x=>x?.subject)).size!==size||
    input.some(x=>!x||typeof x.subject!=="string"||!/^usr_\w+$/.test(x.subject)||!Array.isArray(x.contexts)||x.contexts.length!==3||
      new Set(x.contexts.map(c=>c?.context)).size!==3||x.contexts.some(c=>!c||!Object.hasOwn(config,c.context))))throw Error("Invalid frozen sample");
 // A single record/linked activity cannot be transferred across subjects or contexts.
 const links=new Map(), conflict=new Set();
 for(const x of input)for(const c of x.contexts)for(const r of c.response?.data??[]){
  if(typeof r?.training_id!=="string")continue;
  const key=x.subject+"|"+c.context,prev=links.get(r.training_id);
  if(prev&&prev!==key){conflict.add(prev);conflict.add(key);}
  else links.set(r.training_id,key);
 }
 return input.map(x=>({contexts:x.contexts.map(c=>contextReview(conflict.has(x.subject+"|"+c.context)?{...c,scope:"conflict"}:c,x.subject,inPeriod)),
    profile:"indeterminate",score:null,goalFit:null,scientificAdmission:false,rank:null,prescriptionAllowed:false,externalPayload:null}));
}
// Preserve the frozen cohort audit. Individual review must not masquerade as that sample.
export function reviewGIndexHistory(input){return reviewScopedHistory(input,5);}
export function reviewGIndexHistoryCase(input){
 if(!input||Array.isArray(input)||typeof input!=="object")throw Error("Invalid individual dossier");
 return reviewScopedHistory([input],1)[0];
}
// New consultation mode: the date of retrieval is declared by the local collector,
// not a historical snapshot attestation. Keep the frozen audit unchanged.
export function reviewCurrentGIndexHistoryCase(input){
 if(!input||Array.isArray(input)||typeof input!=="object")throw Error("Invalid consultation dossier");
 const {reviewDate,retrievedDate,dateFrom,dateTo,dossier}=input;
 if(![reviewDate,retrievedDate,dateFrom,dateTo].every(date)||retrievedDate!==reviewDate||
   dateFrom>dateTo||dateTo>=reviewDate)throw Error("Invalid consultation dates");
 if(!dossier||Array.isArray(dossier)||!Array.isArray(dossier.contexts))throw Error("Invalid consultation contexts");
 for(const c of dossier.contexts){
  if(!c||!Object.hasOwn(config,c.context))throw Error("Unknown consultation context");
  if(c.scope!=="ready")continue;
  if(!Array.isArray(c.catalogWindows))throw Error("Missing consultation catalog");
  const d=config[c.context],windows=d.windows.filter(n=>c.catalogWindows.includes(n));
  if(!windows.length)continue;
  const q=c.query;
  if(!q||q.retrievedDate!==retrievedDate||q.dateFrom!==dateFrom||q.dateTo!==dateTo||
    q.sport!==c.sport||q.category!==d.cat||q.axis!=="time"||q.top!==1||
    !Array.isArray(q.windows)||q.windows.length!==windows.length||
    q.windows.some((n,i)=>n!==windows[i]))throw Error("Inconsistent consultation query");
 }
 const inPeriod=x=>date(x)&&x>=dateFrom&&x<=dateTo&&x<reviewDate;
 const result=reviewScopedHistory([dossier],1,inPeriod)[0];
 return {...result,reviewWindow:{dateFrom,dateTo,reviewDate,retrievedDate,kind:"live_declared_consultation"}};
}
export function aggregateGIndexHistory(reviews){
 const groups={};
 for(const x of reviews)for(const c of x.contexts){
  const g=groups[c.context]??={contexts:0,states:{},windows:{},pair:0,coherentPair:0,sourceConflict:0,sharedActivity:0,distinctActivity:0,shortWith300Missing:0,only300:0,neither:0};
  g.contexts++;
  for(const a of c.cells){if(!states.has(a.state))throw Error("Unknown state");g.states[a.state]=(g.states[a.state]??0)+1;const w=g.windows[a.durationSec]??={};w[a.state]=(w[a.state]??0)+1;}
  if(c.hasShort&&c.has300){g.pair++;if(c.monotonic)g.coherentPair++;else g.sourceConflict++;if(c.dependency==="at_least_one_shared_activity")g.sharedActivity++;else g.distinctActivity++;}
  else if(c.hasShort)g.shortWith300Missing++;else if(c.has300)g.only300++;else g.neither++;
 }
 return {subjects:reviews.length,contexts:reviews.reduce((s,x)=>s+x.contexts.length,0),groups};
}
