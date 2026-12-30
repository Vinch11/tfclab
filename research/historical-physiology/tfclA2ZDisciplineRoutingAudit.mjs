import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const manifest={
  "src/lib/sportMainDeduction.ts": "b0769230d4c8bf2426d8ab44aadcbd35fbbced57",
  "src/lib/runningFocusMode.ts": "3bf6542b4b04c43570620498e1b6cc75534fc7ad",
  "src/lib/allowedSports.ts": "32c24efd04eb4cb7eaad05043987f1f616853c57",
  "src/lib/raceTypeNormalization.ts": "ac65fb62bdfd3097ed03e20b02a6bf0b9a6f3586",
  "src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "src/lib/vlamaxEffectif.ts": "b4cde88a1329893cd286d11577dcbf94f0de3c89",
  "src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "src/lib/aiBrief/briefLimiters.ts": "a4e150d7290a82ef61e12917bec98a58561c6ec2",
  "src/pages/AiBriefPage.tsx": "1ddfe9ab9b2fde501817e535e102376015958784",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/contexts/RunningFocusModeContext.tsx": "66164b50b1b704261da0dbd44f878f5240ab6bf9",
  "src/hooks/useDashboardAnalysis.ts": "da33f7cd018cf1893be202d40de351d1e98d594d"
};
const root=resolve(process.argv[2]??'.'),src={};
for(const [p,sha] of Object.entries(manifest)){const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[basename(p).replace(/\.tsx?$/,'')]=b.toString();}
const L=(n,a,b=a)=>src[n].split('\n').slice(a-1,b).join('\n');
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z16-'));
const write=(n,s)=>writeFileSync(join(tmp,n+'.mjs'),stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+basename(p).replace(/\.(mjs|ts)$/,'')+'.mjs"'));
for(const n of ['sportMainDeduction','runningFocusMode','allowedSports','raceTypeNormalization','vlamaxTargets','ambitionLevel','normalizeObjectiveKey','prescriptionDiscipline','repairSportingEquivalence','limiterPrescription'])write(n,src[n]);
write('physiologicalTargets',src.physiologicalTargets.replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }')); // remove TS type-only binding for Node
assert.match(src.RunningFocusModeContext,/return getRunningFocusModeState\(objectif\)/);
assert.match(src.RunningFocusModeContext,/isRunningOnly: state.isActive/);
assert.match(src.useDashboardAnalysis,/athlete, snapshots, tests, checkins, isRunningOnly,/);
assert.match(src.briefLimiters,/computeDiagnostic\(buildAthleteDiagnosticInput\(\{ \.\.\.src, objective,/);
assert.match(src.AiBriefPage,/briefLimiters\(\{ athlete, snapshots: athleteSnapshots,/);
assert.match(src.AITrainingPlanPage,/const diagnosticInput: DiagnosticInput = buildAthleteDiagnosticInput\(/);
assert.match(src.AITrainingPlanPage,/return computeDiagnostic\(diagnosticInput\)/);
assert.match(src.vlamaxEffectif,/const sport: SportContext = sportOverride\s*\?\?/);
assert.match(src.computeDiagnostic,/sportFocus: input.sportFocus,/);
assert.match(src.computeDiagnostic,/vlamax: vlamax.value,/);
assert.match(src.computeDiagnostic,/fieldHold: input.fieldHold,/);
assert.match(src.computeDiagnostic,/fatmax: input.fatmax,/);
const nativeSelector=L('athleteDiagnosticInput',69,77);
const candidateSelector='const sportFocus = isRunningFocusModeActive(obj) ? "run" : "bike";';
const planFn=(candidate)=>`
export function plan(obj,activeSnap){
const athlete={id:'synthetic',active_snapshot_id:'s'},athleteTests=[],athleteSnapshots=[activeSnap],refs={vo2max:50,weightKg:70,ftp:activeSnap.ftp};
${candidate?candidateSelector:nativeSelector}
${L('athleteDiagnosticInput',83,90)}
const picked=returnPrecomputed({vlamaxEffectifPrecomputed});
return { ${L('athleteDiagnosticInput',120).replace('new Date().toISOString().slice(0,10)','"2026-12-29"')}
${L('athleteDiagnosticInput',128)}
${L('athleteDiagnosticInput',166)}
picked};
}`;
write('routes',`
import {getRunningFocusModeState,isRunningFocusModeActive} from './runningFocusMode.mjs';
import {deduceSportMainFromGoal,resolveCompassSportFocus} from './sportMainDeduction.mjs';
import {isRunningOnlyPrescription} from './limiterPrescription.mjs';
import {normalizeObjective,getTargetsForAmbition} from './physiologicalTargets.mjs';
// Pure modality trace adapters; not the VLamax/FatMax/fieldHold estimators.
const mapSnapshotToV2=x=>x;
const computeVLamaxEffectif=({sportOverride,snapshots})=>({sport:sportOverride,value:sportOverride==='cap'?snapshots[0].cap:snapshots[0].bike,source:'sentinel'});
const fieldHoldBounds=(tests,id,sport,reference)=>({sport,reference});
const estimateProfileFatMaxPctFTP=(value,...args)=>({value,args});
function returnPrecomputed(input){${L('computeDiagnostic',195,197)} throw Error("not precomputed");}
${planFn(false)}
${planFn(true).replace('function plan(', 'function candidate(')}
export function dashboard(goal,snapshot){
const athlete={id:'synthetic',goal},tests=[],snapshots=[snapshot],raceRecordsForVlamax=null;
const isRunningOnly=getRunningFocusModeState(goal).isActive;
${L('dashboardAnalysis',49,57)}
const vlamax=vlamaxEffectif;
return { ${L('dashboardAnalysis',105).replace('new Date().toISOString().slice(0,10)','"2026-12-29"')}
${L('dashboardAnalysis',113)}
${L('dashboardAnalysis',153)}
picked:returnPrecomputed({vlamaxEffectifPrecomputed:vlamaxEffectif}),
compass:{${L('dashboardAnalysis',223,224)}},
${L('dashboardAnalysis',206,209).replace('vlamaxRunReference:','runReference:')}
};
}
export function expression(sportFocus,objectif){
const input={sportFocus,objectif,vma:16,ftpKg:250/70,age:40,ambition:'age_group'};
${L('unifiedLimiterDetection',604,605)}
${L('unifiedLimiterDetection',615,617)}
// Native branches only; numeric adjustment/weight are identity adapters, not assessed.
const adjustPerformanceTarget=x=>x,weights={aerobic:1};
${L('unifiedLimiterDetection',619,660)}
return {metric:gapAnalysis[0]?.metric??null,hasVmaTarget};
}
`);
const M=await import(pathToFileURL(join(tmp,'routes.mjs')).href);
const goals=['IM','703','Marathon','Semi','10K','StartToRun','TrailShort','TrailMountain','TrailUltra'];
assert.deepEqual([...L('AITrainingPlanPage',140,150).matchAll(/value: "([^"]+)"/g)].map(m=>m[1]),goals);
const cases=goals.flatMap((goal,i)=>['run','bike','tri',null].map(sport=>({goal,sport,bike:.32,cap:.61,run:i>=2,kind:'both'})));
for(const goal of ['IM','703','Marathon'])for(const kind of ['opposite','none']){const run=goal==='Marathon';cases.push({goal,sport:run?'bike':'run',bike:kind==='opposite'&&run?.32:null,cap:kind==='opposite'&&!run?.61:null,run,kind});}
function run(candidate){
return cases.map(c=>{
const snapshot={id:'s',sport_main:c.sport,bike:c.bike,cap:c.cap,ftp:250,pace_threshold_sec_per_km:250,vo2max:50,weight_kg:70};
const before=JSON.stringify(snapshot);
const d=M.dashboard(c.goal,snapshot),p=(candidate?M.candidate:M.plan)(c.goal,snapshot),dr=M.expression(d.sportFocus,c.goal),pr=M.expression(p.sportFocus,c.goal);
const focus=c.run?'run':'bike',modality=c.run?'cap':'velo',value=c.run?c.cap:c.bike;
const expectedExpression=c.run?(dr.hasVmaTarget?'VMA':null):'FTP/kg';
// Only source modality and branch invocation are tested, not numerical FatMax or field hold.
const check={dashboardFocus:d.sportFocus===focus,planFocus:p.sportFocus===focus,dashboardSelection:d.picked.sport===modality&&d.picked.value===value,planSelection:p.picked.sport===modality&&p.picked.value===value,dashHold:d.fieldHold.sport===focus&&d.fieldHold.reference===250,planHold:p.fieldHold.sport===focus&&p.fieldHold.reference===250,dashFatmax:c.run?d.fatmax===null:d.fatmax?.value===value,planFatmax:c.run?p.fatmax===null:p.fatmax?.value===value,dashExpression:dr.metric===expectedExpression,planExpression:pr.metric===expectedExpression,agreement:JSON.stringify([d.sportFocus,d.picked,d.fieldHold,d.fatmax,dr.metric])===JSON.stringify([p.sportFocus,p.picked,p.fieldHold,p.fatmax,pr.metric]),compass:d.compass.sportFocus===(c.run?'run':'triathlon'),capReference:d.runReference.sport==='cap'&&d.runReference.value===c.cap,unchanged:JSON.stringify(snapshot)===before};
return {case:c,d,p,dr,pr,check};});
}
try{console.log(JSON.stringify({native:run(false),candidate:run(true)},null,2));}finally{rmSync(tmp,{recursive:true,force:true});}
