/** R27: exact source boundary audit; no network, UI or plan delivery. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "src/engines/plan/planWindowRegen.ts": "8b795caee76302f1a04766aa10c9fe94b5dd4401",
  "src/lib/plan/completePlanValidation.ts": "a7605c29a052e407fedefb53ad4093e3cd0caf96",
  "src/lib/plan/coachVolumeValidation.ts": "d9cc4677b8aa52333c127922d163454d62c884fd",
  "src/lib/plan/planAdvisoryPolicy.ts": "b1a0c45dc4cd0aa851785e19db6b6645a2dfe17f",
  "src/lib/plan/raceCalendarValidation.ts": "8c06e74f4025a4f5dc2cbfde6a31e6991c06d7cb",
  "supabase/functions/_shared/raceCalendarProtection.ts": "a494254e7f6f5ea9fcaf59de7589f15c1bdae943",
  "supabase/functions/_shared/raceDayIdentity.ts": "31c90d003b852033038fcdd6b025eb6e8085e2d2",
  "supabase/functions/_shared/nolioPrescription.ts": "17e8e865daf16b1d7bf66bb45f025e066f97f941",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "src/lib/plan/planDeliverySafety.ts": "82d15d90c1f602f620db410c0f9d127607503121",
  "src/engines/plan/planValidator.ts": "bc5f31f6c43b9654536bd812ef14f32c823e9e53",
  "src/lib/plan/nolioSessionStructure.ts": "79af0c4991d87bdf24a54726a1833f7844cd2e9d",
  "src/lib/plan/planText.ts": "4fe711ee014deba5176c971d90e394f541f8a6ac",
  "src/lib/plan/specificPaceQuotas.ts": "e422ac3c3b2f09b73995777c073616d657883a51",
  "src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "src/lib/plan/resolveDurationRanges.ts": "f4f9514495cd4a7983e8e5093b9aed81559b97fb",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce"
};
const root=path.resolve(process.argv[2]??'.'), src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=n=>src[Object.keys(src).find(p=>path.basename(p).replace(/\.tsx?$/,'')===n)];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z27-'));
function between(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
const full=['raceDayIdentity','repairSportingEquivalence','raceCalendarProtection','specificPaceQuotas','planAdvisoryPolicy','coachVolumeValidation','raceCalendarValidation','planDeliverySafety','resolveDurationRanges','nolioSessionStructure','planText','nolioPrescription','completePlanValidation'];
const modules=[...full,'planValidator','workoutLibrary','repairCatalogMetadata','sonner','mergeWindow'];
function write(n,ts){let js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/(\b(?:from|import)\s+)(['"])([^'"]+)\2/g,(m,p,q,k)=>{const b=path.basename(k).replace(/\.(ts|mjs)$/,'');assert(modules.includes(b),'unmapped import '+k);return p+'"./'+b+'.mjs"'});fs.writeFileSync(path.join(tmp,n+'.mjs'),js);}
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
try{
 for(const n of full)write(n,S(n));
 write('planValidator',between(S('planValidator'),'export function parseSessionDurationMin(', '\n/**'));
 write('workoutLibrary','export const WorkoutLibrary=[];'); // custom-only, no catalogue in scope
 write('repairCatalogMetadata','export function buildRepairWorkoutMetadata(){throw Error("catalogue outside frozen scope")}');
 write('sonner','export const toast={warning(){throw Error("delivery action outside scope")}};');
 const m=S('planWindowRegen'), start=m.indexOf('export function mergeWindowIntoPlan(');assert(start>=0);write('mergeWindow',m.slice(start));
 const hook=S('useAITrainingPlan'), viewer=S('AIPlanViewer');
 const assembled=hook.slice(hook.indexOf('const generatePlanWindowed = useCallback'));
 assert(assembled.indexOf('mergeWindowIntoPlan(assembled, windowPlan, from, to)')>=0);
 assert(assembled.indexOf('repairCoachLoadCeilings(assembled, assembled.weeklyQuotas ?? {})')>assembled.indexOf('mergeWindowIntoPlan(assembled, windowPlan, from, to)'));
 assert(assembled.indexOf('computeFinalValidationIssues(assembled, [],')>assembled.indexOf('repairCoachLoadCeilings(assembled, assembled.weeklyQuotas ?? {})'));
 assert(assembled.indexOf('completePlanCoverageIssues(assembled,totalWeeks)')>assembled.indexOf('repairCoachLoadCeilings(assembled, assembled.weeklyQuotas ?? {})'));
 assert(!assembled.slice(assembled.indexOf('repairCoachLoadCeilings(assembled, assembled.weeklyQuotas ?? {})'),assembled.indexOf('setParsedPlan(assembled)')).includes('repairCatalogueContractPlan('));
 assert.match(viewer,/structure: nolioStructureForSession\(\{ details: resolveRacePacesForExport\(s.details/);
 const {mergeWindowIntoPlan}=await get('mergeWindow');
 const {repairCoachLoadCeilings,validateCoachLoadIssues}=await get('coachVolumeValidation');
 const {completePlanCoverageIssues}=await get('completePlanValidation');
 const {planDeliveryIssues}=await get('planDeliverySafety');
 const {nolioStructureForSession}=await get('nolioSessionStructure');
 const {parsePrescription,prescriptionSeconds}=await get('nolioPrescription');
 const cases=[
 ['A','run',180,[100,70,50],'load'],['B','bike',180,[90,70,60],'load'],['C','swim',160,[90,60,50],'load'],
 ['D','run',200,[70,50,40],'recovery'],['E','bike',200,[80,50,50],'recovery'],['F','run',160,[90,60,50],'load'],
 ['G','bike',180,[90,60,45],'load'],['H','run',180,[100,60,50],'load'],['I','run',180,[100,70,50],'load'],
 ['J','bike',180,[100,70,50],'load'],['K','swim',180,[100,70,50],'load'],['L','run',180,[100,70,50],'load']];
 const ids=['Monday','Wednesday','Saturday'];
 const mkSession=(sport,n,i,details,key=false)=>({weekNumber:1,dayName:ids[i],sport,title:'Endurance '+(i+1),details,durationMin:n,isRest:false,isKeySession:key,custom:true,zones:['Z2']});
 const quota=(globalWeek,weekType)=>({weekType,volumeBudget:{globalWeek,maxMinutes:300,weeklyIncreasePctMax:.1,referenceSource:'coach'}});
 const pack=(sessions,q,totalWeeks)=>({title:'Synthetic only',totalWeeks,weeks:[{weekNumber:1,sessions}],weeklyQuotas:q});
 const compile=s=>{
  try{const parts=nolioStructureForSession(s,null);
   if(!parts)return {seconds:null,reason:'no structure'};
   const seconds=prescriptionSeconds(parts.flatMap(p=>parsePrescription(p.text)));
   return {seconds,reason:seconds===null?'distance/open duration':null};
  }catch(e){return {seconds:null,reason:String(e.message)}}
 };
 const load=(plan)=>validateCoachLoadIssues(plan,plan.weeklyQuotas);
 const project=(plan,compiled,alerts)=>({
  reviewRequired:compiled.some(row=>row.status!=='matched')||!plan.weeklyQuotas?.[2],
  findings:compiled.filter(row=>row.status!=='matched').map(row=>({week:2,day:row.day,status:row.status,durationMin:row.durationMin,seconds:row.seconds})),
  missingBudget:!plan.weeklyQuotas?.[2],nativeAlerts:structuredClone(alerts),prescriptionAllowed:false,archive:structuredClone(plan)
 });
 const numberSum=ss=>ss.reduce((a,s)=>a+s.durationMin,0);
 const results=[];
 for(const [id,sport,p,nums,type] of cases){
  const first=pack([mkSession(sport,p,2,p+' min Z2',true)],{1:quota(1,'load')},2);
  const local=pack(nums.map((n,i)=>mkSession(sport,n,i,id==='J'?'10 min Z1 + '+(n-20)+' min Z2 + 10 min Z1':id==='K'&&i===1?'1500 m Z2':id==='L'&&i===1?'':n+' min Z2',id==='F')),id==='I'?{}:{1:quota(2,type)},1);
  const original=JSON.stringify([first,local]);
  const localIssues=load(local);
  const plan=mergeWindowIntoPlan(first,local,2,2);
  const before=structuredClone(plan), preIssues=load(plan), coverage=completePlanCoverageIssues(plan,2);
  assert.equal(coverage.length,0);
  const notes=repairCoachLoadCeilings(plan,plan.weeklyQuotas);
  const finalIssues=load(plan);
  const finalDelivery=planDeliveryIssues(plan,{});
  const sessions=plan.weeks[1].sessions;
  const compiled=sessions.map(s=>{const c=compile(s);return {...c,day:s.dayName,durationMin:s.durationMin,status:c.seconds===null?'indeterminate':Math.abs(c.seconds-s.durationMin*60)>1?'mismatch':'matched'}});
  // Independent expected dose from synthetic literal text, never from amended scalar.
  const oracle=nums.map((n,i)=>['K','L'].includes(id)&&i===1?null:n*60);
  // Parser success is reported separately from the review classification.
  const expectedStatuses=oracle.map((sec,i)=>sec===null?'indeterminate':Math.abs(sec-sessions[i].durationMin*60)>1?'mismatch':'matched');
  const parserOracle=compiled.every((r,i)=>r.seconds===oracle[i]);
  let textIssues=null,textVolume=null;
  if(compiled.every(r=>r.seconds!==null)){
   const cf=structuredClone(plan);
   cf.weeks[1].sessions.forEach((s,i)=>s.durationMin=compiled[i].seconds/60);
   textVolume=numberSum(cf.weeks[1].sessions);textIssues=load(cf);
  }
  const planState=JSON.stringify(plan);const candidate=project(plan,compiled,finalDelivery);
  const candidateUnchanged=JSON.stringify(candidate.archive)===planState&&JSON.stringify(plan)===planState&&JSON.stringify(candidate.nativeAlerts)===JSON.stringify(finalDelivery);
  const invariants=JSON.stringify([first,local])===original&&JSON.stringify(plan.weeklyQuotas)===JSON.stringify(before.weeklyQuotas)&&JSON.stringify(plan.weeks[0])===JSON.stringify(before.weeks[0])&&sessions.every((s,i)=>{const {durationMin,...rest}=s;const {durationMin:old,...prior}=before.weeks[1].sessions[i];return JSON.stringify(rest)===JSON.stringify(prior)&&durationMin<=old&&(s.isKeySession||old===Math.max(...nums)?durationMin===old:true);});
  assert(invariants,id);assert(candidateUnchanged,id);
  const hasLoad=issues=>issues?.some(i=>i.rule==='coach_load_violation')??null;
  results.push({id,sport,weekType:type,localIssues,preIssues,notes,scalarBefore:numberSum(before.weeks[1].sessions),scalarAfter:numberSum(sessions),textVolume,compiled,expectedStatuses,parserOracle,finalIssues,actualLoadIssue:hasLoad(finalIssues),textIssues,textLoadIssue:hasLoad(textIssues),finalDelivery,coverage,review:candidate.reviewRequired,findings:candidate.findings,missingBudget:candidate.missingBudget,reviewMatches:candidate.reviewRequired===(expectedStatuses.some(s=>s!=='matched')||id==='I'),statusesMatch:JSON.stringify(compiled.map(r=>r.status))===JSON.stringify(expectedStatuses),candidateUnchanged,invariants});
 }
 console.log(JSON.stringify({version:'R27',sourceBlobs:Object.keys(manifest).length,trace:{assemblyMergeThenLoadRepair:true,catalogueRerunAfterAssemblyRepair:false,finalValidationCallTracedNotExecuted:true,deliveryBoundaryRun:true,localCompileOnly:true},results},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
