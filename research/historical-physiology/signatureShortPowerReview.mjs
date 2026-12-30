/** Native short-duration power records, not MPP, APR, VLamax or a new score.
 * Local research-only, scope is the frozen own-account pilot.
 * Account and calendar attestations are not independent sensor verification.
 */
import {buildSignatureObjectivePerformanceReview} from "./signatureObjectivePerformanceReview.mjs";
const freeze=Object.freeze;
export const SHORT_POWER_REVIEW_VERSION="signature-short-power-records-v1";
export const WINDOWS=freeze([1,5,15,30,60]);
const CONTEXT=freeze({route:"Vélo - Route",trainer:"Vélo - Home Trainer"});
const label=x=>typeof x==="string"?x:x?.untrusted_text;
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
const positive=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const native=(x,p)=>typeof x==="string"&&x.startsWith(p)&&/^[a-zA-Z0-9_]+$/.test(x);
const within=(d,s)=>date(d)&&d>="2026-09-19"&&d<="2026-12-17"&&d<s.asOf;
const cell=(seconds,state,observation=null)=>freeze({seconds,state,observation,
  testingAction:state==="sourced_observation_only"?"describe_existing_observation":
    ["empty","sport_absent","window_absent"].includes(state)?"retrieve_existing_evidence":
    state==="unavailable"?"verify_access":"review_source"});
function contextResult(context,cells){
  const found=cells.flatMap(c=>c.observation?[c.observation]:[]);
  const groups=[];
  for(const trace of new Set(found.map(r=>r.activityRef))){
    const windows=found.filter(r=>r.activityRef===trace).map(r=>r.durationSec);
    groups.push(freeze({activityRef:trace,windows:freeze(windows),interpretation:windows.length>1?"same_activity_not_independent_efforts":"source_activity_not_exact_effort"}));
  }
  return freeze({context,cells:freeze(cells),observations:freeze(found),activityGroups:freeze(groups),
    coverage:"partial",sensorVerified:false,maximalityVerified:false});
}
const all=(context,state)=>contextResult(context,WINDOWS.map(n=>cell(n,state)));
function sourceState(r,n,s,c,sport){
  if(r?.restriction)return ["unavailable",null];
  if(!r||r.record_type!=="time"||r.cat!=="ppr"||r.inner_val!==n||
     r.sport_id!==sport||label(r.unit)!=="W"||!positive(r.value)||!native(r.training_id,"trn_")||!within(r.date,s))
    return ["incomplete",null];
  const a=c.calendarMatches.filter(x=>x?.id===r.training_id),d=c.details.filter(x=>x?.id===r.training_id);
  if(a.length!==1||d.length!==1)return ["incomplete",null];
  const [x]=a,[y]=d;
  if(x.restriction||y.restriction)return ["unavailable",null];
  if(x.user!==c.accountId||y.user!==c.accountId||x.sport!==sport||y.sport!==sport||x.date_start!==r.date||y.date_start!==r.date||
     typeof x.source!=="string"||!x.source||x.source!==y.source||r.source!==x.source)return ["conflict",null];
  const xd=x.duration,yd=y.duration;
  if(label(xd?.unit)!=="s"||label(yd?.unit)!=="s"||!positive(xd?.value)||!positive(yd?.value)||xd.value!==yd.value||yd.value<n)return ["incomplete",null];
  // Pseudonym is local to context/response; never leak raw IDs or permit it to
  // be mistaken for an exact effort reference.
  const k=[...new Set(c.response.data.map(z=>z?.training_id))].indexOf(r.training_id);
  const ref="ref-short-"+c.context+"-"+(k+1);
  if(ref===s.subjectKey)return ["incomplete",null];
  return ["sourced_observation_only",freeze({durationSec:n,value:r.value,unit:"W",date:r.date,
    origin:"nolio_history",context:c.context,activityRef:ref,kind:"native_best_power_over_duration",
    sensorStatus:"not_verified",maximalityStatus:"not_verified",
    interpretation:n===1?"single_second_record_not_mpp":"duration_record_not_metabolic_measure",
    evidenceStatus:"source_metadata_linked_not_physiologically_validated"})];
}
export function reviewShortPowerContext(scope,input){
  const context=input?.context;
  if(!Object.hasOwn(CONTEXT,context))return null;
  if(scope?.sport!=="bike"||!date(scope.asOf)||!opaque(scope.subjectKey)||input.ownCalendarReviewed!==true||
     scope.shortPowerOwnAccount?.reviewed!==true||scope.shortPowerOwnAccount?.subjectKey!==scope.subjectKey||
     scope.shortPowerOwnAccount?.accountId!==input.accountId||
     !native(input.accountId,"usr_")||!Array.isArray(input.sportCatalog)||input.catalogComplete!==true||
     !Array.isArray(input.powerWindows)||!Array.isArray(input.calendarMatches)||!Array.isArray(input.details))
    return all(context,"unavailable");
  const matches=input.sportCatalog.filter(x=>x?.is_active===true&&label(x.name)===CONTEXT[context]);
  if(!matches.length)return all(context,"sport_absent");
  if(matches.length!==1||!native(matches[0].sport,"spt_"))return all(context,"unavailable");
  const sport=matches[0].sport;
  const r=input.response;
  if(!r||r.restriction||r.has_more!==false||!Array.isArray(r.data)||input.calendarComplete!==true)return all(context,"unavailable");
  if(r.data.some(x=>!x||!WINDOWS.includes(x.inner_val)||!input.powerWindows.includes(x.inner_val)))return all(context,"incomplete");
  return contextResult(context,WINDOWS.map(n=>{
    if(!input.powerWindows.includes(n))return cell(n,"window_absent");
    const rows=r.data.filter(x=>x.inner_val===n);
    if(!rows.length)return cell(n,"empty");
    if(rows.length!==1)return cell(n,"conflict");
    const [state,obs]=sourceState(rows[0],n,scope,input,sport);
    return cell(n,state,obs);
  }));
}
/** Composite local coach profile, never a request to create/waive testing. */
export function buildSignatureShortPowerReview(input){
  const base=buildSignatureObjectivePerformanceReview(input);
  if(!base.profile||input.sport!=="bike"||!Object.hasOwn(input,"shortPowerContexts"))return base;
  const rows=Array.isArray(input.shortPowerContexts)?input.shortPowerContexts:[];
  let contexts=Object.keys(CONTEXT).map(context=>{
    const candidates=rows.filter(x=>x?.context===context);
    return candidates.length===1?reviewShortPowerContext(input,candidates[0]):all(context,candidates.length?"incomplete":"unavailable");
  });
  // An own-account or source cannot be shared across different bike-sport
  // contexts. Refuse mismatched accounts / shared raw activity ID rather than
  // implying a cross-context power-duration curve.
  const byContext=Object.keys(CONTEXT).map(context=>rows.filter(r=>r?.context===context));
  if(byContext.every(x=>x.length===1)){
    const [a,b]=byContext.map(x=>x[0]);
    const ar=Array.isArray(a.response?.data)?a.response.data:[],br=Array.isArray(b.response?.data)?b.response.data:[];
    if(a.accountId!==b.accountId||ar.some(x=>x?.training_id&&br.some(y=>y?.training_id===x.training_id)))
      contexts=Object.keys(CONTEXT).map(context=>all(context,"conflict"));
  }
  const obs=contexts.flatMap(c=>c.observations);
  const row=freeze({id:"record_short_power_windows",axis:"performance",kind:"observation_collection",unit:"W",
    state:obs.length?"existing_descriptive":"unavailable",observations:freeze(obs),displayValue:null,
    coverage:"partial",requestedForReview:false,
    testingAction:contexts.some(c=>c.cells.some(x=>["conflict","incomplete"].includes(x.state)))?"review_source":
      contexts.some(c=>c.cells.some(x=>x.state==="unavailable"))?"verify_access":
      contexts.some(c=>c.cells.some(x=>["empty","sport_absent","window_absent"].includes(x.state)))?"retrieve_existing_evidence":"describe_existing_observation",
    validity:"not_admitted",uncertainty:"not_calibrated",testingWaived:false,usedForPlan:false,usedForLimiter:false});
  const profile=freeze({...base.profile,shortPowerReviewVersion:SHORT_POWER_REVIEW_VERSION,shortPowerHistory:freeze(contexts),
    metrics:freeze([...base.profile.metrics,row])});
  return freeze({...base,profile,views:freeze({compass:profile,testing:profile,briefLocal:profile,
    hierarchy:freeze({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})})});
}
