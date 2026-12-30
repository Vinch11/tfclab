/** R35 rapid-profile stale inputs and provenance, synthetic local QA only. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "branch/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "stable/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "branch/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "stable/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "branch/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "stable/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "branch/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "stable/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "branch/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "stable/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "branch/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "stable/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "branch/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "stable/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "branch/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "branch/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "branch/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "branch/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "branch/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "branch/src/lib/zones/thresholdOrigin.ts": "1c805f9888b0e11c3dd205c075cbd19e40c54b08",
  "stable/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "branch/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "stable/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "branch/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "stable/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "branch/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "stable/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "branch/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "stable/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "branch/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "stable/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "branch/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "branch/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "branch/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "stable/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "branch/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "stable/src/lib/profilExpressSnapshot.ts": "60b6fceb006d4f30ca87e90df60f5737025892e4",
  "branch/src/lib/profilExpressSnapshot.ts": "60b6fceb006d4f30ca87e90df60f5737025892e4",
  "stable/src/lib/v2/profilExpress.ts": "cdecdb6364712992486def8229bac78a913596fa",
  "branch/src/lib/v2/profilExpress.ts": "cdecdb6364712992486def8229bac78a913596fa",
  "stable/src/components/ProfilExpressDialog.tsx": "83020d22e4103ab2777542732e9e687d20a6b4af",
  "branch/src/components/ProfilExpressDialog.tsx": "83020d22e4103ab2777542732e9e687d20a6b4af",
  "stable/src/components/ProfileChoiceDialog.tsx": "69a4f0011e5502573ba5d24ee25b5c7fdf2f03a1",
  "branch/src/components/ProfileChoiceDialog.tsx": "69a4f0011e5502573ba5d24ee25b5c7fdf2f03a1",
  "stable/src/lib/v2/criticalPowerModel.ts": "51338634dbb8e51b7d2510111f6c8c72ea94e77d",
  "branch/src/lib/v2/criticalPowerModel.ts": "51338634dbb8e51b7d2510111f6c8c72ea94e77d",
  "stable/src/lib/v2/profilExpressFormulas.ts": "21da30f7e4e725cbbc4e9a920631c6cc3bf404d0",
  "branch/src/lib/v2/profilExpressFormulas.ts": "21da30f7e4e725cbbc4e9a920631c6cc3bf404d0",
  "stable/src/lib/sportMainDeduction.ts": "b0769230d4c8bf2426d8ab44aadcbd35fbbced57",
  "branch/src/lib/sportMainDeduction.ts": "b0769230d4c8bf2426d8ab44aadcbd35fbbced57",
  "stable/src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "branch/src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "branch/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "stable/src/hooks/useCloudData.ts": "45e8a424aafdd05e8fa7e2670bd4dac8d1192574",
  "branch/src/hooks/useCloudData.ts": "9108f2b03b26e8bd34b59694b7e1734f47af32ae",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "stable/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "branch/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=p=>src['stable/'+p],B=p=>src['branch/'+p];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z35-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,ts)=>{const dest=path.join(tmp,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
 const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
 if(!target)throw Error('Nonlocal import '+spec);
 const dest=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=path.relative(path.dirname(p),dest);
 return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 }));};
const get=p=>import(pathToFileURL(path.join(tmp,mjs(p))).href);
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const side=process.argv[3]??'stable';assert.ok(['stable','branch'].includes(side));
const read=p=>src[side+'/'+p];
const tablePath='src/lib/plan/targetTable.ts',zonesPath='src/lib/zones/deriveTrainingZones.ts',gridPath='src/lib/zones/anchoredZoneGrid.ts';
const modelPath='src/lib/v2/profilExpress.ts',savePath='src/lib/profilExpressSnapshot.ts',dialogPath='src/components/ProfilExpressDialog.tsx',cpPath='src/lib/v2/criticalPowerModel.ts',refsPath='src/lib/effectiveRefs.ts';
const NativeDate=Date;const now='2026-12-30T00:00:00.000Z';
globalThis.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[now]));}static now(){return NativeDate.parse(now);}};
try{
 const nativeModules=[tablePath,zonesPath,gridPath,modelPath,savePath,cpPath,'src/lib/v2/profilExpressFormulas.ts','src/lib/sportMainDeduction.ts','src/lib/referenceSnapshot.ts','src/lib/v2/fatmaxTFCL.ts','src/lib/trainingZonesDefinition.ts','src/lib/zones/zoneMapping.ts','src/lib/raceSimulation/raceBikePower.ts','src/lib/deriveRaceTargets.ts','src/lib/raceAnalysis.ts','src/lib/normalizeObjectiveKey.ts','src/lib/criticalMetrics.ts','src/lib/criticalEfforts.ts','src/lib/zones/thresholdOrigin.ts','src/lib/zones/thresholdPaceLevels.ts','src/lib/zones/vo2maxCoherence.ts','src/lib/zones/zoneGridConfig.ts','src/lib/v2/maderMetabolicModel.ts','src/lib/v2/scenarioEngine.ts','src/lib/v2/runningEconomyModel.ts','src/lib/nolioV2Records.ts','supabase/functions/_shared/raceBikePower.ts','supabase/functions/_shared/racePowerCap.ts'];
 for(const p of nativeModules)write(p,read(p));
 // Effective refs pure prefix only; network fallback functions never loaded.
 write(refsPath,slice(read(refsPath),'import type','// =============================================\n// RACE RECORDS'));
 const d=read(dialogPath);
 for(const [field,setter] of [['distSprint1','setDistSprint1'],['distSprint2','setDistSprint2'],['time1500m','setTime1500m'],['weightRun','setWeightRun'],['p30s','setP30s'],['map5min','setMap5min'],['weightBike','setWeightBike']]){
  assert.ok(d.includes('value={'+field+'} onChange={e => '+setter+'(e.target.value)}'),field);
 }
 assert.match(d,/onClick=\{handleSaveRun\} disabled=\{runSaving\}/);
 assert.match(d,/onClick=\{handleSaveBike\}\s+disabled=\{bikeSaving \|\| bikeResult\.ftpEstimatedW == null\}/);
 assert.equal((d.match(/setRunResult\(result\)/g)||[]).length,1);assert.equal((d.match(/setBikeResult\(result\)/g)||[]).length,1);
 assert.match(read('src/components/ProfileChoiceDialog.tsx'),/openProfilExpress: true/);
 assert.match(read('src/pages/AITrainingPlanPage.tsx'),/addSnapshot\(buildProfilExpressSnapshotPayload\(currentAthlete.id, data\)\)/);
 assert.match(read('src/hooks/useCloudData.ts'),/snapshotSchema\.safeParse\(snapshot\)/);
 assert.match(read('src/hooks/useCloudData.ts'),/if \(!providedSport && deduced\) \{\s*finalSport = deduced;/);
 assert.match(read('src/hooks/useAITrainingPlan.ts'),/_targetTable: targetTable/);
 assert.match(read('src/lib/diagnostic/athleteDiagnosticInput.ts'),/pace_threshold_sec_per_km: referencePace\(refs.snapshotUsed\)/);
 assert.match(read('src/lib/diagnostic/athleteDiagnosticInput.ts'),/map5min_w: activeSnap.map5min_w/);
 assert.match(read('src/lib/diagnostic/dashboardAnalysis.ts'),/originDisplaySource\(readThresholdOrigin\(snapshot.field_sources, "ftp"\)\)/);
 assert.match(read('src/pages/AITrainingPlanPage.tsx'),/field_sources: gridSnap.field_sources \?\? null/);
 assert.match(read('src/lib/validationSchemas.ts'),/weight_kg: numericOptional\(30, 200\)/);
 // Exact native four callbacks, only state transport mocked with local closures.
 write('callbacks.ts','import {computeProfilExpressRun,computeProfilExpressBike} from "./src/lib/v2/profilExpress.mjs";\n'+
  'export async function replay(sport,before,after,recompute){let [distSprint1,distSprint2,time1500m,weightRun]=before;let [p30s,map5min,weightBike]=before;let runResult=null,bikeResult=null,payload=null;const setRunResult=r=>runResult=r,setBikeResult=r=>bikeResult=r,setRunSaving=()=>{},setBikeSaving=()=>{},onSubmit=async x=>{payload=x};\n'+slice(d,'  const handleComputeRun =','\n  return (')+
  '\nconst compute=sport==="run"?handleComputeRun:handleComputeBike, save=sport==="run"?handleSaveRun:handleSaveBike;compute();const initial=sport==="run"?runResult:bikeResult;[distSprint1,distSprint2,time1500m,weightRun]=after;[p30s,map5min,weightBike]=after;if(recompute)compute();const r=sport==="run"?runResult:bikeResult;const enabled=!!r&&(sport==="run"||r.ftpEstimatedW!=null);if(enabled)await save();return {initial,result:r,enabled,payload};}');
 const {replay}=await get('callbacks.ts'),{computeProfilExpressRun,computeProfilExpressBike}=await get(modelPath),{buildProfilExpressSnapshotPayload}=await get(savePath),{analyzeCriticalPower}=await get(cpPath),{getEffectiveRefs}=await get(refsPath),{referencePace}=await get('src/lib/criticalMetrics.ts'),{buildTargetTable}=await get(tablePath),{anchoredRunGrid,anchoredBikeGrid}=await get(gridPath),{readThresholdOrigin,withThresholdOrigin}=await get('src/lib/zones/thresholdOrigin.ts'),{deduceSportMainFromGoal}=await get('src/lib/sportMainDeduction.ts');
 const R=['90','92','330','70'],V=['650','350','75'];
 const specs=[
  ['R1','run',R,R,false],['R2','run',R,['90','92','390','70'],false],['R3','run',R,['90','110','330','70'],false],['R4','run',R,['90','92','330','85'],false],['R5','run',R,['90','92','','70'],false],['R6','run',R,['90','92','390','70'],true],['R7','run',R,R,false],
  ['V1','bike',V,V,false],['V2','bike',V,['650','400','75'],false],['V3','bike',V,['800','350','75'],false],['V4','bike',V,['650','350','90'],false],['V5','bike',V,['650','','75'],false],['V6','bike',V,['','350','75'],false],['V7','bike',V,['650','350','90'],true]];
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const toInputs=(sport,s)=>sport==='run'?{distSprint1M:Number(s[0]),distSprint2M:Number(s[1]),time1500mSec:Number(s[2]),weightKg:Number(s[3])}:{p30sW:s[0]?Number(s[0]):null,map5MinW:Number(s[1]),weightKg:Number(s[2])};
 const synth='synthetic';
 function snapshot(p){return p?{...buildProfilExpressSnapshotPayload(synth,p),id:'synthetic-snapshot'}:null;}
 function norm(s){if(!s)return null;return Object.fromEntries(['weight_kg','vo2max','vlamax','vlamax_run','vma','ftp','pace_threshold_sec_per_km','confidence'].map(k=>[k,s[k]??null]));}
 function table(s,sport){
  if(!s)return null;
  const r=getEffectiveRefs({id:synth,active_snapshot_id:s.id,refs:{}},[s]);const p=referencePace(r.snapshotUsed);
  const a=buildTargetTable({ftp:r.ftp,vma:r.vma,css:r.css,fcMax:r.fcMax,weightKg:r.weightKg,vo2max:r.vo2max,vlamax:s.vlamax??null,vlamaxRun:s.vlamax_run??null,paceThresholdSecPerKm:p,snapshot:s,objective:sport==='run'?'10k':'im',ambition:'age_group'});
  const g=sport==='run'?a.runPacesSecPerKm:a.bikeZonesW;
  return {Z2:g.Z2??null,Z5:g.Z5??null,unit:sport==='run'?'s/km':'W',source:sport==='run'?a.meta.zoneSource.run:a.meta.zoneSource.bike};
 }
 function reviewRapidProfile(sport,calculatedInputs,currentInputs,enabled,stored){
  if(!enabled||!stored||!eq(calculatedInputs,currentInputs))return {status:'review_recalculate'};
  return {status:'descriptive',input:toInputs(sport,calculatedInputs),protocolSport:sport,testDate:null,enteredDate:stored.date,estimates:norm(stored),confirmed:false};
 }
 const A=[],replays={};
 for(const [id,sport,before,after,recompute] of specs){
  // R7 reversion is represented by terminal state identical to before; underlying JSX writers only update input.
  const actual=await replay(sport,before,after,recompute),fresh=await replay(sport,after,after,false);
  const native=snapshot(actual.payload),oracle=snapshot(fresh.payload),a=norm(native),b=norm(oracle);
  const scalarDiffs=a&&b?Object.keys(a).filter(k=>a[k]!==b[k]).map(k=>({field:k,saved:a[k],fresh:b[k]})):[];
  const ta=table(native,sport),tb=table(oracle,sport);
  const zoneDiffs=ta&&tb?['Z2','Z5'].map(k=>({zone:k,saved:ta[k],fresh:tb[k],delta:ta[k]&&tb[k]?ta[k].map((v,i)=>v-tb[k][i]):null})):null;
  const projection=reviewRapidProfile(sport,recompute?after:before,after,actual.enabled,native);
  const expected=['R1','R6','R7','V1','V7'].includes(id)?'descriptive':'review_recalculate';
  assert.equal(projection.status,expected);
  A.push({id,sport,before,after,recompute,baselineAvailable:!!actual.initial,enabled:actual.enabled,freshEnabled:fresh.enabled,saved:a,fresh:b,scalarDiffs,mismatch:actual.enabled!==fresh.enabled||scalarDiffs.length>0,table:ta,freshTable:tb,zoneDiffs,projection:projection.status});
  replays[id]={sport,before,after,actual,native,projection};
 }
 const B=[];
 for(const id of ['R1','R6','V1','V7']){
  const x=replays[id],s=x.native,sport=x.sport;
  if(!s){B.push({id,unavailable:true});continue;}
  const wanted=sport==='run'?['distSprint1M','distSprint2M','time1500mSec','weightKg']:['p30sW','map5MinW','weightKg'];
  const expected=toInputs(sport,x.after);
  const storedRawKeys=wanted.filter(k=>k==='weightKg'?s.weight_kg===expected[k]:Object.hasOwn(s,k)&&s[k]===expected[k]);
  // also check actual known DB fields, which are absent from this native payload.
  const nativeFieldNames=sport==='run'?['sprint_15s_distance','time1500m_sec','vma']:['p30s_w','map5min_w','pmax_5s'];
  const structuredProtocol=Object.keys(s).some(k=>['sport_main','protocolSport','field_sources','critical_metrics'].includes(k));
  let annotated=withThresholdOrigin(s.field_sources,sport==='run'?'pace_threshold_sec_per_km':'ftp','calculator');
  if(sport==='run')annotated=withThresholdOrigin(annotated,'vma','estimated_1500');
  const nativeGrid=(sport==='run'?anchoredRunGrid:anchoredBikeGrid)(s,{ambition:'age_group',today:'2026-12-30'});
  const taggedGrid=(sport==='run'?anchoredRunGrid:anchoredBikeGrid)({...s,field_sources:annotated},{ambition:'age_group',today:'2026-12-30'});
  const nativeTable=table(s,sport),taggedTable=table({...s,field_sources:annotated},sport);
  const c=x.actual.result;
  const afterCp=sport==='bike'?analyzeCriticalPower({pmax_5s:s.pmax_5s,p30s_w:s.p30s_w,p60s_w:s.p60s_w,map5min_w:s.map5min_w,ftp:s.ftp}):null;
  const p={...x.projection,kind:'estimation_only',calculation:'native_rapid_profile',evidence:{raw:expected,sport,actualTestDate:null},confirmed:false};
  assert.ok(eq(p.evidence.raw,expected)&&p.evidence.sport===sport&&!p.confirmed);
  B.push({id,sport,storedRawKeys,expectedRawKeys:wanted,nativeRelevantFields:Object.fromEntries(nativeFieldNames.map(k=>[k,s[k]??null])),structuredProtocol,origin:readThresholdOrigin(s.field_sources,sport==='run'?'pace_threshold_sec_per_km':'ftp'),vmaOrigin:readThresholdOrigin(s.field_sources,'vma'),fieldSources:s.field_sources??null,nativeSource:s.source,notes:s.coach_notes,confidence:s.confidence,savedDate:s.date,testDateProvided:false,goals:['10k','im','velo'].map(goal=>({goal,sport_main:s.sport_main??deduceSportMainFromGoal(goal)})),cpBefore:sport==='bike'?{cp:c.cp,wprimeKJ:c.wprimeKJ}:null,cpAfter:afterCp?{cp:afterCp.cp,wprimeKJ:afterCp.wprimeKJ}:null,grid:nativeGrid?{source:nativeGrid.source,measured:nativeGrid.measured,critical:nativeGrid.critical,top:nativeGrid.top}:null,taggedGrid:taggedGrid?{source:taggedGrid.source,measured:taggedGrid.measured,critical:taggedGrid.critical,top:taggedGrid.top}:null,nativeTable,taggedTable,candidate:p});
 }
 console.log(JSON.stringify({A,B},null,2));
}finally{globalThis.Date=NativeDate;fs.rmSync(tmp,{recursive:true,force:true});}
