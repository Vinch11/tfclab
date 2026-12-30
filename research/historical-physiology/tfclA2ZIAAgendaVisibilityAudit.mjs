/** R-A2Z-10: isolated native agenda checks, no real plans or remote calls. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "src/lib/plan/qa/finalValidation.ts": "c575561d65ddde8f5bbf4b21e24645f703f9e68c",
  "supabase/functions/_shared/planExportSafety.ts": "80151e132f5ad8730931a98f4833d6b2d4d338f2",
  "src/lib/plan/raceCalendarValidation.ts": "8c06e74f4025a4f5dc2cbfde6a31e6991c06d7cb",
  "src/lib/plan/specificPaceQuotas.ts": "e422ac3c3b2f09b73995777c073616d657883a51",
  "supabase/functions/_shared/sessionQuotaAccounting.ts": "0cc7834c57ffe4afb3d21c0be9bf5bc4fb6fe6c6",
  "src/lib/plan/coachReviewChecks.ts": "1c0ac23ce3af270b1d0427783ee6cf304594509c",
  "src/lib/plan/planAdvisoryPolicy.ts": "b1a0c45dc4cd0aa851785e19db6b6645a2dfe17f",
  "src/lib/plan/validateWeeklyQuotas.ts": "09be1abf34606f652d6b9cbaffc23a336500539a",
  "src/components/plan/CoachReviewChecklist.tsx": "19e73519c68561fb158679f931b80b4cb5031f77",
  "supabase/functions/_shared/raceDayIdentity.ts": "31c90d003b852033038fcdd6b025eb6e8085e2d2",
  "supabase/functions/_shared/planDiagnosticPrivacy.ts": "06449feb8c0a477e6634f7115c7e35ca0b730d60",
  "src/lib/plan/coachVolumeValidation.ts": "d9cc4677b8aa52333c127922d163454d62c884fd",
  "supabase/functions/_shared/raceCalendarProtection.ts": "a494254e7f6f5ea9fcaf59de7589f15c1bdae943",
  "src/lib/plan/slFloorAudit.ts": "d3e123a94d98ff283f57c23b2908f6c932e29ab4",
  "src/lib/plan/planDeliverySafety.ts": "82d15d90c1f602f620db410c0f9d127607503121",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "src/lib/plan/constraintRules.ts": "12fdc6f491f1ba0b3d2d976a70c7a1a9177ff7b6",
  "src/engines/plan/weeklySlotLayout.ts": "842bd17dd04b40097c8c6abe80bef7ab4f5b0f37",
  "src/components/NolioSendPlanCard.tsx": "ced0201c855f004fba7dbc22a0f7e424a7bc8c73",
  "supabase/functions/nolio-send-plan/index.ts": "c07f9dc28148f49f45d88b4656d16b659ff45a9a",
  "src/lib/plan/racePaceText.ts": "51f2fdfc0a5cf887998262e687b8fe93de153cdd",
  "src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/engines/plan/planValidator.ts": "bc5f31f6c43b9654536bd812ef14f32c823e9e53"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=n=>src[Object.keys(src).find(p=>p.endsWith('/'+n+'.ts')||p.endsWith('/'+n+'.tsx'))];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z10-'));
function between(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
const files=['raceDayIdentity','sessionQuotaAccounting','repairSportingEquivalence','raceCalendarProtection','specificPaceQuotas','planDiagnosticPrivacy','slFloorAudit','weeklySlotLayout','validateWeeklyQuotas','constraintRules','planAdvisoryPolicy','coachVolumeValidation','raceCalendarValidation','planDeliverySafety','planExportSafety','coachReviewChecks','planValidator','racePaceText','finalValidation','projection','sonner','workoutLibrary','repairCatalogMetadata'];
function write(n,ts){let js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/(\bfrom\s+)(['"])([^'"]+)\2/g,(m,p,q,k)=>{const b=path.basename(k).replace(/\.(ts|mjs)$/,'');assert(files.includes(b),'unmapped import '+k);return p+'"./'+b+'.mjs"'});fs.writeFileSync(path.join(tmp,n+'.mjs'),js);}
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
try{
 for(const n of files.slice(0,16))write(n,S(n));
 const v=S('planValidator');
 write('planValidator',`import {isRaceDaySession} from './raceDayIdentity.mjs';\n`+
 v.match(/^const DELOAD_PATTERNS = .*;$/m)[0]+'\n'+
 between(v,'export function weekHasRaceDay(', '\n/**')+
 between(v,'export function parseSessionDurationMin(', '\n/**')+
 'export '+between(v,'function validateSessionDensity(', '\n/**')+
 between(v,'const ACTIVE_CONTENT_IN_REST_PATTERN =', '/** Rule 17')+
 '\nexport {validateRestDayCoherence,hasNonNegatedActiveContent};');
 write('racePaceText',between(S('racePaceText'),'export function roadRunObjectiveDistanceKm(', '\n/**'));
 write('finalValidation',between(S('finalValidation'),'const STRUCTURALLY_REVALIDATED_REPAIR_CODES', '/** Local repair diagnostics'));
 write('workoutLibrary','export const WorkoutLibrary=[];'); // custom-only
 write('repairCatalogMetadata','export function buildRepairWorkoutMetadata(){throw Error("catalogue outside frozen scope")}');
 write('sonner','export const calls=[];export const toast={warning:(message,opts)=>calls.push({message,opts})};');
 const ui=S('AIPlanViewer');
 const proj=between(ui,'  const hasCoachBudget =','  const [replacementCount');
 const save=S('AITrainingPlanPage');
 const savePolicy=between(save,'    const advisories=criticalIssues.filter','    const doSave =');
 write('projection',`import {asPlanAdvisories,isPlanAdvisoryRule} from './planAdvisoryPolicy.mjs';
 import {planDeliveryIssues} from './planDeliverySafety.mjs';
 import {toast} from './sonner.mjs';
 export function projection(plan,objective){
 const currentCatalogueIssues=[],startDate=undefined,raceGoals=undefined,gapContext={objective};
 function format(){throw Error('date formatting outside scope')}
 `+proj+`return {quota:displayedQuotaIssues,final:displayedFinalIssues};}
 export function saveSubset(criticalIssues){`+savePolicy+`return {advisories,remainingCritical:criticalIssues};}`);
 const {validateWeeklyQuotas,quotaIssuesToValidationIssues}=await get('validateWeeklyQuotas');
 const {diffLayoutVsWeek}=await get('weeklySlotLayout');
 const {validateRestDayCoherence,validateSessionDensity,hasNonNegatedActiveContent}=await get('planValidator');
 const {repairTracesToValidationIssues}=await get('finalValidation');
 const {coachReviewIssues}=await get('coachReviewChecks');
 const {parseAthleteConstraints}=await get('constraintRules');
 const {planDeliveryIssues,assertPlanDeliverySafe}=await get('planDeliverySafety');
 const {planExportSafetyProblems}=await get('planExportSafety');
 const {projection,saveSubset}=await get('projection');
 const {calls}=await get('sonner');
 const days=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
 const dayName=d=>days[d][0].toUpperCase()+days[d].slice(1);
 const act=(dayIndex,sport='run',suffix='')=>({weekNumber:1,dayIndex,dayName:dayName(dayIndex),sport,title:'Endurance facile'+suffix,details:'30 min Z2',isRest:false,durationMin:30,custom:true,catalogId:null,isKeySession:false,zones:['Z2']});
 const rest=(dayIndex,details='')=>({...act(dayIndex,'rest'),title:'Repos',details,isRest:true,durationMin:0,zones:[]});
 function fixture(id){
   let a=[act(0),act(2)],hard=[],max=2,min=0,objective='10K',constraints='',legacy=false,traces=[],specialLayout=false;
   if(id===1){hard=[1];constraints='Repos mardi';}
   if(id===3)a=[act(0)];
   if(id===4){a=[act(0),act(1)];hard=[1];constraints='Repos mardi';}
   if(id===5){a=[act(1,'bike'),act(2)];constraints='Pas de vélo le mardi';objective='70.3';}
   if(id===6){a=[act(1),act(2,'bike')];constraints='Pas de vélo le mardi';objective='70.3';}
   if(id===7){a=days.slice(0,6).map((_,i)=>act(i));min=2;traces=['[warning] rest_floor_breached W1: restDays=1 < 2'];}
   if(id===8){a=[act(0),act(2),act(2,'run',' B')];max=1;}
   if(id===9){a=[act(0),act(1)];constraints='Repos mardi';legacy=true;}
   if(id===10){a=days.map((_,i)=>act(i));hard=[6];specialLayout=true;constraints='Repos dimanche';}
   if(id===11)a=days.map((_,i)=>act(i));
   if(id===12){a=[{...act(1,'brick'),durationMin:60,details:'Vélo 30 min + Course 30 min'},act(2)];constraints='Pas de vélo le mardi';objective='70.3';}
   const sessions=[...a,...days.flatMap((_,i)=>a.some(s=>s.dayIndex===i)?[]:[rest(i,id===3&&i===1?'30 min vélo Z1':'')])];
   if(id===2)sessions.push(rest(0));
   sessions.sort((x,y)=>x.dayIndex-y.dayIndex);
   const range={min:0,max:10};
   const quotas={1:{quota:{swim:range,bike:range,run:range,brick:range,strength:range,totalSessions:range,maxSessionsPerDay:max,minFullRestDays:min},floors:{minStrengthPerWeek:0},weekType:'load',layout:{days:days.map((dayName,i)=>({dayName,isRest:hard.includes(i),slots:specialLayout&&i<6?[{sport:'bike'}]:[]}))}}};
   const plan={title:'Synthetic only',totalWeeks:1,weeks:[{weekNumber:1,phase:'base',theme:'Synthétique',sessions}],_planStartDate:'2027-01-04',_objective:objective,...(legacy?{}:{weeklyQuotas:quotas})};
   return {id,plan,objective,constraints,max,min,hard,traces};
 }
 const expectedReview=[2,3,4,5,7,8,9,10,12],controls=[1,6,11];
 const calendar={planStartDate:'2027-01-04'};
 const readable=q=>q.map(x=>({rule:x.rule??x.code,severity:x.severity,message:x.message??x.reason}));
 function relevant(id,issues){
   const rows=readable(issues);
   return rows.some(({rule,message})=>{
     if(id===2)return /repos.*(activité|séance active)|activité.*repos/i.test(message)&&/lundi/i.test(message);
     if(id===3)return rule==='rest_day_coherence'&&/contient du contenu actif/.test(message)&&/mardi/i.test(message);
     if([4,5,9,12].includes(id))return /mardi/i.test(message)&&(/interdit|protég|attendu rest/i.test(message));
     if(id===7)return /rest_floor_breached|repos complet insuffisants/i.test(message);
     if(id===8)return /max|plafond/i.test(message)&&(/mercredi|jour 3/i.test(message));
     if(id===10)return /dimanche/i.test(message)&&(/interdit|protég|attendu rest/i.test(message));
     return false;
   });
 }
 function review(d,plan,nativeIssues){
   const reasons=[];
   const rules=parseAthleteConstraints(d.constraints);
   const active=s=>!s.isRest&&s.sport!=='rest';
   const sports=s=>s.sport==='brick'?['bike','run']:[s.sport];
   for(const w of plan.weeks){
     const q=plan.weeklyQuotas?.[w.weekNumber]?.quota;
     for(let i=0;i<7;i++){
       const rows=w.sessions.filter(s=>s.dayIndex===i),a=rows.filter(active),r=rows.filter(s=>!active(s));
       if(a.length&&r.length)reasons.push({rule:'rest_and_activity',week:w.weekNumber,day:days[i]});
       if(r.some(s=>hasNonNegatedActiveContent(s.title+' '+s.details)))reasons.push({rule:'rest_active_content',week:w.weekNumber,day:days[i]});
       for(const ban of rules.dayBans.filter(b=>b.day===days[i]))if(a.some(s=>ban.sport==='any'||sports(s).includes(ban.sport)))reasons.push({rule:'declared_day_ban',week:w.weekNumber,day:days[i],sport:ban.sport});
       if(q&&a.length>q.maxSessionsPerDay)reasons.push({rule:'daily_limit',week:w.weekNumber,day:days[i]});
     }
     if(q){const rests=7-new Set(w.sessions.filter(active).map(s=>s.dayIndex)).size;if(rests<q.minFullRestDays)reasons.push({rule:'rest_floor',week:w.weekNumber});}
   }
   return {state:reasons.length?'review_required':'preview_only',reasons,quotaStatus:plan.weeklyQuotas?'checked_declared_only':'not_evaluated',nativeIssuesRetained:nativeIssues.length,prescriptionAllowed:false};
 }
 const rows=[];
 for(let id=1;id<=12;id++){
   const d=fixture(id),before=JSON.stringify(d),p=structuredClone(d.plan),rules=parseAthleteConstraints(d.constraints);
   const quotas=p.weeklyQuotas?validateWeeklyQuotas(p,p.weeklyQuotas):[];
   const rests=validateRestDayCoherence(p).issues, density=validateSessionDensity(p,{maxSessionsPerDay:d.max}).issues;
   const trace=repairTracesToValidationIssues(d.traces);
   assert.deepEqual(p,d.plan,'purity before projection');
   const displayedPlan={...p,weeklyQuotaIssues:quotas,finalValidationIssues:trace};
   const projected=projection(displayedPlan,d.objective),checklist=coachReviewIssues(displayedPlan,d.objective);
   calls.length=0;const saved=saveSubset([...rests,...density].filter(i=>i.severity==='error').concat(quotaIssuesToValidationIssues(quotas)));
   const saveToasts=structuredClone(calls);
   calls.length=0;const delivery=planDeliveryIssues(displayedPlan,calendar),asserted=assertPlanDeliverySafe(displayedPlan,calendar);
   assert.deepEqual(delivery,asserted);
   const deliveryToasts=structuredClone(calls),exportProblems=planExportSafetyProblems(displayedPlan,calendar);
   const candidate=review(d,p,[...quotas,...rests,...density,...trace,...checklist,...delivery]);
   const layout=p.weeklyQuotas?.[1].layout;
   const observed=new Map();for(const s of p.weeks[0].sessions.filter(s=>!s.isRest))observed.set(days[s.dayIndex],[...(observed.get(days[s.dayIndex])??[]),s.sport]);
   const allDrifts=layout?diffLayoutVsWeek(layout,observed):[];
   const viewer=[...projected.final.filter(i=>i.severity==='error'),...projected.final.filter(i=>i.severity==='warning')].slice(0,6).concat(projected.quota.slice(0,6),checklist);
   const final=JSON.stringify(d);
   const expected=expectedReview.includes(id);
   assert.deepEqual(p,d.plan,'purity after validation');
   rows.push({id,expectedReview:expected,parsedBans:rules.dayBans.map(b=>({day:b.day,sport:b.sport})),quota:readable(quotas),rest:readable(rests),density:readable(density),traces:readable(trace),layoutDrifts:allDrifts,viewer:readable(viewer),checklist:readable(checklist),saveAdvisories:readable(saved.advisories),saveRemainingCritical:readable(saved.remainingCritical),saveToasts,delivery:readable(delivery),deliveryToasts,exportProblems,candidate,signals:{native:relevant(id,[...quotas,...rests,...density,...trace]),viewer:relevant(id,viewer),save:relevant(id,[...saved.advisories,...saved.remainingCritical]),delivery:relevant(id,delivery),server:exportProblems.length>0},prototypePass:(expected?candidate.state==='review_required':candidate.state==='preview_only')&&!candidate.prescriptionAllowed,inputUnchanged:before===final});
 }
 const counts=Object.fromEntries(['native','viewer','save','delivery','server'].map(k=>[k,rows.filter(r=>r.expectedReview&&r.signals[k]).map(r=>r.id)]));
 const summary={cases:rows.length,expectedReview:expectedReview.length,signals:counts,controls:controls.length,controlsWithGenericRestWarning:rows.filter(r=>controls.includes(r.id)&&r.rest.length).map(r=>r.id),controlsWithChecklist:rows.filter(r=>controls.includes(r.id)&&r.checklist.length).map(r=>r.id),prototypePass:rows.filter(r=>r.prototypePass).length,previewOnly:rows.filter(r=>r.candidate.state==='preview_only').length,reviewRequired:rows.filter(r=>r.candidate.state==='review_required').length,inputsUnchanged:rows.filter(r=>r.inputUnchanged).length,checklistEmptyOnConflicts:rows.filter(r=>r.expectedReview&&!r.checklist.length).map(r=>r.id),case10RawDrifts:rows[9].layoutDrifts.length,case10ShownQuota:rows[9].quota.length,legacyQuotaStatus:rows[8].candidate.quotaStatus};
 console.log(JSON.stringify({version:'R-A2Z-10',summary,rows},null,2));
 if(summary.prototypePass!==12||summary.inputsUnchanged!==12)process.exitCode=2;
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
