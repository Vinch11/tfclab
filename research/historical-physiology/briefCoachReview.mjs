import {projectTteDurability} from './tteDurabilityProjection.mjs';
// Offline, fictitious-only review adapter. Never imported by the application.
const GOALS=['bike_tt','5k','10k','half_marathon','marathon','ultra','70.3','ironman'];
const TRI=['70.3','ironman'];
export const SCENARIOS=['paired','planned','proxy','mismatch','missing'];
export function sportsFor(goal){return TRI.includes(goal)?['bike','run']:goal==='bike_tt'?['bike']:GOALS.includes(goal)?['run']:[];}
export const goals=Object.freeze(GOALS);
export const EXTERNAL_PREVIEW='Module de recherche non intégré. Aucun contenu de recherche transmis.';
const axesBySport={bike:['critical_power','pma','vo2peak','lt1','lt2','mlss','tte','durability','vlamax','economy'],run:['critical_speed','vma','vo2peak','lt1','lt2','mlss','tte','durability','vlamax','economy']};
const demo=x=>typeof x==='string'&&/^demo-[a-z0-9-]{1,48}$/.test(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const before=(x,cutoff)=>date(x)&&date(cutoff)&&x<cutoff;
const refs=x=>Array.isArray(x)&&x.length>0&&x.every(demo);
const valid=(r,cutoff)=>r&&demo(r.protocol)&&before(r.date,cutoff)&&refs(r.evidenceRefs);
function checkTte(r,cutoff){return !r||valid(r,cutoff)&&valid(r.anchor,cutoff);}
function checkDurability(r,cutoff){
 if(!r)return true;
 if(!demo(r.protocol)||!demo(r.loadRef)||!before(r.loadDate,cutoff))return false;
 if(r.kind==='decoupling')return valid(r,cutoff)&&r.loadDate===r.date;
 if(r.kind!=='paired')return false;
 return [r.fresh,r.fatigued].every(q=>valid(q,cutoff)&&(!q.anchor||valid(q.anchor,cutoff)))&&r.fresh.date<=r.loadDate&&r.loadDate<=r.fatigued.date;
}
const refuse=()=>({status:'review_required',value:null,usedForLimiter:false,usedForPlan:false});
function safeAxis(axis,dates){
 // Only explicit fields; no free text or untrusted extras.
 return {status:axis.status,value:axis.value,unit:axis.unit??null,reference:axis.reference??null,referenceValue:axis.referenceValue??null,referenceUnit:axis.referenceUnit??null,metric:axis.metric??null,context:axis.context??null,
   sources:(axis.evidenceRefs??[]).filter(demo).map(ref=>({ref,date:dates.get(ref)??null})),usedForLimiter:false,usedForPlan:false};
}
export function buildBriefReview(input={}){
 if(!input||typeof input!=='object')input={};
 const {sport,objective,cutoff,baseline}=input;
 const scope=sportsFor(objective).includes(sport)&&date(cutoff);
 const rankOk=scope&&baseline?.sport===sport&&baseline?.objective===objective&&before(baseline.date,cutoff)&&demo(baseline.source)&&Array.isArray(baseline.order)&&baseline.order.length>0&&new Set(baseline.order).size===baseline.order.length&&baseline.order.every(x=>axesBySport[sport].includes(x));
 const tOk=scope&&checkTte(input.tte,cutoff),dOk=scope&&checkDurability(input.durability,cutoff);
 const result=projectTteDurability({sport,objective,tte:tOk?input.tte:undefined,durability:dOk?input.durability:undefined});
 // Preserve no ambiguous dates: same reference on different days is a conflict.
 const dates=new Map(),conflicts=new Set();
 const add=(r)=>{if(!r)return;for(const ref of r.evidenceRefs??[]){if(dates.has(ref)&&dates.get(ref)!==r.date)conflicts.add(ref);dates.set(ref,r.date);}};
 if(tOk){add(input.tte);add(input.tte?.anchor);}
 if(dOk){const d=input.durability; if(d){if(d.kind==='decoupling'){add(d);}else{add(d.fresh);add(d.fatigued);add(d.fresh?.anchor);add(d.fatigued?.anchor);}add({evidenceRefs:[d.loadRef],date:d.loadDate});}}
 const safe=(a,ok)=>safeAxis(ok&&!(a.evidenceRefs??[]).some(ref=>conflicts.has(ref))?a:refuse(),dates);
 const tte=safe(result.axes.tte,tOk),durability=safe(result.axes.durability,dOk);
 const shared=tte.sources.map(x=>x.ref).filter(x=>durability.sources.some(y=>y.ref===x));
 const review=input.coachReview==='noted'?'noted':'pending';
 return {
   mode:'fictitious_research_only',scope:scope?{sport,objective,cutoff,context:result.context}:null,
   existing:rankOk?{status:'preexisting_not_revalidated',order:[...baseline.order],source:baseline.source,date:baseline.date}:{status:'unavailable',order:null},
   hypotheses:{tte:{...tte,rank:null,weight:null},durability:{...durability,rank:null,weight:null},
     vlamax:{status:'not_identified',value:null,rank:null,weight:null,usedForLimiter:false,usedForPlan:false},
     independentRatio:{status:'independent_anchor_required',value:null,rank:null,weight:null,usedForLimiter:false,usedForPlan:false}},
   sharedEvidence:[...new Set(shared)],conflictingEvidence:[...conflicts],independenceEstablished:false,
   next:{tte:tte.value===null?'retrieve_existing_reference_and_hold':'review_reference_and_stop_reason',durability:durability.value===null||durability.status==='proxy_only'?'retrieve_comparable_fresh_fatigued_records':'review_load_and_matched_protocol',vlamax:'retrieve_prior_history_and_compatible_lactate_or_review_targeted_test'},
   coachReview:review,prescriptiveRanking:null,priorityWeights:null,plan:null,zones:null,loadChange:null,
   activationAllowed:false,exportAllowed:false,externalPayload:null,externalPreview:EXTERNAL_PREVIEW
 };
}
export function makeDemo(objective,sport,scenario='paired',coachReview='pending'){
 const bike=sport==='bike',postBike=!bike&&TRI.includes(objective),context=postBike?'post_bike':'same_sport';
 const unit=bike?'W':'m/s';
 const anchor={kind:bike?'FTP':'CS',unit,value:bike?300:4,protocol:'demo-reference',date:'2026-12-01',evidenceRefs:['demo-anchor']};
 let tte={kind:'observed',sport,context:'fresh',date:'2026-12-04',minutes:bike?50:35,protocol:'demo-maintien',continuous:true,atReference:true,stop:scenario==='planned'?'planned':'exhaustion',evidenceRefs:['demo-tte'],anchor};
 let fresh={metric:bike?'mean_power':'mean_speed',unit,value:bike?300:4.2,durationSec:1200,evidenceRefs:['demo-frais'],protocol:'demo-effort-20',date:'2026-12-04'};
 let fatigued={...fresh,value:bike?270:3.99,evidenceRefs:['demo-fatigue'],date:'2026-12-06',durationSec:scenario==='mismatch'?600:1200};
 let durability={kind:'paired',sport,context,protocol:'demo-efforts-compares',preloadMinutes:postBike||bike?120:90,loadRef:'demo-charge',loadDate:'2026-12-06',comparable:true,fresh,fatigued};
 if(scenario==='proxy')durability={kind:'decoupling',sport,context,pct:9.1,protocol:'demo-proxy',evidenceRefs:['demo-proxy'],date:'2026-12-06',loadRef:'demo-charge',loadDate:'2026-12-06',preloadMinutes:90,comparable:true};
 if(scenario==='missing'){tte=undefined;durability=undefined;}
 return {sport,objective,cutoff:'2026-12-19',baseline:{sport,objective,date:'2026-12-01',source:'demo-classement',order:bike?['pma','critical_power']:['critical_speed','vma']},tte,durability,coachReview};
}
