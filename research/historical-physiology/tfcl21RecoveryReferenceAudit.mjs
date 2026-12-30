/** R38: check-in chronology and recovery provenance. Synthetic, isolated. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "stable/src/hooks/useCloudData.ts": "45e8a424aafdd05e8fa7e2670bd4dac8d1192574",
  "stable/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/engines/diagnostic/types.ts": "5aa9988c0bf663aea3c54ccd80cdd70f05a50fb7",
  "stable/src/lib/fatigueEffectif.ts": "2ee2d6546605ab6d7d599f6584067011bbb1f2b0",
  "stable/src/lib/fatigueStateMapping.ts": "76f23f693b77f612e66e8c7c9bbeb5b605235e50",
  "stable/src/lib/tteEffectif.ts": "ce77bf52008fe85c553378e27bc199225f961345",
  "stable/src/lib/ttePro.ts": "e221325d2c97ce2a24f01567d2c73f7c1e3b9a8a",
  "stable/src/lib/chargeRecenteReference.ts": "0bf2fb194d2dbd1ed8244e6dfd4ab76085b5ccb5",
  "stable/src/lib/runInjuryRisk.ts": "1b827c064a0d87a13daa019c426bae780bc5c568",
  "stable/src/lib/v2/injuryRiskUnified.ts": "8d7add8be8503286616f37ca3bd54054f36c3b5f",
  "stable/src/lib/planningSnapshotLoad.ts": "d55bbf5cfc8c50f776e05e1e37669eddd7759584",
  "stable/src/lib/v2/potentielTypes.ts": "d165176f81b0aafa4d2ddd94d091ae8b1085a449",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "stable/src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "stable/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "stable/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "stable/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "stable/src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "stable/src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "stable/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "stable/src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "stable/src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "stable/src/lib/coachingCompass/dashboardConsistency.ts": "1ea4a3989e2b087243eb06ad24013c64d97b8a2a",
  "stable/src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "stable/src/lib/v2/scientificGovernance.ts": "cf7bad1a12f88bb69b36d4c447b7e0f453081ff3",
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "stable/src/lib/scoreEnvelope.ts": "9b4e6b21fcfb835927f3e55be1f9059cd75a8d09",
  "stable/src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "branch/src/hooks/useCloudData.ts": "9108f2b03b26e8bd34b59694b7e1734f47af32ae",
  "branch/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "branch/src/engines/diagnostic/types.ts": "5aa9988c0bf663aea3c54ccd80cdd70f05a50fb7",
  "branch/src/lib/fatigueEffectif.ts": "2ee2d6546605ab6d7d599f6584067011bbb1f2b0",
  "branch/src/lib/fatigueStateMapping.ts": "76f23f693b77f612e66e8c7c9bbeb5b605235e50",
  "branch/src/lib/tteEffectif.ts": "ce77bf52008fe85c553378e27bc199225f961345",
  "branch/src/lib/ttePro.ts": "e221325d2c97ce2a24f01567d2c73f7c1e3b9a8a",
  "branch/src/lib/chargeRecenteReference.ts": "0bf2fb194d2dbd1ed8244e6dfd4ab76085b5ccb5",
  "branch/src/lib/runInjuryRisk.ts": "1b827c064a0d87a13daa019c426bae780bc5c568",
  "branch/src/lib/v2/injuryRiskUnified.ts": "8d7add8be8503286616f37ca3bd54054f36c3b5f",
  "branch/src/lib/planningSnapshotLoad.ts": "d55bbf5cfc8c50f776e05e1e37669eddd7759584",
  "branch/src/lib/v2/potentielTypes.ts": "d165176f81b0aafa4d2ddd94d091ae8b1085a449",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/lib/v2/unifiedLimiterDetection.ts": "39a6f1e1800481ce823e45b1d327865e250f1945",
  "branch/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "branch/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "branch/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "branch/supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "branch/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "branch/src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "branch/src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "branch/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "branch/src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "branch/src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "branch/src/lib/coachingCompass/dashboardConsistency.ts": "1ea4a3989e2b087243eb06ad24013c64d97b8a2a",
  "branch/src/lib/criticalSpeedVma.ts": "168c573db69a321a29b5ce78adbc70bced60a0de",
  "branch/src/lib/zones/thresholdOrigin.ts": "1c805f9888b0e11c3dd205c075cbd19e40c54b08",
  "branch/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "branch/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "branch/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "branch/src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "branch/src/lib/v2/scientificGovernance.ts": "cf7bad1a12f88bb69b36d4c447b7e0f453081ff3",
  "branch/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "branch/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "branch/src/lib/scoreEnvelope.ts": "9b4e6b21fcfb835927f3e55be1f9059cd75a8d09"
}
;
const root=path.resolve(process.argv[2]??'.'),side=process.argv[3]??'stable',src={};assert.ok(['stable','branch'].includes(side));
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const read=p=>{const s=src[side+'/'+p];assert.ok(s,p);return s;};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z38-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,ts)=>{const dest=path.join(tmp,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,stripTypeScriptTypes(ts.replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }'),{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
 const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
 if(!target)throw Error('Nonlocal import '+spec);
 const dest=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=path.relative(path.dirname(p),dest);
 return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 }));};
const get=p=>import(pathToFileURL(path.join(tmp,mjs(p))).href);
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const NativeDate=Date;const today='2026-12-30',now=today+'T12:00:00Z';globalThis.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[now]));}static now(){return NativeDate.parse(now);}};
try{
 const nativeModules=['src/lib/diagnostic/daySnapshot.ts','src/lib/referenceSnapshot.ts','src/lib/criticalMetrics.ts','src/lib/criticalEfforts.ts','src/lib/nolioV2Records.ts','src/lib/v2/unifiedLimiterDetection.ts','src/lib/v2/vlamaxTargets.ts','src/types/ambitionLevel.ts','src/lib/normalizeObjectiveKey.ts','supabase/functions/_shared/prescriptionDiscipline.ts','supabase/functions/_shared/repairSportingEquivalence.ts','src/lib/limiterPrescription.ts','src/lib/targetCalibration.ts','src/lib/physiologicalTargets.ts','src/lib/v2/potentielTypes.ts','src/lib/diagnostic/fieldHold.ts','src/lib/testMeasurementReview.ts','src/lib/durabilityDecoupling.ts','src/lib/coachingCompass/dashboardConsistency.ts','src/lib/criticalSpeedVma.ts','src/lib/zones/thresholdOrigin.ts','src/lib/fatigueStateMapping.ts','src/lib/planningSnapshotLoad.ts','src/lib/chargeRecenteReference.ts','src/lib/ttePro.ts','src/lib/v2/scientificGovernance.ts',...(side==='stable'?['src/lib/criticalSpeedVmaReference.ts']:[])];
 for(const p of nativeModules)write(p,read(p));
 // TTE fixture held constant, use the actual target re-export; no other TTE path invoked.
 const tteP='src/lib/tteEffectif.ts',tteCode=read(tteP);
 assert.ok(tteCode.includes('export const getTTETarget = getTTETargetFromPro;'));
 write(tteP,'import {getTTETarget as getTTETargetFromPro} from "./ttePro";\n'+tteCode.split('\n').find(l=>l.startsWith('export const getTTETarget =')));
 // Omit unused imports and erased types only; computeFatigueEffectif body is unmodified.
 const fatigueP='src/lib/fatigueEffectif.ts',fatigueCode=read(fatigueP);
 for(const n of ['computePotentielEffectif','getScoreColor','getPotentielTargets','getTargets','getWeightsBySport','generateAthleteReadiness','computePillarCalculations','computePotentielSignature'])assert.equal(fatigueCode.split(n).length,2,n);
 write(fatigueP,fatigueCode.replace(/^import \{ computePotentielEffectif[^\n]*\n/m,'').replace(/^import \{ TTEEffectif, getTTETarget \}/m,'import { getTTETarget }').replace(/^import \{ VLamaxEffectif \}[^\n]*\n/m,'').replace(/^import \{ type PotentielPhysiologiqueEffectif \}[^\n]*\n/m,''));
 const riskP='src/lib/runInjuryRisk.ts';write(riskP,read(riskP).replace(/^import \{ (FatigueEffectif|VLamaxEffectif) \}[^\n]*\n/gm,'').replace('import { TTEEffectif, getTTETarget }','import { getTTETarget }'));
 write('src/lib/v2/injuryRiskUnified.ts',read('src/lib/v2/injuryRiskUnified.ts'));
 const dash=read('src/lib/diagnostic/dashboardAnalysis.ts'),plan=read('src/lib/diagnostic/athleteDiagnosticInput.ts'),cloud=read('src/hooks/useCloudData.ts'),ai=read('src/pages/AITrainingPlanPage.tsx');
 const selectDash=slice(dash,'  const latestCheckin =','  const diagnosticInput:');
 const selectPlan=plan.match(/  const latestCheckin = [\s\S]*?\?\? null;/)[0];
 const getCheckins=slice(cloud,'  const getCheckinsForAthlete =','  const addCheckin =');
 assert.ok(ai.includes('checkins: getCheckinsForAthlete(athlete.id) ?? [],'));
 assert.ok(read('src/lib/validationSchemas.ts').includes('fatigue: intOptional(1, 10)'));
 const ck=d=>d.match(/    checkinData: latestCheckin \? \{[\s\S]*?\} : undefined,/)[0];
 const dashFields=dash.match(/    tss7d: snapshot\.tss_7d \?\? null,\s*fatigueState: snapshot\.fatigue_state \?\? null,/)[0];
 const planFields=plan.match(/    tss7d: activeSnap\.tss_7d,\s*snapshotDate: activeSnap\.date \?\? null,\s*fatigueState: activeSnap\.fatigue_state,/)[0];
 write('projections.ts',[
 'export function d(athlete,checkins,snapshot){',selectDash,'return {selected:latestCheckin?.id??null, data:{'+dashFields+ck(dash)+'}};}',
 'export function p(athlete,allCheckins,activeSnap){const checkins=filter(athlete,allCheckins);',selectPlan,'return {selected:latestCheckin?.id??null,data:{'+planFields+ck(plan)+'}};}',
 'function filter(athlete,checkins){'+getCheckins+'return getCheckinsForAthlete(athlete.id)??[];}'
 ].join('\n'));
 const comp=read('src/engines/diagnostic/computeDiagnostic.ts');
 const detCall=slice(comp,'  const limiter = detectUnifiedLimiter({','  // ── 3.');
 const compFunctions=slice(comp,'function computeFatigueFromInput(','// ─── Run MLSS');
 const synth=slice(comp,'function computeSynthesis(','// R1 :');
 const dc=comp.slice(comp.indexOf('function computeDataCompleteness'),comp.indexOf('\n}',comp.indexOf('function computeDataCompleteness'))+2);
 assert.ok(dc.startsWith('function computeDataCompleteness'));
 write('diagnostic.ts',[
 'import {computeFatigueEffectif} from "./src/lib/fatigueEffectif";',
 'import {fatigueStateToScore} from "./src/lib/fatigueStateMapping";',
 'import {detectUnifiedLimiter,LIMITER_INFO} from "./src/lib/v2/unifiedLimiterDetection";',
 'import {canGuidePrescription} from "./src/lib/limiterPrescription";',
 'import {computeDecisionTFCL} from "./src/lib/v2/potentielTypes";',
 'import {computeRunInjuryRisk} from "./src/lib/runInjuryRisk";',
 'import {computeBikeInjuryRisk} from "./src/lib/v2/injuryRiskUnified";',
 compFunctions,synth,dc,
 'export function evaluate(input,tte,vlamax){const fatigue=computeFatigueFromInput(input,tte,vlamax);'+detCall+
 'const readiness=computeReadinessFromInput(input,limiter);const run=computeRunInjuryRiskFromInput(input,fatigue,tte,vlamax),bike=computeBikeInjuryRiskFromInput(input,fatigue,tte,vlamax);const synthesis=computeSynthesis(limiter,readiness,fatigue,run,input,null);return {_rawInput:input,effectifs:{fatigue,tte,vlamax},limiter,readiness,injuryRisk:{run,bike},synthesis};}'
 ].join('\n'));
 const builder=read('src/engines/plan/planConfigBuilder.ts');
 const riskProjection=slice(builder,'  const injuryRisk: PlanConfig["injuryRisk"] = {','  // ── Leviers');
 const riskOut=builder.split('\n').find(l=>l.includes('injuryRisk: (injuryRisk.run || injuryRisk.bike)'));
 const loadLine=builder.split('\n').find(l=>l.includes('const planningLoad = resolvePlanningSnapshotLoad('));
 assert.ok(riskOut&&loadLine);
 write('transport.ts','import {resolvePlanningSnapshotLoad} from "./src/lib/planningSnapshotLoad";\n'+
 slice(builder,'export function buildPlanAthleteDataFromDiagnostic','// ═════════')+
 'export function project(diagnostic){'+riskProjection+loadLine+'return {'+riskOut+'planningLoad};}');
 const {d,p}=await get('projections.ts'),{evaluate}=await get('diagnostic.ts'),{project,buildPlanAthleteDataFromDiagnostic}=await get('transport.ts');
 const {fatigueStateToAvailability,fatigueStateToScore,FATIGUE_STATE_TO_SCORE}=await get('src/lib/fatigueStateMapping.ts');
 const {resolvePlanningSnapshotLoad}=await get('src/lib/planningSnapshotLoad.ts');
 const {getFatigueLevel}=await get(fatigueP);
 const athlete={id:'synthetic-A'},future='2027-01-01',yesterday='2026-12-29',old='2026-10-01';
 const ci=(id,date_iso,fatigue,pain_flag,athlete_id=athlete.id)=>({id,date_iso,fatigue,pain_flag,athlete_id,sleep:7,soreness:2,stress:3,motivation:7});
 const cases=[
 [1,'fresh',[],'review'],
 [2,'fresh',[ci('C2',today,1,false)],'current_report'],
 [3,'fresh',[ci('C3',today,10,false)],'current_report'],
 [4,'fresh',[ci('C4',today,10,true)],'current_report'],
 [5,'fresh',[ci('C5',yesterday,5,false)],'review'],
 [6,'fresh',[ci('C6',old,9,true)],'review'],
 [7,'fresh',[ci('C7',future,9,true)],'review'],
 [8,'fresh',[ci('C8a',future,1,false),ci('C8b',today,10,true)],'review'],
 [9,'fresh',[ci('C9a',today,10,true),ci('C9b',today,1,false)],'review'],
 [10,'fresh',[ci('C9b',today,1,false),ci('C9a',today,10,true)],'review'],
 [11,'fresh',[ci('C11',today,5,null)],'review'],
 [12,'fresh',[ci('C12a','unknown',5,true),ci('C12b',today,5,false)],'review'],
 [13,'fresh',[ci('C13a',today,9,true,'synthetic-F'),ci('C13b',yesterday,2,false)],'review'],
 [14,'injured',[ci('C14',today,1,false)],'review'],
 [15,'unrecognized',[ci('C15',today,5,false)],'review'],
 [16,null,[ci('C16',today,10,false)],'review']];
 const tte={tte_min:45,source:'observed',confidence:.95,label:'synthetic fixed TTE'},vlamax={value:null,source:'unknown',confidence:0};
 const base={athleteId:athlete.id,athleteName:'Synthetic',age:40,sex:'M',weightKg:75,objectif:'Marathon',ambition:'competitor',sportFocus:'run',vo2max:55,vma:16,ftp:null,ftpKg:null,wprimeKj:null,cpDataQuality:null,fatmax:null,runEconomyScore:null,css:null,pmax5s:null,p30sW:null,p60sW:null,map5minW:null,vlamax:null,vlamaxRun:null,tteObservedMin:null,tteObservedMinRun:45,paceThresholdSecPerKm:null,criticalSpeedVmaPct:null,criticalSpeedStatus:null,vlamaxSource:null};
 function summarize(z){
   const f=z.effectifs.fatigue,r=z.injuryRisk.run,w=z.limiter.fatigueWarning,pr=project(z),a=buildPlanAthleteDataFromDiagnostic(z);
   return {fatigue:f.score,fatigueLevel:f.level.label,confidence:f.confidence,used:f.inputsUsed,subjective:f.contributions.fatiguePercue,charge:f.contributions.chargeRecente,missing:f.reasonsMissing,warning:w.level??null,healthAlert:z.readiness.flags.healthAlert,readyScore:z.readiness.readiness.score,readinessAvailability:z.readiness.availability.score,readyFatigueCritical:z.readiness.flags.fatigueCritical,L1:z.limiter.primaryLimiter,headline:z.synthesis.headline,synthesisAlerts:z.synthesis.alerts.map(x=>[x.source,x.severity]),risk:[r.score,r.level,r.confidence],riskInputLoad:r.inputsUsed.loadValue,planRisk:pr.injuryRisk,planningLoad:pr.planningLoad,planAthleteData:a};
 }
 const dateOk=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 // Descriptive candidate only. No invented health status or expiry or score.
 function review(rows,state){
   const c=rows.filter(x=>x.athlete_id===athlete.id).map(x=>({...x})),current=c.filter(x=>x.date_iso===today);
   const otherAnomaly=c.some(x=>!dateOk(x.date_iso)||x.date_iso>today);
   const todayReports=current.filter(x=>typeof x.pain_flag==='boolean');
   const conflict=new Set(todayReports.map(x=>x.pain_flag)).size>1||new Set(current.map(x=>x.fatigue)).size>1;
   const knownState=state!=null&&Object.hasOwn(FATIGUE_STATE_TO_SCORE,state);
   const contradictoryInjury=state==='injured'&&todayReports.some(x=>x.pain_flag===false);
   const currentReport=!!current.length&&todayReports.length===current.length&&!conflict&&!otherAnomaly&&knownState&&!contradictoryInjury;
   // An explicit injured state is not erased by a negative checkin; unrecognized/absent state needs review.
   return {disposition:currentReport?'current_report':'review',observations:c.map(x=>({date:x.date_iso,reportedPain:x.pain_flag,fatigue:x.fatigue})),positiveReports:c.filter(x=>x.pain_flag===true).map(x=>x.date_iso),conflict,otherAnomaly,snapshotState:state};
 }
 const a=[];
 for(const [n,state,rows,expected] of cases){
   const snapshot={date:today,tss_7d:800,fatigue_state:state},original=JSON.stringify({rows,snapshot});
   const dd=d(athlete,rows,snapshot),pp=p(athlete,rows,snapshot);
   assert.equal(dd.selected,pp.selected);assert.deepEqual(dd.data.checkinData,pp.data.checkinData);
   const zd=summarize(evaluate({...base,...dd.data},tte,vlamax)),zp=summarize(evaluate({...base,...pp.data},tte,vlamax));
   assert.deepEqual({...zd,planningLoad:null},{...zp,planningLoad:null});
   const candidate=review(rows,state);assert.equal(candidate.disposition,expected);assert.equal(candidate.observations.length,rows.filter(x=>x.athlete_id===athlete.id).length);
   assert.equal(JSON.stringify({rows,snapshot}),original);
   a.push({n,selected:pp.selected,checkinData:pp.data.checkinData??null,state,stateNumeric:fatigueStateToScore(state),otherMappingPain:fatigueStateToAvailability(state).pain_flag,native:zp,dashboardLoad:zd.planningLoad,candidate,nonMutation:true});
 }
 assert.equal(a[12].selected,'C13b');assert.equal(a[3].native.warning,'critical');assert.equal(a[3].native.healthAlert,true);assert.equal(a[1].native.L1,a[2].native.L1);
 const b=[]; const scenarios=[[800,today,'recent'],[800,'2026-12-16','recent'],[800,'2026-12-15','stale'],[800,old,'stale'],[800,future,'future-date'],[800,'unknown','invalid-date'],[800,null,'missing-date'],[null,today,'missing-value']];
 for(const [ix,[value,date,reason]] of scenarios.entries()){
   const snapshot={date,tss_7d:value,fatigue_state:'fresh'},original=JSON.stringify(snapshot);
   const dd=d(athlete,[],snapshot),pp=p(athlete,[],snapshot),raw={...base,...pp.data};
   const g=resolvePlanningSnapshotLoad(raw.tss7d,raw.snapshotDate);assert.equal(g.reason,reason);
   const native=summarize(evaluate(raw,tte,vlamax)),contrast=summarize(evaluate({...raw,tss7d:g.tss7d},tte,vlamax)),dashboard=summarize(evaluate({...base,...dd.data},tte,vlamax));
   assert.deepEqual(native.planningLoad,g);assert.deepEqual({...native,planningLoad:null},{...dashboard,planningLoad:null});
   if([0,1,7].includes(ix))assert.deepEqual(native,contrast);
   assert.equal(JSON.stringify(snapshot),original);
   b.push({n:ix+1,date,value,native,contrast,dashboardLoad:dashboard.planningLoad,nonMutation:true});
 }
 console.log(JSON.stringify({manifestBlobs:Object.keys(manifest).length,A:a,B:b},null,2));
}finally{globalThis.Date=NativeDate;fs.rmSync(tmp,{recursive:true,force:true});}
