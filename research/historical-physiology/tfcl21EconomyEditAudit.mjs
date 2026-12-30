/** R32: exact native score persistence and re-enrichment path. Synthetic QA. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "stable/src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "stable/src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "stable/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "stable/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "stable/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "stable/src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "stable/src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "stable/src/lib/runningEconomySnapshot.ts": "0c1fff4102f857115378012849ab1761b77170d6",
  "stable/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "branch/src/components/SnapshotManager.tsx": "892cecd8c487cd93f46dc9d16578a1c237b08a8b",
  "branch/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "stable/src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "stable/src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "stable/supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "stable/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "stable/src/lib/v2/potentielTypes.ts": "d165176f81b0aafa4d2ddd94d091ae8b1085a449",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "branch/src/lib/v2/potentielTypes.ts": "d165176f81b0aafa4d2ddd94d091ae8b1085a449",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "stable/src/hooks/useCloudData.ts": "45e8a424aafdd05e8fa7e2670bd4dac8d1192574",
  "stable/src/contexts/CloudDataContext.tsx": "164f1f3250959779dfc1410ed77170839dee17e4",
  "stable/src/lib/runningEconomySimple.ts": "200b71787721bb721f917cdbedaf1e8a5fcd0c89",
  "branch/src/contexts/CloudDataContext.tsx": "0ca842e1b559188eebef8d8c365894cd2dde54c7",
  "branch/src/hooks/useCloudData.ts": "9108f2b03b26e8bd34b59694b7e1734f47af32ae",
  "branch/src/lib/runningEconomySimple.ts": "200b71787721bb721f917cdbedaf1e8a5fcd0c89",
  "stable/src/lib/fieldDayObservations.ts": "cfd72d7158c17ffb76226f03952fe45e775ee668",
  "stable/src/lib/snapshotTestDays.ts": "a4ef84efcb86c43534e12c63ecec5e8e8d96e386",
  "stable/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/lib/fieldDayObservations.ts": "cfd72d7158c17ffb76226f03952fe45e775ee668",
  "branch/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/lib/snapshotTestDays.ts": "573c6cd7cd9ca965d55cf2f0f2ef45e4e12a1188"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=n=>src[Object.keys(src).find(p=>p.startsWith('stable/')&&path.basename(p).replace(/\.tsx?$/,'')===n)];
const B=n=>src[Object.keys(src).find(p=>p.startsWith('branch/')&&path.basename(p).replace(/\.tsx?$/,'')===n)];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z32-'));
const write=(n,ts)=>fs.writeFileSync(path.join(tmp,n+'.mjs'),stripTypeScriptTypes(ts.replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }'),{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+path.basename(p).replace(/\.(mjs|ts)$/,'')+'.mjs"'));
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const pick=(s,re)=>{const m=s.match(re);assert.ok(m,re.source);return m[0]};
try{
 for(const n of ['referenceSnapshot','criticalEfforts','criticalMetrics','nolioV2Records','daySnapshot','thresholdOrigin','vlamaxTargets','ambitionLevel','normalizeObjectiveKey','prescriptionDiscipline','repairSportingEquivalence','limiterPrescription','targetCalibration','criticalSpeedVma','criticalSpeedVmaReference','fieldHold','testMeasurementReview','durabilityDecoupling','physiologicalTargets','unifiedLimiterDetection','runningEconomySnapshot','runningEconomySimple','fieldDayObservations','potentielTypes'])write(n,S(n));
 for(const n of ['runningEconomySimple','fieldDayObservations','potentielTypes','planConfigBuilder','computeDiagnostic','validationSchemas'])assert.equal(S(n),B(n));
 for(const [field,range] of [['run_pace_ref_sec_per_km','120, 900'],['run_hr_ref_bpm','80, 220'],['run_duration_min','10, 300'],['run_hr_drift_pct','0, 30'],['run_economy_score','0, 100']])assert.ok(S('validationSchemas').includes(field+': '+(field==='run_hr_drift_pct'?'numericOptional':'intOptional')+'('+range+')'),field);
 const form=s=>slice(s,'export type TestDayFieldKey','/** Provenance de la VO₂max')+slice(s,'type Form =','export interface ProfileReadiness')+slice(s,'export const TTE_THRESHOLD_TOLERANCE','const TTE_KEYS');
 assert.equal(form(S('snapshotTestDays')),form(B('snapshotTestDays')));
 write('form',form(S('snapshotTestDays')));
 const parse=s=>slice(s,'  const parseNum =','  const blockIfInvalid');
 const proj=s=>slice(s,'      // ÉCONOMIE CAP','      // VLamax CAP');
 const update=s=>slice(s,'  const handleUpdate =','  const handleDelete');
 const econ=s=>slice(update(s),'    // Calculer l\'économie CAP','    // Parse VLamax CAP fields');
 const patch=s=>slice(update(s),'      // 🏃 ÉCONOMIE CAP','      // 🏃 VLamax CAP');
 for(const f of [parse,proj,econ,patch])assert.equal(f(S('SnapshotManager')),f(B('SnapshotManager')));
 for(const s of [S('useCloudData'),B('useCloudData')]){
  assert.match(s,/enrichSnapshotWithRunEconomy\(fieldDayObservations\(s\)\)/);
  assert.match(s,/enrichSnapshotWithRunEconomy\(fieldDayObservations\(saved\)\)/);
  assert.match(s,/snapshotSchema\.partial\(\)\.safeParse\(cleanUpdates\)/);
  assert.match(s,/\.update\(cleanUpdates\)/);
 }
 for(const s of [S('CloudDataContext'),B('CloudDataContext')])assert.match(s,/useCloudDataInternal\(\)/);
 for(const s of [S('athleteDiagnosticInput'),B('athleteDiagnosticInput')])assert.match(s,/runEconomyScore: activeSnap\.run_economy_score,/);
 for(const s of [S('dashboardAnalysis'),B('dashboardAnalysis')])assert.match(s,/runEconomyScore: snapshot\.run_economy_score \?\? null,/);
 assert.match(S('computeDiagnostic'),/economyScore: input\.runEconomyScore,/);
 const formFields=proj(S('SnapshotManager'));
 write('edit',`import {parsePaceToSec,formatSecToPace,computeRunEconomyScore} from "./runningEconomySnapshot.mjs";
 ${parse(S('SnapshotManager'))}
 export function loadEconomyFields(s){return { ${formFields} };}
 export function edit(formData,editingSnapshot){
 ${econ(S('SnapshotManager'))}
 return {scoreResult:economyResult,patch:{ ${patch(S('SnapshotManager'))} }};
 }`);
 const d=S('computeDiagnostic');
 write('readiness',`import {canGuidePrescription} from "./limiterPrescription.mjs";
 import {computeDecisionTFCL} from "./potentielTypes.mjs";
 ${slice(d,'function buildAxisScore','\n\n// ═══════════════════════════════════════════════════════════════════════════════',)}
 ${d.slice(d.indexOf('function computeDataCompleteness'),d.indexOf('function computeDataCompleteness')+d.slice(d.indexOf('function computeDataCompleteness')).indexOf('\n}')+2)}
 export {computeReadinessFromInput,computeDataCompleteness};`);
 write('transport',slice(S('planConfigBuilder'),'export function buildPlanAthleteDataFromDiagnostic','// ═════════'));
 const {loadEconomyFields,edit}=await get('edit'),{checkSnapshotForm}=await get('form');
 const {enrichSnapshotWithRunEconomy,resolveRunningEconomyFromSnapshot}=await get('runningEconomySimple');
 const {fieldDayObservations}=await get('fieldDayObservations');
 const {computeRunEconomyScore,formatSecToPace,parsePaceToSec}=await get('runningEconomySnapshot');
 const {detectUnifiedLimiter}=await get('unifiedLimiterDetection');
 const {computeReadinessFromInput,computeDataCompleteness}=await get('readiness');
 const {buildPlanAthleteDataFromDiagnostic}=await get('transport');
 const rehydrate=s=>enrichSnapshotWithRunEconomy(fieldDayObservations(s));
 const base={date:'2026-12-29',source:'manual',fc_max:180,run_pace_ref_sec_per_km:null,run_hr_ref_bpm:null,run_duration_min:null,run_hr_drift_pct:null,run_economy_score:null,run_economy_label:'unknown',vma:null,pace_threshold_sec_per_km:null,weight_kg:70};
 const obs={...base,vma:15,pace_threshold_sec_per_km:270,run_pace_ref_sec_per_km:270,run_hr_ref_bpm:126,run_duration_min:60,run_hr_drift_pct:3};
 const old=computeRunEconomyScore({paceSec:270,hr:126,durationMin:60,driftPct:3,fcMax:180});assert.equal(old.score,70);
 Object.assign(obs,{run_economy_score:old.score,run_economy_label:old.label});
 const cases=[
 ['A1',obs,{run_pace_ref:''},null],['A2',obs,{run_hr_ref:''},null],['A3',obs,{run_pace_ref:'',run_hr_ref:''},null],
 ['A4',{...obs,vma:null,pace_threshold_sec_per_km:null},{run_hr_ref:''},null],
 ['A5',obs,{coach_notes:'synthetic edit'},70],['A6',obs,{run_hr_ref:'160'},45],['A7',obs,{run_duration_min:''},65],['A8',obs,{run_hr_drift_pct:'9'},50],
 ['B1',{...base,vma:15},{coach_notes:'synthetic edit'},null],
 ['B2',{...base,pace_threshold_sec_per_km:270},{coach_notes:'synthetic edit'},null],
 ['B3',{...base,vma:15,pace_threshold_sec_per_km:270},{coach_notes:'synthetic edit'},null],
 ['B4',{...base,vma:15},{vma:'20'},null],
 ['B5',{...base,vma:15,pace_threshold_sec_per_km:270},{vma:'',pace_threshold:''},null],
 ['B6',base,{coach_notes:'synthetic edit'},null],
 ['B7',{...base,vma:15,run_economy_score:65},{coach_notes:'synthetic edit'},null],
 ['C1',obs,{run_pace_ref:'4:99'},null],
 ];
 const summarize=(score,caseId,after)=>{
  const isA=caseId.startsWith('A')&&caseId!=='A4';
  const raw={athleteName:'synthetic',age:40,sex:null,weightKg:70,sportFocus:'run',objectif:'Marathon',ambition:'competitor',vo2max:isA?52:null,vma:after.vma,vlamaxRun:null,tteObservedMinRun:isA?35:null,paceThresholdSecPerKm:after.pace_threshold_sec_per_km,runEconomyScore:score};
  const u=detectUnifiedLimiter({objectif:raw.objectif,ambition:raw.ambition,age:40,sex:null,sportFocus:'run',vma:raw.vma,vo2max:raw.vo2max,ftpKg:null,vlamax:null,wprimeKj:null,tte:raw.tteObservedMinRun,tteSource:'observed',fatmax:null,economyScore:score,availabilityScore:null,hasHealthAlerts:false});
  const ready=computeReadinessFromInput(raw,u);
  const transport=buildPlanAthleteDataFromDiagnostic({_rawInput:raw,effectifs:{vlamax:{value:null},tte:{tte_min:raw.tteObservedMinRun}}});
  return {completeness:computeDataCompleteness(raw),robustness:ready.potential.sources.robustness.value,score:ready.readiness.score,category:ready.readiness.category,confidence:ready.readiness.confidenceGlobal,confidenceLabel:ready.readiness.confidenceLabel,incomplete:ready.flags.dataIncomplete,primary:u.primaryLimiter,secondary:u.secondaryLimiter,transport:transport.runEconomyScore};
 };
 const res=[];
 for(const [id,before,changes,expected] of cases){
   const initial=JSON.stringify(before),loaded=rehydrate(before);
   const formData={date:before.date,fc_max:String(before.fc_max??''),vma:String(before.vma??''),pace_threshold:formatSecToPace(before.pace_threshold_sec_per_km),...loadEconomyFields(loaded),...changes};
   const formResult=checkSnapshotForm(formData),blocked=formResult.errors.length>0;
   assert.equal(blocked,id==='C1',id);
   if(blocked){res.push({id,blocked,errors:formResult.errors});continue;}
   const {patch,scoreResult}=edit(formData,loaded);
   assert.equal(scoreResult.score,expected,id);
   // Remaining two anchors are projected exactly as their native save fields.
   const anchors={vma:formData.vma.trim()?parseFloat(formData.vma):null,pace_threshold_sec_per_km:parsePaceToSec(formData.pace_threshold)};
   const saved={...before,...anchors,...patch};const reloaded=rehydrate(saved);
   // No raw modification: archived legacy score separate; native model separated, not a measured CE.
   const current=scoreResult.score;
   const candidate={archive:before.run_economy_score,observation:current,source:current===null?null:'terrain_score',scoreField:current,estimated:resolveRunningEconomyFromSnapshot({...saved,run_economy_score:null}),authorizesPrescription:false};
   const naiveRead=rehydrate({...saved,run_economy_score:current});
   assert.equal(candidate.scoreField,expected,id);assert.equal(candidate.archive,before.run_economy_score);assert.equal(candidate.authorizesPrescription,false);assert.equal(JSON.stringify(before),initial,id);
   assert.deepEqual(anchors,{vma:saved.vma,pace_threshold_sec_per_km:saved.pace_threshold_sec_per_km});
   const native=summarize(reloaded.run_economy_score??null,id,saved),contrast=summarize(candidate.scoreField,id,saved);
   assert.equal(contrast.transport,current,id);
   if(current!==null)assert.deepEqual(native,contrast,id);
   res.push({id,blocked,rawBefore:before.run_economy_score,loadedScore:loaded.run_economy_score,loadedSource:loaded.run_economy_score_source??null,computed:current,stored:patch.run_economy_score,storedLabel:patch.run_economy_label,reloadedScore:reloaded.run_economy_score,reloadedSource:reloaded.run_economy_score_source??null,candidateScore:current,naiveReadScore:naiveRead.run_economy_score??null,naiveReadSource:naiveRead.run_economy_score_source??null,candidateEstimate:candidate.estimated?{score:candidate.estimated.score,source:candidate.estimated.source}:null,native,contrast});
 }
 console.log(JSON.stringify({reference:'ad01e92b6ba3635c85a87af1ceb7eef97c4941e7',protocol:'6e2b00a09d1aa7dc5f1f38df1f9387959d1de8ec',n:res.length,details:res,scope:'local native function/excerpt QA; no DB, no physiological validation'},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
