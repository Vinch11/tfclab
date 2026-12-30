/** R36 — synthetic reference replacement. Sources pinned to stable and research head. */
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
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "stable/src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "branch/src/lib/criticalSpeedVma.ts": "168c573db69a321a29b5ce78adbc70bced60a0de",
  "stable/src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "branch/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=p=>src['stable/'+p],B=p=>src['branch/'+p];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z36-'));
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
 const nativeModules=[...(side==='stable'?['src/lib/criticalSpeedVmaReference.ts']:[]),'src/lib/criticalSpeedVma.ts','src/lib/diagnostic/daySnapshot.ts',tablePath,zonesPath,gridPath,modelPath,savePath,cpPath,'src/lib/v2/profilExpressFormulas.ts','src/lib/sportMainDeduction.ts','src/lib/referenceSnapshot.ts','src/lib/v2/fatmaxTFCL.ts','src/lib/trainingZonesDefinition.ts','src/lib/zones/zoneMapping.ts','src/lib/raceSimulation/raceBikePower.ts','src/lib/deriveRaceTargets.ts','src/lib/raceAnalysis.ts','src/lib/normalizeObjectiveKey.ts','src/lib/criticalMetrics.ts','src/lib/criticalEfforts.ts','src/lib/zones/thresholdOrigin.ts','src/lib/zones/thresholdPaceLevels.ts','src/lib/zones/vo2maxCoherence.ts','src/lib/zones/zoneGridConfig.ts','src/lib/v2/maderMetabolicModel.ts','src/lib/v2/scenarioEngine.ts','src/lib/v2/runningEconomyModel.ts','src/lib/nolioV2Records.ts','supabase/functions/_shared/raceBikePower.ts','supabase/functions/_shared/racePowerCap.ts'];
 for(const p of nativeModules)write(p,read(p));
 // Effective refs pure prefix only; network fallback functions never loaded.
 write(refsPath,slice(read(refsPath),'import type','// =============================================\n// RACE RECORDS'));
 const diag=read('src/lib/diagnostic/athleteDiagnosticInput.ts'),ai=read('src/pages/AITrainingPlanPage.tsx');
 const hook=slice(read('src/hooks/useCloudData.ts'),'  const addSnapshot =','  const updateSnapshot =');
 assert.match(hook,/setSnapshots\(\(prev\) => \[.*?, \.\.\.prev\]\)/);
 assert.ok(!hook.includes('active_snapshot_id'));assert.match(hook,/if \(!providedSport && deduced\)/);
 assert.match(ai,/addSnapshot\(buildProfilExpressSnapshotPayload\(currentAthlete.id, data\)\)/);
 // Isolated projections of the exact native fields; not a full diagnostic or plan.
 const diagFields=['weightKg: refs.weightKg,','vo2max: refs.vo2max,','ftp: refs.ftp,','ftpKg,','map5minW: activeSnap.map5min_w,','vma: refs.vma,',...(side==='stable'?['...criticalSpeedDiagnosticFields(activeSnap, refs.vma),']:['criticalSpeedVmaPct: criticalSpeed?.usable ? criticalSpeed.ratioPct : null,','criticalSpeedStatus: criticalSpeed?.usable ? criticalSpeed.status : null,']),'css: refs.css,','snapshotDate: activeSnap.date ?? null,','paceThresholdSecPerKm: activeSnap.pace_threshold_sec_per_km,'];
 for(const field of diagFields)assert.ok(diag.includes(field),field);
 write('projection.ts',[
 'import {getEffectiveRefs,computeFtpKg,getEffectiveSnapshot} from "./src/lib/effectiveRefs.mjs";',
 'import {referencePace} from "./src/lib/criticalMetrics.mjs";',
 side==='stable'?'import {criticalSpeedDiagnosticFields} from "./src/lib/criticalSpeedVma.mjs";':'import {readRunningCriticalSpeed} from "./src/lib/criticalSpeedVma.mjs"; import {fieldTestDates} from "./src/lib/diagnostic/daySnapshot.mjs";',
 'export function project(athlete,athleteSnapshots){',
 diag.split('\n').find(l=>l.includes('const refs = getEffectiveRefs(athlete, athleteSnapshots)')),
 diag.split('\n').find(l=>l.includes('const activeSnap: any =')),
 'const ftpKg=computeFtpKg(refs);',
 side==='branch'?slice(diag,'  const vmaTestDate =','\n\n  const input: DiagnosticInput ='):'',
 'const diagnostic={'+diagFields.join('\n')+'};',
 'const data={};',
 slice(ai,'    const gridSnap = getEffectiveSnapshot(athlete, athleteSnapshots);','\n\n    return { data, diagnostic };'),
 'return {diagnostic,gridSnapshot:data.gridSnapshot};}'
 ].join('\n'));
 const {project}=await get('projection.ts');
 const {fitCriticalEfforts}=await get('src/lib/criticalEfforts.ts');
 const {toStoredCritical,parseStoredCriticalMetrics,criticalForSessions,referencePace}=await get('src/lib/criticalMetrics.ts');
 const {computeProfilExpressRun,computeProfilExpressBike}=await get(modelPath),{buildProfilExpressSnapshotPayload}=await get(savePath);
 const {getEffectiveRefs,getEffectiveSnapshot}=await get(refsPath),{deduceSportMainFromGoal}=await get('src/lib/sportMainDeduction.ts');
 const {anchoredRunGrid,anchoredBikeGrid}=await get(gridPath),{buildTargetTable}=await get(tablePath);
 const day='2026-12-30',id='synthetic-r36';
 function critical(sport,c,res,date) {
  const efforts=[180,300,720].map((t,i)=>({id:sport+i,sport,durationSec:t,value:sport==='cycling'?c+res/t:c*t+res,date,session:'fixture'+i,conditions:'fixture',source:'manual',confirmed:true,measurement:sport==='running'?'distance':'power'}));
  const f=fitCriticalEfforts(efforts,sport,date);assert.equal(f.status,'eligible');const m=toStoredCritical(f,efforts,true,date);assert.equal(m.status,'confirmed');assert.ok(criticalForSessions({[sport]:m},sport,date).value);
  return m;
 }
 function campaign(name,date,cp,cs,vma,css,t400,full=true) {
  const bike=critical('cycling',cp,18000,date),run=critical('running',cs,150,date);
  return {id:name,athlete_id:id,date,created_at:date+'T08:00:00Z',source:'fixture_documented_campaign',sport_main:'triathlon',
   critical_metrics:{cycling:bike,running:run,...(full?{poolDay:{poolMetres:25,t200:160,t400}}:{})},
   ...(full?{ftp:Math.round(cp*.965),vma,css,pace_threshold_sec_per_km:Math.round(1000*1.01/cs),weight_kg:75,fc_max:185,
    field_sources:{ftp:{source:'cp_test',testDate:date},vma:{source:'vma_test',testDate:date},pace_threshold_sec_per_km:{source:'track_day_cs',testDate:date},css:{source:'pool_day',testDate:date}}}:{})};
 }
 const A=campaign('A','2026-12-15',275,4.5,18,90,340),N=campaign('N','2026-12-29',285,4.6,18.5,88,336),E=campaign('E','2026-10-01',275,4.5,null,null,null,false);
 const gate=(s,sport)=>criticalForSessions(parseStoredCriticalMetrics(s?.critical_metrics),sport,day);
 for(const s of [A,N])for(const sport of ['cycling','running'])assert.ok(gate(s,sport).value);
 for(const sport of ['cycling','running'])assert.equal(gate(E,sport).value,null);
 function rapid(sport,objective,id2,date=day) {
  const run=sport==='run',c=run?computeProfilExpressRun({distSprint1M:90,distSprint2M:92,time1500mSec:330,weightKg:70}):computeProfilExpressBike({p30sW:650,map5MinW:350,weightKg:75});
  const payload={sport,weightKg:run?70:75,vo2max:c.vo2max,vlamax:c.vlamax,confidence:c.confidence,warnings:c.warnings,...(run?{vma:c.vma,paceThresholdSecPerKm:c.thresholdPaceSecPerKm}:{ftp:c.ftpEstimatedW})};
  const s=buildProfilExpressSnapshotPayload(id,payload);
  return {...s,id:id2,date,created_at:date+'T12:00:00Z',sport_main:s.sport_main??deduceSportMainFromGoal(objective)};
 }
 const fmt=(v)=>v??null;
 const compactGrid=g=>g?{source:g.source,measured:g.measured,critical:g.critical,top:g.top}:null;
 const sourceOf=(s,key)=>s?.field_sources?.[key]??null;
 function evaluate(athlete,snaps,objective){
  const s=getEffectiveSnapshot(athlete,snaps),r=getEffectiveRefs(athlete,snaps);assert.deepEqual(s,r.snapshotUsed);
  const p=project(athlete,snaps),pace=referencePace(s);
  const bike=gate(s,'cycling'),run=gate(s,'running');
  const g=p.gridSnapshot;
  const inputs={ftp:r.ftp,vma:r.vma,css:r.css,fcMax:r.fcMax,weightKg:r.weightKg,vo2max:r.vo2max,vlamax:s?.vlamax??null,vlamaxRun:s?.vlamax_run??null,paceThresholdSecPerKm:pace,snapshot:g,objective,ambition:'age_group'};
  const table=buildTargetTable(inputs);
  const rg=g?anchoredRunGrid(g,{ambition:'age_group',today:day}):null,bg=g?anchoredBikeGrid(g,{ambition:'age_group',today:day}):null;
  const zones=o=>({Z2:o.Z2??null,Z5:o.Z5??null});
  return {selected:s?.id??null,selectedSource:s?.source??null,sportMain:s?.sport_main??null,
   refs:Object.fromEntries(['ftp','vma','css','vo2max','weightKg','fcMax'].map(k=>[k,{value:r[k],source:r.sources[k]}])),carried:r.carriedFrom??null,
   fieldSources:Object.fromEntries(['ftp','vma','css','pace_threshold_sec_per_km'].map(k=>[k,sourceOf(s,k)])),
   cp:bike.value?.critical??null,cs:run.value?.critical??null,cpReason:bike.reason,csReason:run.reason,pace,
   cssDocumented:!!(r.css&&r.sources.css==='snapshot'&&s?.critical_metrics?.poolDay&&sourceOf(s,'css')?.testDate),
   diagnostic:p.diagnostic,gridCriticalKeys:Object.keys(g?.critical_metrics??{}),
   grids:{run:compactGrid(rg),bike:compactGrid(bg)},table:{run:zones(table.runPacesSecPerKm),bike:zones(table.bikeZonesW),swim:table.swimZonesSecPer100m.CSS_race??null,source:table.meta.zoneSource}};
 }
 // Compare proof, never change the selected snapshot, merge values or assert an automatic replacement.
 function reviewReferenceChange(before,after,objective,pin){
  const lost=[];
  if(before?.cs!=null&&after.cs==null)lost.push('CS');
  if(objective==='im'&&before?.cp!=null&&after.cp==null)lost.push('CP');
  if(objective==='im'&&before?.cssDocumented&&!after.cssDocumented)lost.push('CSS');
  if(lost.length)return {status:'review_reference_change',prior:before.selected,lost};
  if(pin&&before?.selected===after.selected)return {status:'unchanged_explicit',lost};
  if(after.cp!=null&&after.cs!=null&&after.cssDocumented)return {status:'new_documented',lost};
  return {status:'no_prior_admissible',lost};
 }
 const specs=[
  [1,A,'run','im',null,{}],[2,A,'bike','im',null,{}],[3,A,'run','10k',null,{}],[4,A,'bike','10k',null,{}],
  [5,A,'run','im',null,{ftp:235,css:105}],[6,A,'bike','im',null,{vma:15,css:105}],
  [7,A,'run','im','A',{}],[8,A,'bike','im','A',{}],[9,A,'run','im','new',{}],[10,A,'bike','im','new',{}],
  [11,null,'run','im',null,{}],[12,null,'bike','im',null,{}],[13,A,'full','im',null,{}],
  [14,{...A,date:day,created_at:day+'T08:00:00Z'},'run','im',null,{}],[15,E,'run','im',null,{}],
  [16,rapid('run','im','oldR','2026-12-15'),'bike','im',null,{}]];
 const rows=[];
 for(const [caseId,old,sport,objective,pin,refs] of specs){
  const next=sport==='full'?N:rapid(sport,objective,sport==='run'?'R':'B');
  const preAth={id,refs,active_snapshot_id:pin==='A'?'A':null};
  const postAth={...preAth,active_snapshot_id:pin==='new'?next.id:preAth.active_snapshot_id};
  const pre=old?[old]:[],post=[next,...pre],original=JSON.stringify({preAth,postAth,pre,post});
  const before=old?evaluate(preAth,pre,objective):null,after=evaluate(postAth,post,objective);
  const review=reviewReferenceChange(before,after,objective,postAth.active_snapshot_id);
  const expected=[1,2,3,4,5,6,9,10,14].includes(caseId)?'review_reference_change':[7,8].includes(caseId)?'unchanged_explicit':caseId===13?'new_documented':'no_prior_admissible';
  assert.equal(review.status,expected,'case '+caseId);
  assert.equal(JSON.stringify({preAth,postAth,pre,post}),original,'mutation '+caseId);
  assert.equal(after.selected,pin==='A'?'A':next.id);
  rows.push({caseId,objective,pin,review,before,after,oldStillStored:!!old&&post.includes(old),nonMutation:true});
 }
 console.log(JSON.stringify({manifestBlobs:Object.keys(manifest).length,rows},null,2));
}finally{globalThis.Date=NativeDate;fs.rmSync(tmp,{recursive:true,force:true});}
