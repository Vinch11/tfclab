/** R41 — isolated TTE sport/provenance audit. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
import vm from "node:vm"; import {webcrypto} from "node:crypto"; import {gunzipSync} from "node:zlib";
const manifest={
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "stable/src/lib/tteEffectif.ts": "ce77bf52008fe85c553378e27bc199225f961345",
  "stable/src/lib/ttePro.ts": "e221325d2c97ce2a24f01567d2c73f7c1e3b9a8a",
  "stable/src/lib/scoreEnvelope.ts": "9b4e6b21fcfb835927f3e55be1f9059cd75a8d09",
  "stable/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "stable/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "stable/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "stable/src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "stable/src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "stable/src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "stable/src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "stable/src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "stable/src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "stable/src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "stable/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "stable/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "stable/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "stable/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "stable/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "stable/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "stable/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "stable/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "stable/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "stable/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "stable/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "stable/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "stable/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "stable/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "stable/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "stable/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "stable/supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "stable/supabase/functions/_shared/deriveRaceTargets.ts": "75d7f51b12b8889ab8fb5ada41ccb60382b2d338",
  "stable/supabase/functions/_shared/raceAnalysis.ts": "042e37048016f40bd2aaa50014f15dd9c377eb77",
  "stable/supabase/functions/_shared/triathlonZones.ts": "51d06a1d0452f64f72880a5819681beef12d908c",
  "stable/supabase/functions/_shared/periodizationBounds.ts": "2bff861a57490dbf73b8583c322822679ee0f934",
  "stable/supabase/functions/ai-training-plan/vlamaxTargets.ts": "245a1dca9459b95de2d410dbc7dc93fcf33e1fb4",
  "stable/supabase/functions/ai-training-plan/sportRatioMatrix.ts": "de1329a09e58170adf1ed72ddf2544c71ec3c317",
  "stable/supabase/functions/ai-training-plan/nutritionAndSafetyGuardrails.ts": "027381168f3f89083fa0161e3a928e5ca446322b",
  "stable/supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "stable/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "stable/src/lib/coachingCompass/computeCoachingCompass.ts": "e51d68f2b925fdcaac1c840d874a19eaddf4da5a",
  "stable/src/lib/durability/runDurabilityFromRecords.ts": "63dc641967be0f061a098cda3f567ac57dab4cb5",
  "stable/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "stable/supabase/functions/ai-training-plan/jsonPlanHandler.ts": "56827afe2166dcb690459d645efc98780ad03dfd",
  "stable/supabase/functions/ai-training-plan/index.ts": "5b1c61326f31ab6afd079d005a747a7f74349a74",
  "stable/src/engines/plan/computePlan.ts": "b71b33f96b4c6d99ed092b0bdf9b0ca3ad291473",
  "stable/integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "stable/public/__det/v1/manifest.json": "e0a22937d55ba82d8d73aa429401fe45df0a5ddf",
  "stable/public/__det/v1/worker.js.gz": "f997ee5a99943a49612064ba860720c15b9af2e5",
  "stable/src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "branch/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "branch/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "branch/src/lib/tteEffectif.ts": "ce77bf52008fe85c553378e27bc199225f961345",
  "branch/src/lib/ttePro.ts": "e221325d2c97ce2a24f01567d2c73f7c1e3b9a8a",
  "branch/src/lib/scoreEnvelope.ts": "9b4e6b21fcfb835927f3e55be1f9059cd75a8d09",
  "branch/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "branch/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "branch/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "branch/src/lib/v2/unifiedLimiterDetection.ts": "39a6f1e1800481ce823e45b1d327865e250f1945",
  "branch/src/lib/criticalSpeedVma.ts": "168c573db69a321a29b5ce78adbc70bced60a0de",
  "branch/src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "branch/src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "branch/src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "branch/src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "branch/src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "branch/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "branch/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "branch/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "branch/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "branch/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "branch/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "branch/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "branch/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "branch/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "branch/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "branch/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "branch/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "branch/src/lib/zones/thresholdOrigin.ts": "1c805f9888b0e11c3dd205c075cbd19e40c54b08",
  "branch/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "branch/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "branch/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "branch/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "branch/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "branch/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "branch/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "branch/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "branch/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "branch/supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "branch/supabase/functions/_shared/deriveRaceTargets.ts": "75d7f51b12b8889ab8fb5ada41ccb60382b2d338",
  "branch/supabase/functions/_shared/raceAnalysis.ts": "042e37048016f40bd2aaa50014f15dd9c377eb77",
  "branch/supabase/functions/_shared/triathlonZones.ts": "51d06a1d0452f64f72880a5819681beef12d908c",
  "branch/supabase/functions/_shared/periodizationBounds.ts": "2bff861a57490dbf73b8583c322822679ee0f934",
  "branch/supabase/functions/ai-training-plan/vlamaxTargets.ts": "245a1dca9459b95de2d410dbc7dc93fcf33e1fb4",
  "branch/supabase/functions/ai-training-plan/sportRatioMatrix.ts": "de1329a09e58170adf1ed72ddf2544c71ec3c317",
  "branch/supabase/functions/ai-training-plan/nutritionAndSafetyGuardrails.ts": "027381168f3f89083fa0161e3a928e5ca446322b",
  "branch/supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "branch/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/lib/coachingCompass/computeCoachingCompass.ts": "e51d68f2b925fdcaac1c840d874a19eaddf4da5a",
  "branch/src/lib/durability/runDurabilityFromRecords.ts": "63dc641967be0f061a098cda3f567ac57dab4cb5",
  "branch/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/components/SnapshotManager.tsx": "892cecd8c487cd93f46dc9d16578a1c237b08a8b",
  "branch/supabase/functions/ai-training-plan/jsonPlanHandler.ts": "56827afe2166dcb690459d645efc98780ad03dfd",
  "branch/supabase/functions/ai-training-plan/index.ts": "5b1c61326f31ab6afd079d005a747a7f74349a74",
  "branch/src/engines/plan/computePlan.ts": "b71b33f96b4c6d99ed092b0bdf9b0ca3ad291473",
  "branch/integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "branch/public/__det/v1/manifest.json": "e0a22937d55ba82d8d73aa429401fe45df0a5ddf",
  "branch/public/__det/v1/worker.js.gz": "f997ee5a99943a49612064ba860720c15b9af2e5",
  "stable/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "branch/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49"
};
const root=path.resolve(process.argv[2]??'.'),side=process.argv[3]??'stable',src={};assert.ok(['stable','branch'].includes(side));
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const read=p=>{const s=src[side+'/'+p];assert.ok(s,p);return s;};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z41-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,ts)=>{const dest=path.join(tmp,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,stripTypeScriptTypes(ts.replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }').replace(/import \{ type RaceBikeAmbition \} from "[^"]+";/g,''),{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
 const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
 if(!target)throw Error('Nonlocal import '+spec);
 const dest=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=path.relative(path.dirname(p),dest);
 return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 }));};
const get=p=>import(pathToFileURL(path.join(tmp,mjs(p))).href);
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const NativeDate=Date;const today='2026-12-30',now=today+'T12:00:00Z';globalThis.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[now]));}static now(){return NativeDate.parse(now);}};
const nativeLog=console.log;console.log=console.info=console.debug=console.warn=(...args)=>console.error(...args);
try {
const modules=["supabase/functions/_shared/repairSportingEquivalence.ts","src/lib/diagnostic/daySnapshot.ts", "src/lib/referenceSnapshot.ts", "src/lib/tteEffectif.ts", "src/lib/ttePro.ts", "src/lib/scoreEnvelope.ts", "src/lib/physiologicalTargets.ts", "src/types/ambitionLevel.ts", "src/lib/v2/vlamaxTargets.ts", "src/lib/v2/unifiedLimiterDetection.ts", "src/lib/criticalSpeedVma.ts", "src/lib/diagnostic/fieldHold.ts", "src/lib/testMeasurementReview.ts", "src/lib/targetCalibration.ts", "src/lib/limiterPrescription.ts", "src/lib/durabilityDecoupling.ts", "src/lib/plan/targetTable.ts", "src/lib/zones/deriveTrainingZones.ts", "src/lib/zones/anchoredZoneGrid.ts", "src/lib/v2/fatmaxTFCL.ts", "src/lib/trainingZonesDefinition.ts", "src/lib/zones/zoneMapping.ts", "src/lib/raceSimulation/raceBikePower.ts", "src/lib/deriveRaceTargets.ts", "src/lib/raceAnalysis.ts", "src/lib/normalizeObjectiveKey.ts", "src/lib/criticalMetrics.ts", "src/lib/criticalEfforts.ts", "src/lib/zones/thresholdOrigin.ts", "src/lib/zones/thresholdPaceLevels.ts", "src/lib/zones/vo2maxCoherence.ts", "src/lib/zones/zoneGridConfig.ts", "src/lib/v2/maderMetabolicModel.ts", "src/lib/v2/scenarioEngine.ts", "src/lib/v2/runningEconomyModel.ts", "src/lib/nolioV2Records.ts", "supabase/functions/_shared/raceBikePower.ts", "supabase/functions/_shared/racePowerCap.ts", "supabase/functions/_shared/prescriptionDiscipline.ts", "supabase/functions/_shared/deriveRaceTargets.ts", "supabase/functions/_shared/raceAnalysis.ts", "supabase/functions/_shared/triathlonZones.ts", "supabase/functions/_shared/periodizationBounds.ts", "supabase/functions/ai-training-plan/vlamaxTargets.ts", "supabase/functions/ai-training-plan/sportRatioMatrix.ts", "supabase/functions/ai-training-plan/nutritionAndSafetyGuardrails.ts", "supabase/functions/ai-training-plan/promptHelpers.ts"];
for (const p of [...modules,...(side==='stable'?['src/lib/criticalSpeedVmaReference.ts']:[])]) {
 let s=read(p);
 if(p.endsWith('/tteEffectif.ts')) s=s.replace(', TTEMode, TTEResult }',' }').replace(/ScoreEnvelope,\s*ScoreSource,\s*buildTTEEnvelope/,'buildTTEEnvelope');
 write(p,s);
}
const plan=read('src/lib/diagnostic/athleteDiagnosticInput.ts'),dash=read('src/lib/diagnostic/dashboardAnalysis.ts'),comp=read('src/engines/diagnostic/computeDiagnostic.ts');
const prompt=read('supabase/functions/ai-training-plan/promptHelpers.ts');
const hook=read('src/hooks/useAITrainingPlan.ts'),builder=read('src/engines/plan/planConfigBuilder.ts');
const focus=slice(plan,'  const RUNNING_OBJECTIVES =','  // ✅ Alignement Dashboard');
const planTte = slice(plan,'    tteObservedMin:','    fatigueState:');
assert(!planTte.includes('tteProxy'));
const dashFields=slice(dash,'    tteObservedMin:','    fatigueState:');
const dashFocus=dash.split('\n').find(l=>l.includes('sportFocus: isRunningOnly ? "run" : "bike"'));
assert(dashFocus);
const dashTte=slice(dash,'  const tteEffectifRun = computeTTEEffectif({','  // Le dashboard complète');
const detCall=slice(comp,'  const limiter = detectUnifiedLimiter({','  // ── 3.');
const getTte=slice(comp,'function computeTTEFromInput(','function computeFatigueFromInput(');
const athleteFn=slice(builder,'export function buildPlanAthleteDataFromDiagnostic','// ═════════');
const tableCall=slice(hook,'targetTable = buildTargetTable({','        const tblBlock =');
const adapt=slice(builder,'    tte_observed_min: diagnostic.effectifs.tte.tte_min,','    run_hr_drift_pct:');
assert.ok(read('src/pages/AITrainingPlanPage.tsx').includes('const data = buildPlanAthleteDataFromDiagnostic(diagnostic);'));
write('projection.ts',[
'import { computeTTEEffectif } from "./src/lib/tteEffectif";',
'import { detectUnifiedLimiter } from "./src/lib/v2/unifiedLimiterDetection";',
'import { buildTargetTable } from "./src/lib/plan/targetTable";',
getTte,'export {computeTTEFromInput};',
'export function planInput(activeSnap,obj){',focus,'return {sportFocus,',planTte,'};}',
'export function dashboardInput(snapshot,isRunningOnly,runDurabilityProxy){return {',dashFocus,dashFields,'};}',
'export function profileTte(diagnosticInput,isRunningOnly,goal,age){const tteEffectif=computeTTEFromInput(diagnosticInput);',dashTte,'return {tteEffectif,profileTte,tteEffectifRun};}',
'export function detect(input,tte){const vlamax={value:null,source:"unknown"},fatigue={score:30};',detCall,'return limiter;}',
athleteFn,
'export function table(athleteData,planConfig){let targetTable;',tableCall,'return targetTable;}',
'export function adaptationInput(diagnostic){return {'+adapt+'};}'
].join('\n'));
const {planInput,dashboardInput,profileTte,computeTTEFromInput,detect,buildPlanAthleteDataFromDiagnostic,table,adaptationInput}=await get('projection.ts');
const {buildUserPrompt,buildCanonicalRaceCard}=await get('supabase/functions/ai-training-plan/promptHelpers.ts');
const {raceBikePower,raceBikeCap}=await get('supabase/functions/_shared/raceBikePower.ts');
assert.ok(read('supabase/functions/ai-training-plan/jsonPlanHandler.ts').includes('buildUserPrompt(athleteData, planConfig, catalogDurationStats, true)'));
assert.ok(read('supabase/functions/ai-training-plan/index.ts').includes('buildUserPrompt(athleteData, planConfig, catalogDurationStats)'));
const fixtures=[
 ['B1','703','triathlon',25,60,null,250,null],
 ['B2','703','run',25,60,null,250,null],
 ['B3','703','run',25,90,null,250,null],
 ['B4','703','run',25,null,800,250,null],
 ['B5','703','triathlon',60,60,null,250,null],
 ['B6','703','triathlon',null,60,800,250,null],
 ['B7','703','triathlon',null,60,null,250,null],
 ['B8','703','triathlon',38,60,null,250,null],
 ['B9','703','triathlon',null,null,null,null,null],
 ['B10','703','run',25,null,null,250,null],
 ['R1','10K','run',60,25,null,250,null],
 ['R2','10K','run',60,null,null,250,60],
 ['R3','10K','run',60,null,400,250,60],
];
const fixed={age:40,sex:'M',weightKg:72,vma:16,vo2max:55,paceThresholdSecPerKm:250,css:95,map5minW:330,ambition:'competitor',fatmax:null,wprimeKj:null,cpDataQuality:null,criticalSpeedVmaPct:null,criticalSpeedStatus:null,vlamax:null,vlamaxRun:null,fieldHold:null,runEconomyScore:null,athleteName:'Synthetic-R41'};
const rows=[],workerInputs={};
const hash=x=>createHash('sha256').update(x).digest('hex');
const metric=x=>({minutes:x.tte_min,source:x.source,confidence:x.confidence});
const gap=l=>{const x=l.gapAnalysis.find(g=>g.metric==='TTE');return {status:x.status,value:x.value,target:x.target,impact:x.weightedImpact,applicable:x.prescriptionApplicable??null,note:x.prescriptionNote??null,primary:l.primaryLimiter};};
for(const [id,obj,main,bike,run,tss,ftp,proxyMin] of fixtures){
 const snapshot={date:today,sport_main:main,tte_observed_min:bike,tte_observed_min_run:run,tss_7d:tss,tte_mode:bike==null?'LOAD':'OBSERVED'};
 const original=JSON.stringify(snapshot);
 const isRunningOnly=obj==='10K',proxy=proxyMin==null?null:{tteMin:proxyMin,confidence:.65,label:'synthetic output of records proxy'};
 const raw={...fixed,ftp,ftpKg:ftp==null?null:ftp/fixed.weightKg,objectif:obj,...planInput(snapshot,obj),athleteId:'synthetic-r41'};
 const di={...fixed,ftp,ftpKg:raw.ftpKg,objectif:obj,...dashboardInput(snapshot,isRunningOnly,proxy),athleteId:raw.athleteId};
 const tte=computeTTEFromInput(raw),d=profileTte(di,isRunningOnly,obj,fixed.age);
 const limiter=detect(raw,tte);
 const diagnostic={athleteId:raw.athleteId,objectif:obj,sportFocus:raw.sportFocus,_rawInput:raw,effectifs:{tte,vlamax:{value:null}},limiter};
 const data=buildPlanAthleteDataFromDiagnostic(diagnostic);
 const config={athleteId:raw.athleteId,objective:obj,raceName:'Synthetic',raceDate:'2027-03-28',raceGoals:[{objective:obj,priority:'A',raceName:'Synthetic',raceDate:'2027-03-28',raceFormat:'continuous',targetTimeMinutes:isRunningOnly?50:300}],planStartDate:'2027-01-04',weeksAvailable:12,weeklyHours:10,weeklyHoursSource:'coach',sessionsPerWeek:5,maxSessionsPerDay:1,maxDoubleDaysPerWeek:0,strengthSessionsPerWeek:0,ambition:'competitor',ambitionMeta:{saisie:'competitor',effective:'competitor',trainingLevel:'trained',trainingLevelSource:'manual'},constraints:'',identifiedLimitersRaw:[],loadHistory:{recentWeeklyHours:6,chronicWeeklyHours:6,recentWeeksCount:6},crossTrainingMaintenance:{velo:false,natation:false}};
 const card=buildCanonicalRaceCard(data,config);
 const jsonPrompt=buildUserPrompt(data,config,null,true),mdPrompt=buildUserPrompt(data,config,null,false);
 const t=table(data,config);
 const pwrParams={objective:obj,ambition:'competitor',ftpW:ftp,weightKg:fixed.weightKg,tteMin:data.tte};
 const power=raceBikePower(pwrParams),cap=raceBikeCap(pwrParams),absent=raceBikePower({...pwrParams,tteMin:null}),bikeControl=raceBikePower({...pwrParams,tteMin:bike});
 const drow={id,main,objective:obj,focus:raw.sportFocus,sourceInputs:{bike,run,tss,ftp,proxyMin},planTte:metric(tte),dashboardDiagnostic:metric(d.tteEffectif),dashboardProfile:metric(d.profileTte),dashboardRun:metric(d.tteEffectifRun),planGap:gap(limiter),dashboardGap:gap(detect(di,d.tteEffectif)),athleteTte:data.tte,athleteHash:hash(JSON.stringify(data)),athleteTteKeys:Object.keys(data).filter(x=>/tte/i.test(x)),adaptationObservedSlot:adaptationInput(diagnostic).tte_observed_min,
  targetRaceW:t.racePowerW,targetRaceRange:t.racePowerRange??null,targetBikeW:t.raceBike?.centerW??null,targetTteCap:!!(t.raceBike?.limitedBy==='tte'),
  racePowerW:power?.centerW??null,pctFTP:cap?.cappedPctFTP??null,limitedBy:power?.limitedBy??null,cfMissingW:absent?.centerW??null,cfBikeObservationW:bikeControl?.centerW??null,
  cardBike:card.split('\n').find(x=>x.includes('IF race (SEULE valeur'))??null,
  jsonRace:jsonPrompt.split('\n').find(x=>x.includes('IF SOUTENABLE en race'))??null,
  markdownRace:mdPrompt.split('\n').find(x=>x.includes('IF SOUTENABLE en race'))??null,
  jsonF24:jsonPrompt.split('\n').find(x=>x.includes('cible course − 15')||x.includes('Durabilité limite')||x.includes('Durabilité INSUFFISANTE')||x.includes('DURABILITÉ = LIMITEUR MAJEUR'))??null,
  markdownF24:mdPrompt.split('\n').find(x=>x.includes('cible course − 15')||x.includes('Durabilité limite')||x.includes('Durabilité INSUFFISANTE')||x.includes('DURABILITÉ = LIMITEUR MAJEUR'))??null,
  review:{bikeObservation:bike==null?null:{value:bike,reference:ftp,period:'stipulated for fixture',sport:'bike'},runObservation:run==null?null:{value:run,reference:fixed.paceThresholdSecPerKm,period:'stipulated for fixture',sport:'run'},effective:{...metric(tte),sport:raw.sportFocus},chronosProxy:proxyMin==null?null:proxy,reviewRequired:true,prescriptionAllowed:false},nonMutation:original===JSON.stringify(snapshot)};
 if(power) assert.equal(t.raceBike?.centerW,power.centerW,id);
 assert.equal(drow.nonMutation,true);
 if(['B1','B2','B5','B6'].includes(id)){
  const risk={level:'MODERE',score:40,why:'Synthetic risk control',guardrails:[]};
  const diagFull={...diagnostic,injuryRisk:{bike:risk,run:risk},readiness:{flags:{healthAlert:false}}};
  workerInputs[id]={athleteId:raw.athleteId,athlete:{...data,fcMax:185},config:{...config,identifiedLimitersRaw:limiter.gapAnalysis.filter(g=>g.prescriptionApplicable!==false&&g.weightedImpact>0).map(g=>g.metric),physiologicalTrace:{diagnostic:{limiters:limiter.gapAnalysis.filter(g=>g.prescriptionApplicable!==false&&g.weightedImpact>0).map((g,j)=>({...g,priority:j+1}))}},injuryRisk:{bike:risk,run:risk}},diagnostic:diagFull,pageLimiterOrder:[],coachPayload:null};
 }
 rows.push(drow);
}
// Source/target assertions evaluate representative positive paths, not compensate deficiencies.
assert.equal(rows[0].planTte.minutes,25);assert.equal(rows[0].planTte.source,'observed');
assert.equal(rows[1].planTte.minutes,60);assert.equal(rows[10].focus,'run');
const by=id=>rows.find(r=>r.id===id);
const pairs=[['B1','B2'],['B2','B3'],['B1','B10'],['B5','B6'],['B7','B8']];
const comparisons=pairs.map(([a,b])=>{const x=by(a),y=by(b);return {a,b,deltaPower:y.racePowerW-x.racePowerW,deltaPct:y.pctFTP-x.pctFTP,sameAthletePayload:x.athleteHash===y.athleteHash,sameTteSource:x.planTte.source===y.planTte.source,sameCardBike:x.cardBike===y.cardBike,sameGapApplicability:x.planGap.applicable===y.planGap.applicable};});
let det=[];
if(process.argv.includes('--det')){
 const archive=fs.readFileSync(path.join(root,side,'public/__det/v1/worker.js.gz'));
 const m=JSON.parse(read('public/__det/v1/manifest.json'));assert.equal(hash(archive),m.sha256);assert.equal(archive.length,m.bytes);
 const bytes=gunzipSync(archive);assert.equal(hash(bytes),m.workerSha256);
 let reply;const self={postMessage:v=>{reply=v}};
 const context=vm.createContext({self,crypto:webcrypto,TextEncoder,TextDecoder,structuredClone,Date:globalThis.Date,performance,console:new Proxy({}, {get:()=>()=>{}}),setTimeout,clearTimeout,URL,Blob,AbortController,DOMException});
 vm.runInContext(bytes.toString('utf8'),context,{filename:'checked-det-worker.js'});
 for(const id of Object.keys(workerInputs)){
  const i=workerInputs[id];reply=null;await self.onmessage({data:{action:'generate',input:structuredClone(i)}});
  assert.ok(reply,id);
  if(!reply.ok)det.push({id,state:'refused',error:reply.error??null,decision:reply.decision??null});
  else {const p=reply.value,q=p._detSourceProposal;const sessions=q?.weeks?.flatMap(w=>w.days.flatMap((d,di)=>d.sessions.map(s=>({week:w.week,day:di,sport:s.sport,role:s.role,duration:s.durationMinutes??null,targets:s.components?.map(c=>c.targets)}))))??[];det.push({id,state:'plan',sessions:sessions.length,sessionHash:hash(JSON.stringify(sessions)),limiterOrder:q?.limiterOrder??null,checks:q?.checks??null});}
 }
}
nativeLog(JSON.stringify({rows,comparisons,det,summary:{cases:rows.length,nonMutation:rows.every(r=>r.nonMutation),knownTte:rows.filter(r=>r.athleteTte>0).length,sourceSportLost:rows.filter(r=>r.athleteTte>0&&r.athleteTteKeys.length===1).length,bikeWattsBypass:rows.filter(r=>r.sourceInputs.ftp&&r.objective==='703'&&r.focus==='run'&&r.racePowerW!==r.cfBikeObservationW).map(r=>r.id),unconfirmedApplied:rows.filter(r=>r.planGap.applicable===false&&r.objective==='703'&&r.racePowerW!=null&&r.racePowerW!==r.cfMissingW).map(r=>r.id),proxyDivergences:rows.filter(r=>r.sourceInputs.proxyMin!=null&&r.planTte.source!==r.dashboardProfile.source).map(r=>r.id)}},null,2));
}finally{globalThis.Date=NativeDate;fs.rmSync(tmp,{recursive:true,force:true});}
