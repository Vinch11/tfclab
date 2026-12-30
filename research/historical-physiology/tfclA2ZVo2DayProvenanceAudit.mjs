import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const manifest={
  "src/pages/BikeTrackDayPage.tsx": "eb5d27eca5f63f07fe510a326a4fd9a23dd269cc",
  "src/pages/TrackDayPage.tsx": "1d1bce45d8f2cc6e66033eedd611f5c01feaae6d",
  "src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "src/lib/snapshotTestDays.ts": "a4ef84efcb86c43534e12c63ecec5e8e8d96e386",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "src/lib/aiBrief/briefLimiters.ts": "a4e150d7290a82ef61e12917bec98a58561c6ec2",
  "src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc"
};
const root=resolve(process.argv[2]??'.'),src={};
for(const [p,sha] of Object.entries(manifest)){const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[basename(p).replace(/\.tsx?$/,'')]=b.toString();}
const L=(n,a,b=a)=>src[n].split('\n').slice(a-1,b).join('\n');
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z17-'));
const write=(n,s)=>writeFileSync(join(tmp,n+'.mjs'),stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+basename(p).replace(/\.(mjs|ts)$/,'')+'.mjs"'));
for(const n of ['referenceSnapshot','criticalEfforts','criticalMetrics','nolioV2Records','daySnapshot','thresholdOrigin','vlamaxTargets','ambitionLevel','normalizeObjectiveKey','prescriptionDiscipline','repairSportingEquivalence','limiterPrescription','targetCalibration'])write(n,src[n]);
write('physiologicalTargets',src.physiologicalTargets.replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }'));
write('effectiveRefs',src.effectiveRefs.split('import { supabase }')[0]);
write('snapshotVo2',L('snapshotTestDays',62,101)); // only reader/writer, other imports out of scope
assert.match(src.SnapshotManager,/readVo2max\(s\).value/);
assert.match(src.SnapshotManager,/vo2max_origin: readVo2max\(s\).origin/);
assert.match(src.briefLimiters,/computeDiagnostic\(buildAthleteDiagnosticInput\(\{ \.\.\.src, objective,/);
assert.match(src.AITrainingPlanPage,/buildPlanAthleteDataFromDiagnostic\(diagnostic\)/);
assert.match(src.computeDiagnostic,/vo2max: input.vo2max,/);
assert.match(src.computeDiagnostic,/_rawInput: input/);
assert.match(src.BikeTrackDayPage,/const \{ snapshot: snap, carried, completed \} = await saveDaySnapshot\(/);
assert.match(src.TrackDayPage,/const \{ snapshot: snap, carried, completed \} = await saveDaySnapshot\(/);
write('auditProjection',`
import {withThresholdOrigin} from './thresholdOrigin.mjs';
import {readVo2max} from './snapshotVo2.mjs';
import {getEffectiveRefs} from './effectiveRefs.mjs';
import {getTargetCalibration} from './targetCalibration.mjs';
import {getTargetsForAmbition,normalizeObjective} from './physiologicalTargets.mjs';
import {canGuidePrescription,isRunningOnlyPrescription,rankPrescriptionGaps,resolveCoachLimiterOrder} from './limiterPrescription.mjs';
const date='2026-12-29';
// Only native formula and relevant persisted fields are extracted; rest of UI is not executed.
export function makeBike(){
 const map=240,massKg=70;
 ${L('BikeTrackDayPage',244)}
 const calc={map,vo2maxEst,ftp:200,ftpOrigin:'test_20min'};
 return {athlete_id:'synthetic',date,source:'bike_track_day',weight_kg:massKg,
 ${L('BikeTrackDayPage',294,295)}
 ${L('BikeTrackDayPage',300,301)}
 };
}
export function makeRun(){
 const timed=true,num=Number,d6min=1200;
 ${L('TrackDayPage',322)}
 ${L('TrackDayPage',339)}
 const calc={vo2maxEst,vma6min,fallback1500:0,vSeuilKmh:0};
 return {athlete_id:'synthetic',date,source:'track_day',weight_kg:70,
 ${L('TrackDayPage',380,381)}
 ${L('TrackDayPage',387,393)}
 };
}
${L('unifiedLimiterDetection',410,421)}
${L('unifiedLimiterDetection',457,460)}
${L('unifiedLimiterDetection',476,487)}
${L('unifiedLimiterDetection',500,506)}
${L('unifiedLimiterDetection',566,574)}
// Native VO2 gap with real objective targets and weights; other gaps deliberately absent.
export function gap(vo2max,goal,focus){
 const rawInput={vo2max,objectif:goal,sportFocus:focus,ambition:'competitor',age:40,sex:null};
 const positive=(value)=>value!=null&&Number.isFinite(value)&&value>0?value:null;
 const input={...rawInput,vo2max:positive(rawInput.vo2max),age:getTargetCalibration(rawInput.age,rawInput.sex).age};
 ${L('unifiedLimiterDetection',604,606)}
 ${L('unifiedLimiterDetection',615,617)}
 ${L('unifiedLimiterDetection',619)}
 ${L('unifiedLimiterDetection',664,681)}
 return gapAnalysis[0];
}
${L('planConfigBuilder',36,63)}
export function consumers(snapshot,athlete,goal,focus){
 const refs=getEffectiveRefs(athlete,[snapshot]);
 const dashboard={${L('dashboardAnalysis',114)}};
 const profile={${L('dashboardAnalysis',184,185)}};
 const raw={${L('athleteDiagnosticInput',129)}};
 const plan=buildPlanAthleteDataFromDiagnostic({_rawInput:raw,effectifs:{vlamax:{value:null},tte:{tte_min:null}}});
 const dashboardGap=gap(dashboard.vo2max,goal,focus),planGap=gap(raw.vo2max,goal,focus);
 const diagnostic={limiter:{gapAnalysis:[planGap]}};
 const objective=goal;
 ${L('briefLimiters',29,30)}
 const order=resolveCoachLimiterOrder(gaps.map(g=>g.metric));
 const brief=order.map(metric=>gaps.find(g=>g.metric===metric)).filter(Boolean).map(g=>({metric:g.metric,value:g.value,status:g.status,target:g.target}));
 const limiterResult=diagnostic.limiter;
 ${L('planConfigBuilder',436,438)}
 return {refs:{vo2max:refs.vo2max,source:refs.sources.vo2max},dashboard,profile,raw,transport:plan.vo2max,dashboardGap,planGap,brief,planRank:ranked.map(g=>g.metric)};
}
`);
const M=await import(pathToFileURL(join(tmp,'auditProjection.mjs')).href);
const S=await import(pathToFileURL(join(tmp,'daySnapshot.mjs')).href);
const V=await import(pathToFileURL(join(tmp,'snapshotVo2.mjs')).href);
const E=await import(pathToFileURL(join(tmp,'effectiveRefs.mjs')).href);
const baseDate='2026-12-15',dayDate='2026-12-29';
const clone=o=>structuredClone(o),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const expectedIncoming={bike:44,run:42};
const proto={bike:'Estimation TFCL vélo (10,8 × P5min / masse + 7, Bike Day)',run:'Estimation TFCL (3,5 × VMA, Track Day)'};
const mkBase=(sport,kind)=>{
 const b={id:'base',athlete_id:'synthetic',date:baseDate,source:'manual',weight_kg:70,sport_main:sport,vo2max:null,field_sources:{}};
 if(kind==='watch')return {...b,...V.writeVo2max({},48,'watch',baseDate)};
 if(kind==='unknown')return {...b,vo2max:52};
 const origin=kind==='previousEstimate'?'estimated':kind==='entered'?'entered':'lab';
 const value=kind==='equalLab'?expectedIncoming[sport]:kind==='entered'?57:kind==='previousEstimate'?50:60;
 return {...b,vo2max:value,field_sources:{vo2max:{source:origin,protocol:'synthetic_'+origin,sport,testDate:baseDate}}};
};
const cases=[];
for(const sport of ['bike','run']){
 cases.push({sport,kind:'fresh',mode:'new'});
 for(const kind of ['lab','entered','unknown','previousEstimate','equalLab','watch'])for(const mode of ['new','complete'])cases.push({sport,kind,mode});
}
async function run(candidate){
 const rows=[];
 for(const c of cases){
 const day=(c.sport==='bike'?M.makeBike():M.makeRun());
 if(candidate&&c.sport==='bike'&&day.vo2max!=null)day.field_sources={...day.field_sources,vo2max:{source:'estimated',protocol:proto.bike,sport:'bike'}};
 const base=c.kind==='fresh'?null:mkBase(c.sport,c.kind),baseBefore=JSON.stringify(base),dayBefore=JSON.stringify(day);
 const initial=base?[clone(base)]:[],stored=new Map(initial.map(s=>[s.id,s]));
 let active=base?.id??null,add=0,update=0;
 const receipt=await S.saveDaySnapshot({day,snapshots:initial,activeSnapshotId:active,mode:c.mode,
 addSnapshot:async payload=>{add++;stored.set('new',{...clone(payload),id:'new'});return {id:'new'}},
 updateSnapshot:async (id,patch)=>{update++;stored.set(id,{...stored.get(id),...clone(patch)});return true},
 setActiveSnapshot:async (id,sid)=>{assert.equal(id,'synthetic');active=sid;return true}});
 const snap=stored.get(active),read=V.readVo2max(snap),meta=snap.field_sources?.vo2max??{};
 const athlete={id:'synthetic',active_snapshot_id:active,goal:c.sport==='bike'?'IM':'Marathon',refs:{}};
 const obs=M.consumers(snap,athlete,athlete.goal,c.sport);
 const preserve=['lab','entered','unknown','equalLab'].includes(c.kind);
 const val=preserve?base.vo2max:expectedIncoming[c.sport];
 const expectedMeta=preserve?(base.field_sources.vo2max??{}):{source:'estimated',protocol:proto[c.sport],...(c.sport==='bike'?{sport:'bike'}:{})};
 const expOrigin=expectedMeta.source??null,expDate=preserve?baseDate:dayDate;
 const expectedGap=M.gap(val,athlete.goal,c.sport);
 const expBrief=expectedGap.weightedImpact>0?[{metric:'VO2max',value:val,status:expectedGap.status,target:expectedGap.target}]:[];
 const expRank=expectedGap.weightedImpact>0?['VO2max']:[];
 const isComplete=c.mode==='complete';
 const check={
 formula:day.vo2max===expectedIncoming[c.sport],
 savedValue:snap.vo2max===val,
 observedValue:read.value===val,
 provenance:read.origin===expOrigin,
 protocol:(meta.protocol??null)===(expectedMeta.protocol??null),
 modality:(meta.sport??null)===(expectedMeta.sport??null),
 date:S.testDateOf(snap,'vo2max')===expDate,
 watchPreserved:eq(snap.field_sources?.vo2max_watch??null,base?.field_sources?.vo2max_watch??null),
 effective:obs.refs.vo2max===val&&obs.refs.source==='snapshot',
 compass:obs.profile.vo2max===val,
 compassOrigin:obs.profile.vo2maxOrigin===expOrigin,
 dashboard:obs.dashboard.vo2max===val,
 planInput:obs.raw.vo2max===val,
 transport:obs.transport===val,
 dashboardGap:eq(obs.dashboardGap,expectedGap),
 planGap:eq(obs.planGap,expectedGap),
 brief:eq(obs.brief,expBrief),
 planRank:eq(obs.planRank,expRank),
 persistence:receipt.completed===isComplete&&receipt.activated&&add===(isComplete?0:1)&&update===(isComplete?1:0)&&active===(isComplete?'base':'new'),
 unchanged:baseBefore===JSON.stringify(base)&&dayBefore===JSON.stringify(day)&&(!base||isComplete||eq(stored.get('base'),base)),
 };
 rows.push({case:c,expected:{val,origin:expOrigin,date:expDate,meta:expectedMeta,gap:expectedGap,brief:expBrief},actual:{value:snap.vo2max,meta,origin:read.origin,date:S.testDateOf(snap,'vo2max'),watch:snap.field_sources?.vo2max_watch??null,...obs},check});
 }
 return rows;
}
try{
 const watch=V.writeVo2max({},48,'watch',baseDate);
 assert.equal(watch.vo2max,null);
 assert.deepEqual(V.readVo2max(watch),{value:48,origin:'watch'});
 assert.equal(E.getEffectiveRefs({id:'synthetic',active_snapshot_id:'s',refs:{}},[{...watch,id:'s',athlete_id:'synthetic',date:baseDate}]).vo2max,null);
 console.log(JSON.stringify({native:await run(false),candidate:await run(true),watchOnlyControl:true},null,2));
}finally{rmSync(tmp,{recursive:true,force:true});}
