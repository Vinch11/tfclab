/** R40: synthetic provenance audit; no network, UI or DB. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/src/lib/snapshotFill.ts": "e7216f8c1f9bd4aa364d43fde22d7cb1aa910aa4",
  "stable/src/lib/planningSnapshotLoad.ts": "d55bbf5cfc8c50f776e05e1e37669eddd7759584",
  "stable/src/lib/chargeRecenteReference.ts": "0bf2fb194d2dbd1ed8244e6dfd4ab76085b5ccb5",
  "stable/src/lib/volumeRampLoadAdjustment.ts": "93c25cdc41e0ecf4b66072c59badee8b1ee69688",
  "stable/src/lib/ambitionDowngrade.ts": "ba3296a911454684e8f72be1f67492f41d87c51e",
  "stable/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "stable/src/engines/plan/sessionSizingMatrix.ts": "1fa110181064810fb02655eb2d6dde317b9280d6",
  "stable/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "stable/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "stable/src/lib/ttePro.ts": "e221325d2c97ce2a24f01567d2c73f7c1e3b9a8a",
  "stable/src/lib/tteEffectif.ts": "ce77bf52008fe85c553378e27bc199225f961345",
  "stable/src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "stable/src/lib/snapshotTestDays.ts": "a4ef84efcb86c43534e12c63ecec5e8e8d96e386",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "stable/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "stable/src/pages/SwimPoolDayPage.tsx": "25062dd769b74ed14d61871a307329f73dc74630",
  "stable/src/pages/BikeTrackDayPage.tsx": "eb5d27eca5f63f07fe510a326a4fd9a23dd269cc",
  "stable/src/pages/TrackDayPage.tsx": "1d1bce45d8f2cc6e66033eedd611f5c01feaae6d",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/lib/coachingCompass/computeCoachingCompass.ts": "e51d68f2b925fdcaac1c840d874a19eaddf4da5a",
  "branch/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "branch/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "branch/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "branch/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "branch/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "branch/src/lib/snapshotFill.ts": "e7216f8c1f9bd4aa364d43fde22d7cb1aa910aa4",
  "branch/src/lib/planningSnapshotLoad.ts": "d55bbf5cfc8c50f776e05e1e37669eddd7759584",
  "branch/src/lib/chargeRecenteReference.ts": "0bf2fb194d2dbd1ed8244e6dfd4ab76085b5ccb5",
  "branch/src/lib/volumeRampLoadAdjustment.ts": "93c25cdc41e0ecf4b66072c59badee8b1ee69688",
  "branch/src/lib/ambitionDowngrade.ts": "ba3296a911454684e8f72be1f67492f41d87c51e",
  "branch/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "branch/src/engines/plan/sessionSizingMatrix.ts": "1fa110181064810fb02655eb2d6dde317b9280d6",
  "branch/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "branch/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "branch/src/lib/ttePro.ts": "e221325d2c97ce2a24f01567d2c73f7c1e3b9a8a",
  "branch/src/lib/tteEffectif.ts": "ce77bf52008fe85c553378e27bc199225f961345",
  "branch/src/components/SnapshotManager.tsx": "892cecd8c487cd93f46dc9d16578a1c237b08a8b",
  "branch/src/lib/snapshotTestDays.ts": "573c6cd7cd9ca965d55cf2f0f2ef45e4e12a1188",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "branch/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/pages/SwimPoolDayPage.tsx": "25062dd769b74ed14d61871a307329f73dc74630",
  "branch/src/pages/BikeTrackDayPage.tsx": "eb5d27eca5f63f07fe510a326a4fd9a23dd269cc",
  "branch/src/pages/TrackDayPage.tsx": "1d1bce45d8f2cc6e66033eedd611f5c01feaae6d",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/lib/coachingCompass/computeCoachingCompass.ts": "e51d68f2b925fdcaac1c840d874a19eaddf4da5a",
  "stable/src/lib/scoreEnvelope.ts": "9b4e6b21fcfb835927f3e55be1f9059cd75a8d09",
  "branch/src/lib/scoreEnvelope.ts": "9b4e6b21fcfb835927f3e55be1f9059cd75a8d09"
};
const root=path.resolve(process.argv[2]??'.'),side=process.argv[3]??'stable',src={};assert.ok(['stable','branch'].includes(side));
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const read=p=>{const s=src[side+'/'+p];assert.ok(s,p);return s;};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z40-'));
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
const nativeLog=console.log;console.log=(...args)=>console.error(...args);
try {
const modules=["src/lib/diagnostic/daySnapshot.ts", "src/lib/referenceSnapshot.ts", "src/lib/criticalMetrics.ts", "src/lib/criticalEfforts.ts", "src/lib/nolioV2Records.ts", "src/lib/snapshotFill.ts", "src/lib/planningSnapshotLoad.ts", "src/lib/chargeRecenteReference.ts", "src/lib/volumeRampLoadAdjustment.ts", "src/lib/ambitionDowngrade.ts", "src/types/ambitionLevel.ts", "src/engines/plan/sessionSizingMatrix.ts", "src/lib/physiologicalTargets.ts", "src/lib/v2/vlamaxTargets.ts", "src/lib/ttePro.ts", "src/lib/tteEffectif.ts", "src/lib/scoreEnvelope.ts"];
for (const p of modules) {
 let s=read(p);
 if(p.endsWith('/tteEffectif.ts')) s=s.replace(', TTEMode, TTEResult }',' }').replace(/ScoreEnvelope,\s*ScoreSource,\s*buildTTEEnvelope/,'buildTTEEnvelope');
 write(p,s);
}
const sm=read('src/components/SnapshotManager.tsx');
const formSrc=slice(sm,'  const snapshotFormValues =','  const loadSnapshotToForm =');
const updateSrc=sm.slice(sm.indexOf('const updated = await updateSnapshot',sm.indexOf('  const handleUpdate =')));
const pick=(s,re)=>{let a=s.match(re);assert.ok(a,re.toString());return a[0];};
const fdate=pick(formSrc,/^\s*date: s\.date \|\| new Date\(\).*,$/m), ftss=pick(formSrc,/^\s*tss_7d: s\.tss_7d .*,$/m);
const udate=pick(updateSrc,/^\s*date: formData\.date,$/m), utss=pick(updateSrc,/^\s*tss_7d: parseNum\(formData\.tss_7d\).*,$/m);
const parse=slice(sm,'  const parseNum =','  const blockIfInvalid =');
const plan=read('src/lib/diagnostic/athleteDiagnosticInput.ts'),dash=read('src/lib/diagnostic/dashboardAnalysis.ts');
const planFields=pick(plan,/    tss7d: activeSnap\.tss_7d,\s*snapshotDate: activeSnap\.date \?\? null,/);
const dashTte=slice(dash,'  const tteEffectifRun = computeTTEEffectif({','  const profileTte');
const comp=read('src/engines/diagnostic/computeDiagnostic.ts');
const tte=slice(comp,'function computeTTEFromInput(','function computeFatigueFromInput(');
write('projection.ts',[
'import {computeTTEEffectif} from "./src/lib/tteEffectif";',
parse,'export function preload(s){return {'+fdate+ftss+'};}',
'export function payload(formData){return {'+udate+utss+'};}',
'export function project(activeSnap){return {'+planFields+'};}',
tte,'export {computeTTEFromInput};',
'export function dashRun(diagnosticInput,goal,age){'+dashTte+'return tteEffectifRun;}'
].join('\n'));
const builder=read('src/engines/plan/planConfigBuilder.ts');
const load=pick(builder,/  const planningLoad = resolvePlanningSnapshotLoad\([^\n]+/);
const amb=slice(builder,'  const ambitionResolution =','  const effectiveAmbitionLabel');
const crr=slice(builder,'  const crrTargets =','  // ── Trail Profile');
const ramp=slice(builder,'  const hoursReference =','  return {\n    objective: formConfig.objective,');
write('builder.ts',[
'import {resolvePlanningSnapshotLoad} from "./src/lib/planningSnapshotLoad";',
'import {computeAmbitionEffective} from "./src/lib/ambitionDowngrade";',
'import {computeCRR,computeChargeScore,getCRRTargets} from "./src/lib/chargeRecenteReference";',
'import {resolveVolumeRampLoadAdjustment} from "./src/lib/volumeRampLoadAdjustment";',
'import {resolveCoachHoursReference} from "./src/engines/plan/sessionSizingMatrix";',
'export function build(diagnostic,formConfig){', load,amb,crr,ramp,
'return {planningLoad,ambitionResolution,recentLoad,volumeRamp:volumeRamp??null,hoursReference,chargeScore};}'
].join('\n'));
const {preload,payload,project,computeTTEFromInput,dashRun}=await get('projection.ts');
const {build}=await get('builder.ts');
const {saveDaySnapshot,fieldTestDates}=await get('src/lib/diagnostic/daySnapshot.ts');
const {fillEmpty}=await get('src/lib/snapshotFill.ts');
const {resolvePlanningSnapshotLoad}=await get('src/lib/planningSnapshotLoad.ts');
const A='2026-12-10',R='2026-12-29',J=today;
const fixture=[
 [1,800,R,R,null,false,false],
 [2,800,A,A,null,false,false],
 [3,800,A,J,null,false,false],
 [4,100,A,A,null,false,false],
 [5,100,A,J,null,false,false],
 [6,100,R,R,null,false,false],
 [7,100,R,A,null,false,false],
 [8,800,A,J,400,true,false],
 [9,800,A,J,null,false,true],
 [10,0,R,J,null,false,false],
 [11,null,R,J,null,false,false],
];
const configs=[
 {objective:'Marathon',ambition:'world_class'},
 {objective:'Marathon',ambition:'competitor',trainingLevel:'trained',weeklyHours:10},
];
function nativePlan(s){return configs.map(c=>build({_rawInput:project(s),objectif:c.objective,ambition:c.ambition},c));}
function nativeTte(s){const p=project(s);const b={...p,age:40,tteMode:'LOAD',tteObservedMin:null,tteObservedMinRun:null,ftp:250,sportFocus:'bike',objectif:'Ironman'};const r={...b,ftp:null,vma:16,sportFocus:'run',objectif:'Marathon'};return {bike:computeTTEFromInput(b),run:computeTTEFromInput(r),dashboardRun:dashRun(r,'Marathon',40)};}
const summarizePlan=p=>({load:p.planningLoad,ambition:p.ambitionResolution.ambitionEffective,level:p.ambitionResolution.effectiveTrainingLevel,levelSource:p.ambitionResolution.trainingLevelSource,crr:p.recentLoad.source,crrValue:p.recentLoad.tss7d,crrStatus:p.recentLoad.status,hours:p.hoursReference,week1:p.volumeRamp?.week1HoursMax??null,progress:p.volumeRamp?.weeklyIncreasePctMax??null});
const rows=[];
for(const [id,value,originalDate,newDate,replacement,renewed,hasMeta] of fixture){
 const base={date:originalDate,tss_7d:value,...(hasMeta?{field_sources:{tss_7d:{testDate:originalDate,source:'synthetic-explicit'}}}:{})};
 const original=JSON.stringify(base);
 const form=preload(base);form.date=newDate;if(renewed)form.tss_7d=String(replacement);
 // Exact date and TSS native update fields; other form fields and unrelated writers excluded.
 const s={...base,...payload(form)};
 const observation={value:renewed?replacement:value,periodEnd:value===null?null:renewed?newDate:originalDate};
 const oracle=resolvePlanningSnapshotLoad(observation.value,observation.periodEnd);
 const before=nativePlan(base).map(summarizePlan),native=nativePlan(s).map(summarizePlan),tte=nativeTte(s);
 const contrast=nativeTte({...s,tss_7d:null});
 const ownDate=fieldTestDates(s).tss_7d??null;
 // Descriptive only: a fixture's omniscient observation date is not provenance available to production.
 const candidate={value:observation.value,explicitPeriodEnd:renewed?newDate:ownDate,disposition:observation.value===null?'absent':renewed||ownDate?'dated_observation_review':'date_unknown_review'};
 assert.equal(JSON.stringify(base),original);
 rows.push({id,observation,before,formValue:form.tss_7d,stored:s.tss_7d,storedDate:s.date,ownDate,oracle,native,tte,contrast,candidate});
}
const days=[];
for(const [i,tss,date] of [[1,800,R],[2,800,A],[3,100,R],[4,null,R]]){
 const base={id:'synthetic-snapshot',athlete_id:'synthetic-1',source:'manual',date,tss_7d:tss,ftp:250,...(i===2?{field_sources:{tss_7d:{testDate:A,source:'synthetic-explicit'}}}:{})};
 const original=JSON.stringify(base);
 for(const mode of ['complete','new']){
   const day={athlete_id:base.athlete_id,date:J,source:'swim_pool_day',css:90,critical_metrics:{poolDay:{poolMetres:25,t200:170,t400:350}}};
   let out,act;const result=await saveDaySnapshot({day,snapshots:[base],activeSnapshotId:base.id,mode,addSnapshot:async p=>{out={...p};return {id:'synthetic-new'};},updateSnapshot:async(id,patch)=>{assert.equal(id,base.id);out={...base,...patch};return true;},setActiveSnapshot:async(id,sid)=>{act=[id,sid];return true;}});
   assert.equal(result.completed,mode==='complete');assert.equal(result.activated,true);assert.equal(out.ftp,250);assert.equal(out.css,90);assert.equal(out.date,mode==='complete'?date:J);assert.equal(out.tss_7d??null,mode==='complete'?tss:null);assert.equal(JSON.stringify(base),original);
   days.push({i,mode,date:out.date,tss:out.tss_7d??null,tssOwnDate:fieldTestDates(out).tss_7d??null,orphanTssMeta:out.tss_7d==null&&!!fieldTestDates(out).tss_7d,ftp:out.ftp,css:out.css,native:nativePlan(out).map(summarizePlan)});
 }
}
const fills=['','100'].map(v=>{const f={tss_7d:v,ftp:''},incoming={tss_7d:'800',ftp:'250'};const result=fillEmpty(f,incoming);assert.equal(result.form.tss_7d,v);assert.equal(result.form.ftp,'250');assert.equal(f.ftp,'');return result;});
const pairs=[[2,3],[4,5],[6,7],[2,9]];
const effects=pairs.map(([a,b])=>{const x=rows[a-1],y=rows[b-1];assert.deepEqual(x.observation,y.observation);return {a,b,gateChanged:y.before[0].load.tss7d!==y.native[0].load.tss7d,ambitionChanged:y.before[0].ambition!==y.native[0].ambition,autoWeek1:[y.before[0].week1,y.native[0].week1],manualWeek1:[y.before[1].week1,y.native[1].week1],manualProgress:[y.before[1].progress,y.native[1].progress],tteUnchanged:JSON.stringify(x.tte)===JSON.stringify(y.tte)}});
assert.equal(rows[7].native[0].load.tss7d,400);assert.equal(rows[10].native[0].load.tss7d,null);assert.equal(rows[0].native[0].load.tss7d,800);assert.equal(rows[1].native[0].load.tss7d,null);assert.equal(rows[5].native[0].load.tss7d,100);assert.equal(rows[8].ownDate,A);
const out={rows,days,fills,effects,summary:{editCases:rows.length,planningConfigs:rows.length*2,dateOnlyPairs:effects.length,gateChanges:effects.filter(x=>x.gateChanged).length,ambitionChanges:effects.filter(x=>x.ambitionChanged).length,manualVolumeChanges:effects.filter(x=>x.manualWeek1[0]!==x.manualWeek1[1]).length,autoVolumeChanges:effects.filter(x=>x.autoWeek1[0]!==x.autoWeek1[1]).length,dayCases:days.length,dayOrphanMetadata:days.filter(x=>x.orphanTssMeta).length,dayControlPassed:days.length,fillControls:fills.length,zeroPreserved:rows[9].stored===0,observedGuardMismatch:rows.filter(x=>x.native[0].load.tss7d!==x.oracle.tss7d).map(x=>x.id),runDiagnosticVsDashboard:rows.filter(x=>x.tte.run.tte_min!==x.tte.dashboardRun.tte_min).map(x=>x.id)}};
nativeLog(JSON.stringify(out,null,2));
}finally{globalThis.Date=NativeDate;fs.rmSync(tmp,{recursive:true,force:true});}
