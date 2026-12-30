/** R42 — isolated TTE lifecycle, legacy rehydration, campaign merge and manual re-save audit. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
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
  "stable/src/lib/snapshotTestDays.ts": "a4ef84efcb86c43534e12c63ecec5e8e8d96e386",
  "stable/src/lib/durability/longSessionDurability.ts": "b8bde25c6145d5db292155fb392d41ace008500d",
  "stable/src/lib/fieldDayObservations.ts": "cfd72d7158c17ffb76226f03952fe45e775ee668",
  "stable/src/lib/runningEconomySimple.ts": "200b71787721bb721f917cdbedaf1e8a5fcd0c89",
  "stable/src/lib/runningEconomySnapshot.ts": "0c1fff4102f857115378012849ab1761b77170d6",
  "stable/src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "stable/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "stable/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "stable/src/hooks/useCloudData.ts": "45e8a424aafdd05e8fa7e2670bd4dac8d1192574",
  "stable/src/pages/TrackDayPage.tsx": "1d1bce45d8f2cc6e66033eedd611f5c01feaae6d",
  "stable/src/pages/BikeTrackDayPage.tsx": "eb5d27eca5f63f07fe510a326a4fd9a23dd269cc",
  "stable/src/pages/SwimPoolDayPage.tsx": "25062dd769b74ed14d61871a307329f73dc74630",
  "stable/src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "stable/src/lib/nolioTerrainProfile.ts": "a8d074bd6a898c46b70e9c0fdb2dc5f922b0fc4f",
  "stable/src/lib/runningReserves.ts": "9b8eb490525fab3cd403677495429ccf8292f378",
  "branch/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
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
  "branch/src/lib/snapshotTestDays.ts": "573c6cd7cd9ca965d55cf2f0f2ef45e4e12a1188",
  "branch/src/lib/durability/longSessionDurability.ts": "b8bde25c6145d5db292155fb392d41ace008500d",
  "branch/src/lib/fieldDayObservations.ts": "cfd72d7158c17ffb76226f03952fe45e775ee668",
  "branch/src/lib/runningEconomySimple.ts": "200b71787721bb721f917cdbedaf1e8a5fcd0c89",
  "branch/src/lib/runningEconomySnapshot.ts": "0c1fff4102f857115378012849ab1761b77170d6",
  "branch/src/components/SnapshotManager.tsx": "892cecd8c487cd93f46dc9d16578a1c237b08a8b",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "branch/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/hooks/useCloudData.ts": "9108f2b03b26e8bd34b59694b7e1734f47af32ae",
  "branch/src/pages/TrackDayPage.tsx": "1d1bce45d8f2cc6e66033eedd611f5c01feaae6d",
  "branch/src/pages/BikeTrackDayPage.tsx": "eb5d27eca5f63f07fe510a326a4fd9a23dd269cc",
  "branch/src/pages/SwimPoolDayPage.tsx": "25062dd769b74ed14d61871a307329f73dc74630"
};
const root=path.resolve(process.argv[2]??'.'),side=process.argv[3]??'stable',src={};assert.ok(['stable','branch'].includes(side));
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const read=p=>{const s=src[side+'/'+p];assert.ok(s,p);return s;};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z42-'));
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
const modules=["supabase/functions/_shared/repairSportingEquivalence.ts", "src/lib/diagnostic/daySnapshot.ts", "src/lib/referenceSnapshot.ts", "src/lib/tteEffectif.ts", "src/lib/ttePro.ts", "src/lib/scoreEnvelope.ts", "src/lib/physiologicalTargets.ts", "src/types/ambitionLevel.ts", "src/lib/v2/vlamaxTargets.ts", "src/lib/v2/unifiedLimiterDetection.ts", "src/lib/criticalSpeedVma.ts", "src/lib/diagnostic/fieldHold.ts", "src/lib/testMeasurementReview.ts", "src/lib/targetCalibration.ts", "src/lib/limiterPrescription.ts", "src/lib/durabilityDecoupling.ts", "src/lib/plan/targetTable.ts", "src/lib/zones/deriveTrainingZones.ts", "src/lib/zones/anchoredZoneGrid.ts", "src/lib/v2/fatmaxTFCL.ts", "src/lib/trainingZonesDefinition.ts", "src/lib/zones/zoneMapping.ts", "src/lib/raceSimulation/raceBikePower.ts", "src/lib/deriveRaceTargets.ts", "src/lib/raceAnalysis.ts", "src/lib/normalizeObjectiveKey.ts", "src/lib/criticalMetrics.ts", "src/lib/criticalEfforts.ts", "src/lib/zones/thresholdOrigin.ts", "src/lib/zones/thresholdPaceLevels.ts", "src/lib/zones/vo2maxCoherence.ts", "src/lib/zones/zoneGridConfig.ts", "src/lib/v2/maderMetabolicModel.ts", "src/lib/v2/scenarioEngine.ts", "src/lib/v2/runningEconomyModel.ts", "src/lib/nolioV2Records.ts", "supabase/functions/_shared/raceBikePower.ts", "supabase/functions/_shared/racePowerCap.ts", "supabase/functions/_shared/prescriptionDiscipline.ts", "supabase/functions/_shared/deriveRaceTargets.ts", "supabase/functions/_shared/raceAnalysis.ts", "src/lib/snapshotTestDays.ts", "src/lib/durability/longSessionDurability.ts", "src/lib/fieldDayObservations.ts", "src/lib/runningEconomySimple.ts", "src/lib/runningEconomySnapshot.ts"];
for (const p of [...modules,...(side==='stable'?['src/lib/criticalSpeedVmaReference.ts','src/lib/nolioTerrainProfile.ts','src/lib/runningReserves.ts']:[])]) {
 let s=read(p);
 if(p.endsWith('/tteEffectif.ts')) s=s.replace(', TTEMode, TTEResult }',' }').replace(/ScoreEnvelope,\s*ScoreSource,\s*buildTTEEnvelope/,'buildTTEEnvelope');
 write(p,s);
}
const plan=read('src/lib/diagnostic/athleteDiagnosticInput.ts'),dash=read('src/lib/diagnostic/dashboardAnalysis.ts'),comp=read('src/engines/diagnostic/computeDiagnostic.ts');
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
const {fieldDayObservations}=await get('src/lib/fieldDayObservations.ts');
const {enrichSnapshotWithRunEconomy}=await get('src/lib/runningEconomySimple.ts');
const {saveDaySnapshot,fieldTestDates,testDateOf}=await get('src/lib/diagnostic/daySnapshot.ts');
const {checkSnapshotForm,readTte}=await get('src/lib/snapshotTestDays.ts');
const {raceBikePower}=await get('supabase/functions/_shared/raceBikePower.ts');
const cloud=read('src/hooks/useCloudData.ts');
assert.ok(cloud.includes('enrichSnapshotWithRunEconomy(fieldDayObservations(saved))'));
assert.ok(cloud.includes('enrichSnapshotWithRunEconomy(fieldDayObservations(row))'));
assert.ok(cloud.includes('enrichSnapshotWithRunEconomy(fieldDayObservations(s))'));
assert.ok(cloud.includes('snapshotSchema.safeParse(snapshot)')&&cloud.includes('snapshotSchema.partial().safeParse(cleanUpdates)'));
const schema=read('src/lib/validationSchemas.ts');
assert.ok(schema.includes('tte_mode: z.string().max(50).nullable().optional()')&&schema.includes('tte_observed_min: intOptional(1, 120)')&&schema.includes('tte_observed_min_run: intOptional(1, 120)'));
const sm=read('src/components/SnapshotManager.tsx');
const formSrc=slice(sm,'  const snapshotFormValues =','  const loadSnapshotToForm =');
const updateSrc=sm.slice(sm.indexOf('const updated = await updateSnapshot',sm.indexOf('  const handleUpdate =')));
const pick=(s,re)=>{let a=s.match(re);assert.ok(a,re.toString());return a[0]};
const f=(name)=>pick(formSrc,new RegExp('^\\s*'+name+': .*,$','m'));
const u=(name)=>pick(updateSrc,new RegExp('^\\s*'+name+': .*,$','m'));
const tteLoad=slice(formSrc,'      tte_mode:', '      critical_metrics:');
const updateTte=slice(updateSrc,'      tte_mode:', '      ...({ critical_metrics:');
const vo=slice(sm.slice(sm.indexOf('  const handleUpdate =')),'    const vo2 = writeVo2max(','    const { profile, score }');
const parse=slice(sm,'  const parseNum =','  const blockIfInvalid =');
write('form.ts',[
'import {readTte,writeTte,readVo2max,writeVo2max,checkSnapshotForm} from "./src/lib/snapshotTestDays";',
'import {readThresholdOrigin,withThresholdOrigin} from "./src/lib/zones/thresholdOrigin";',
'import {formatSecToPace,parsePaceToSec} from "./src/lib/runningEconomySnapshot";',
...(side==='stable'?['import {withTerrainSources} from "./src/lib/nolioTerrainProfile";']:[]),
parse,
'export function preload(s){return {',...['date','ftp','ftp_origin','vo2max','vo2max_origin','vma','vma_origin','pace_threshold','pace_threshold_origin'].map(f),tteLoad,'};}',
'export function patch(editingSnapshot,formData){const check=checkSnapshotForm(formData);if(check.errors.length)return {check,payload:null};',vo,'const paceThresholdSec=parsePaceToSec(formData.pace_threshold);return {check,payload:{',u('date'),u('ftp'),u('pace_threshold_sec_per_km'),updateTte,u('field_sources'),'}};}'
].join('\n'));
const {preload,patch}=await get('form.ts');
const rehydrate=s=>enrichSnapshotWithRunEconomy(fieldDayObservations(s));
const created='2026-12-15T08:00:00Z',changed='2026-12-20T08:00:00Z';
const athleteId='00000000-0000-4000-8000-000000000042';
const base={id:'synthetic-bilan',athlete_id:athleteId,date:'2026-12-15',source:'manual',created_at:created,updated_at:created,ftp:250,vma:16,pace_threshold_sec_per_km:250,weight_kg:72,tss_7d:null,vo2max:55,sport_main:'triathlon',tte_mode:'LOAD',tte_observed_min:null,tte_observed_min_run:null,field_sources:{ftp:{source:'test_20min',testDate:'2026-12-15'},pace_threshold_sec_per_km:{source:'test_20min',testDate:'2026-12-15'}}};
const proofBike={refW:250,testDate:'2026-12-12',protocol:'stipulated constant power test',source:'manual'};
const proofRun={refPaceSec:250,testDate:'2026-12-13',protocol:'stipulated constant pace test',source:'manual'};
const modern={...base,tte_mode:'OBSERVED',tte_observed_min:25,tte_observed_min_run:50,field_sources:{...base.field_sources,tte_observed_min:proofBike,tte_observed_min_run:proofRun}};
const legacyRun={...base,source:'track_day',coach_notes:'TFCL Track Day™ — legacy synthetic',tte_observed_min_run:50};
const legacyBike={...base,source:'bike_track_day',coach_notes:'TFCL Bike Day™ synthetic · TTE 40min',tte_observed_min:40};
const poolSrc=read('src/pages/SwimPoolDayPage.tsx'),trackSrc=read('src/pages/TrackDayPage.tsx');
const poolDayCode=slice(poolSrc,'      day: {','    } as any,');
const trackDayCode=slice(trackSrc,'      day: {','    } as any,');
// Projections of the native Day payload fields which can affect TTE in these fixtures.
// Pool has no TTE or thresholds; Track has no TTE or FTP. Same supplied pace as the previous balance.
for(const code of [poolDayCode,trackDayCode])assert.ok(!/^\s*(tte_mode|tte_observed_min|tte_observed_min_run):/m.test(code));
assert.ok(poolDayCode.includes('source: "swim_pool_day"')&&!/^\s*(ftp|pace_threshold_sec_per_km):/m.test(poolDayCode));
assert.ok(trackDayCode.includes('source: "track_day"')&&!/^\s*ftp:/m.test(trackDayCode));
const pool={athlete_id:athleteId,date:'2026-12-20',source:'swim_pool_day',css:95,coach_notes:'TFCL Pool Day™ — synthetic'};
const track={athlete_id:athleteId,date:'2026-12-20',source:'track_day',vma:16,pace_threshold_sec_per_km:250,field_sources:{pace_threshold_sec_per_km:{source:'test_20min'}},coach_notes:'TFCL Track Day™ — synthetic'};
const compact=s=>({ftp:s.ftp??null,pace:s.pace_threshold_sec_per_km??null,mode:s.tte_mode??null,hasMode:Object.hasOwn(s,'tte_mode'),bike:s.tte_observed_min??null,run:s.tte_observed_min_run??null,date:s.date,source:s.source,bikeMeta:s.field_sources?.tte_observed_min??null,runMeta:s.field_sources?.tte_observed_min_run??null,bikeArchive:s.field_sources?.tte_observed_min_record??null,runArchive:s.field_sources?.tte_observed_min_run_record??null,fieldDates:fieldTestDates(s),nativeBikeDate:testDateOf(s,'tte_observed_min'),nativeRunDate:testDateOf(s,'tte_observed_min_run')});
const metric=x=>({minutes:x.tte_min,source:x.source,confidence:x.confidence});
const gap=l=>{const x=l.gapAnalysis.find(g=>g.metric==='TTE');return {status:x.status,value:x.value,target:x.target,impact:x.weightedImpact,applicable:x.prescriptionApplicable??null,primary:l.primaryLimiter};};
const fixed={age:40,sex:'M',weightKg:72,vo2max:55,css:95,map5minW:330,ambition:'competitor',fatmax:null,wprimeKj:null,cpDataQuality:null,criticalSpeedVmaPct:null,criticalSpeedStatus:null,vlamax:null,vlamaxRun:null,fieldHold:null,runEconomyScore:null,athleteName:'Synthetic-R42'};
function diagnostic(s,obj){
 const sportMain=obj==='10K'?'run':'triathlon';
 // Objective and sport held constant for each route. No Nolio records/proxy supplied.
 const snap={...s,sport_main:sportMain};
 const common={...fixed,ftp:s.ftp,ftpKg:s.ftp==null?null:s.ftp/72,vma:s.vma,paceThresholdSecPerKm:s.pace_threshold_sec_per_km,objectif:obj,athleteId:'synthetic-r42'};
 const raw={...common,...planInput(snap,obj)},di={...common,...dashboardInput(snap,obj==='10K',null)};
 const t=computeTTEFromInput(raw),d=profileTte(di,obj==='10K',obj,40);
 const l=detect(raw,t);
 const dg={athleteId:raw.athleteId,objectif:obj,sportFocus:raw.sportFocus,_rawInput:raw,effectifs:{tte:t,vlamax:{value:null}},limiter:l};
 const data=buildPlanAthleteDataFromDiagnostic(dg);
 let power=null,targetW=null;
 if(obj==='703'){
  const config={athleteId:raw.athleteId,objective:obj,raceName:'Synthetic',raceDate:'2027-03-28',raceGoals:[{objective:obj,priority:'A',raceName:'Synthetic',raceDate:'2027-03-28',raceFormat:'continuous',targetTimeMinutes:300}],planStartDate:'2027-01-04',weeksAvailable:12,weeklyHours:10,weeklyHoursSource:'coach',sessionsPerWeek:5,maxSessionsPerDay:1,maxDoubleDaysPerWeek:0,strengthSessionsPerWeek:0,ambition:'competitor',ambitionMeta:{saisie:'competitor',effective:'competitor',trainingLevel:'trained',trainingLevelSource:'manual'},constraints:'',identifiedLimitersRaw:[],loadHistory:{recentWeeklyHours:6,chronicWeeklyHours:6,recentWeeksCount:6},crossTrainingMaintenance:{velo:false,natation:false}};
  power=raceBikePower({objective:obj,ambition:'competitor',ftpW:s.ftp,weightKg:72,tteMin:data.tte})?.centerW??null;
  const tab=table(data,config);targetW=tab.raceBike?.centerW??null;assert.equal(targetW,power);
 }
 return {focus:raw.sportFocus,plan:metric(t),dashboard:metric(d.tteEffectif),gap:gap(l),dashboardGap:gap(detect(di,d.tteEffectif)),payloadTTE:data.tte,targetW};
}
const rows=[];
// Isolated review of the before/after evidence, not an observed-TTE classifier or release gate.
function reviewTransition(original,row,view){
 const before=compact(original),after=compact(row),oldView=compact(rehydrate(original)),newView=compact(view);
 const evidence=['bike','run'].map(sport=>{
  const k=sport+'Meta',a=before[k],b=after[k],rk=sport+'Archive',ref=sport==='bike'?'refW':'refPaceSec';
  const reasons=[];
  if(before[sport]!=null&&oldView[sport]==null&&newView[sport]!=null)reasons.push('previously_masked_value_reappeared');
  if(before[sport]!=null&&oldView[sport]!=null&&newView[sport]==null&&after[sport]!=null)reasons.push('value_masked_after_save');
  if(sport==='bike'&&before.bike!=null&&before.mode==='OBSERVED'&&after.bike!=null&&after.mode!=='OBSERVED')reasons.push('observation_mode_lost');
  if(after[sport]!=null&&!(Number.isFinite(b?.[ref])&&b[ref]>0&&(sport==='bike'?Number.isFinite(after.ftp)&&after.ftp>0:Number.isFinite(after.pace)&&after.pace>0)))reasons.push('anchor_unconfirmed');
  for(const key of ['testDate','protocol','source'])if(a?.[key]!=null&&a[key]!==b?.[key])reasons.push('metadata_'+key+'_not_preserved');
  if(after[sport]!=null&&(!b?.testDate||!b?.protocol))reasons.push('date_or_protocol_unconfirmed');
  if(before[rk]?.date&&after[rk]?.date&&before[rk].date!==after[rk].date)reasons.push('archive_date_changed');
  if(after[rk])reasons.push('archived_observation_not_current');
  return {sport,originalValue:before[sport],originalMetadata:a,originalArchive:before[rk],currentValue:after[sport],currentMetadata:b,currentArchive:after[rk],reasons};
 });
 return {original:before,evidence,reviewRequired:evidence.some(e=>e.reasons.length>0),prescriptionAllowed:false};
}
function collect(id,original,row,details={}){
 const before=JSON.stringify(original),input=JSON.stringify(row);
 const view=rehydrate(row);
 const d={bike:diagnostic(view,'703'),run:diagnostic(view,'10K')};
 const review=reviewTransition(original,row,view);
 rows.push({id,before:compact(original),stored:compact(row),read:compact(view),...details,diagnostics:d,review,nonMutation:before===JSON.stringify(original)&&input===JSON.stringify(row)});
 assert.ok(rows.at(-1).nonMutation,id);
 return view;
}
async function daySave(raw,day,mode){
 const view=rehydrate(raw),before=JSON.stringify(view),rawBefore=JSON.stringify(raw);
 let payload=null,returned=null;
 const result=await saveDaySnapshot({day:structuredClone(day),snapshots:[view],activeSnapshotId:view.id,mode,
  addSnapshot:async p=>{payload=structuredClone(p);returned={...p,id:'synthetic-new',created_at:changed,updated_at:changed};return {id:returned.id};},
  updateSnapshot:async(id,p)=>{assert.equal(id,raw.id);payload=structuredClone(p);returned={...raw,...p,updated_at:changed};return true;},setActiveSnapshot:async()=>true});
 assert.ok(result.snapshot&&returned&&payload);
 assert.equal(JSON.stringify(view),before);assert.equal(JSON.stringify(raw),rawBefore);
 return {returned,details:{save:{mode,completed:result.completed,carried:result.carried,hasMode:Object.hasOwn(payload,'tte_mode'),rawBikeAppears:Object.hasOwn(payload,'tte_observed_min'),rawRunAppears:Object.hasOwn(payload,'tte_observed_min_run'),payload:compact(payload)}}};
}
function manual(raw,edits={}){
 const formData={...preload(rehydrate(raw)),...edits};
 const {check,payload}=patch(raw,formData);
 assert.ok(payload,JSON.stringify(check));
 return {returned:{...raw,...payload,updated_at:changed},details:{form:{fields:{date:formData.date,bike:formData.tte_observed_min,bikeRef:formData.tte_ref_w,run:formData.tte_observed_min_run,runRef:formData.tte_ref_pace,mode:formData.tte_mode},check,patch:compact(payload)}}};
}
collect('A1',legacyRun,legacyRun);
collect('A2',legacyRun,{...legacyRun,updated_at:changed});
for(const [id,mode] of [['A3','complete'],['A4','new']]){
 const s=await daySave(legacyRun,pool,mode);collect(id,legacyRun,s.returned,s.details);
}
const genuineRun={...legacyRun,tte_mode:'OBSERVED',field_sources:{...legacyRun.field_sources,tte_observed_min_run:proofRun}};collect('A5',genuineRun,genuineRun);
const unratedRun={...legacyRun,tte_observed_min_run:39};collect('A6',unratedRun,unratedRun);
collect('A7',legacyBike,legacyBike);
const bikeEdited={...legacyBike,updated_at:changed};
collect('A8',legacyBike,bikeEdited);
const a9=manual(bikeEdited);collect('A9',legacyBike,a9.returned,a9.details);
const genuineBike={...base,tte_mode:'OBSERVED',tte_observed_min:25,field_sources:{...base.field_sources,tte_observed_min:proofBike}};collect('A10',genuineBike,genuineBike);
const byReturn={};
for(const [id,day,mode] of [['B1',pool,'complete'],['B2',pool,'new'],['B3',track,'complete'],['B4',track,'new']]){
 const s=await daySave(modern,day,mode);byReturn[id]=s.returned;collect(id,modern,s.returned,s.details);
}
const different={...modern,tte_observed_min_run:39};
const b5=await daySave(different,track,'new');collect('B5',different,b5.returned,b5.details);
collect('B6',modern,{...byReturn.B4,tte_mode:'OBSERVED'},{sensitivity:'explicit observed mode; not correction'});
collect('B7',modern,{...byReturn.B2,tte_mode:null},{sensitivity:'possible absent DB mode'});
collect('B8',modern,{...byReturn.B2,tte_mode:'LOAD'},{sensitivity:'possible absent DB mode'});
const c1=manual(modern);collect('C1',modern,c1.returned,c1.details);
const c2=manual(modern,{date:today});collect('C2',modern,c2.returned,c2.details);
const missingBike={...base,tte_mode:'OBSERVED',tte_observed_min:25};
const c3=manual(missingBike);collect('C3',missingBike,c3.returned,c3.details);
const missingRun={...base,tte_observed_min_run:50};
const c4=manual(missingRun);collect('C4',missingRun,c4.returned,c4.details);
const missingPace={...base,pace_threshold_sec_per_km:null,tte_observed_min_run:50,field_sources:{...base.field_sources,tte_observed_min_run:proofRun}};
const c5=manual(missingPace);collect('C5',missingPace,c5.returned,c5.details);
const incompatible={...base,tte_mode:'OBSERVED',tte_observed_min:25,field_sources:{...base.field_sources,tte_observed_min:{...proofBike,refW:210}}};
const c6=manual(incompatible);collect('C6',incompatible,c6.returned,c6.details);
const archived={...c6.returned,field_sources:{...c6.returned.field_sources,tte_observed_min_record:{...c6.returned.field_sources.tte_observed_min_record,date:'2026-12-12',protocol:proofBike.protocol}}};
const c7=manual(archived,{date:today});collect('C7',archived,c7.returned,c7.details);
assert.equal(rows.length,25);
assert.equal(rows.find(r=>r.id==='A1').read.run,null);
assert.equal(rows.find(r=>r.id==='A7').read.bike,null);
assert.equal(rows.find(r=>r.id==='A10').diagnostics.bike.plan.source,'observed');
assert.equal(rows.find(r=>r.id==='C6').stored.bike,null);
nativeLog(JSON.stringify({rows,summary:{cases:rows.length,nonMutation:rows.every(r=>r.nonMutation),reviewPermissions:rows.filter(r=>r.review.prescriptionAllowed).length}},null,2));
}finally{globalThis.Date=NativeDate;fs.rmSync(tmp,{recursive:true,force:true});}
