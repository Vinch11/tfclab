/** Research only, native local replay. Node >=24. No network or file writes. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, realpathSync} from 'node:fs';
import {join, resolve, dirname, relative} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {registerHooks, stripTypeScriptTypes} from 'node:module';
const root = realpathSync(process.argv[2] ?? '.');
const reviewPath=join(root,'research/historical-physiology/gIndexLegacyAmbitionReview.mjs');
const reviewBytes=readFileSync(reviewPath);
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
assert.equal(blob(reviewBytes),'b60e333cee353a7aee1dcbd786abc10b8b46b985','review source changed');
const {makeHistoricalReview}=await import(pathToFileURL(reviewPath));
const manifest = {
  "src/lib/vlamaxEffectif.ts": "96f93c5ac724978434ef3255e139617fd8a6d887",
  "src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "src/lib/vlamaxEvidence.ts": "80908d16009d10a19d827194d5c8e2c19df9420e",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/v2/vlamaxV2Engine.ts": "4262694b16929c8d758c4be0e8a7aca37762a5b7",
  "src/lib/v2/vlamaxBikeV2Enhanced.ts": "0127f08527eae65784d56f64e36577c6cd35d588",
  "src/lib/reference/clusterSelector.ts": "3351537410c83540c9b14b0344466f23dbe60069",
  "src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "src/lib/v2/criticalPowerModel.ts": "51338634dbb8e51b7d2510111f6c8c72ea94e77d",
  "src/lib/v2/vlamaxRunV2Enhanced.ts": "38e70cf2f30fe054cffd651abe3fde33dcbdf3c2",
  "src/lib/v2/vlamaxCapEstimator.ts": "30ff208dbac01372914ccc4676bb0048450d3a21",
  "src/lib/scoreEnvelope.ts": "9b4e6b21fcfb835927f3e55be1f9059cd75a8d09",
  "src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3"
};
const files = new Map();
for (const [path, expected] of Object.entries(manifest)) {
  const b = readFileSync(join(root,path));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),expected,path);
  files.set(path,b.toString('utf8'));
}
// The native Vite/TS build erases these imports. Mark their type-only nature for Node;
// no executable statements, coefficients or algorithms changed.
const typeOnly = {
  'src/lib/vlamaxEffectif.ts':['VLamaxV2Result','VLamaxV2Source','VLamaxV2Input','SportContext','CalibrationLogEntry','ScoreEnvelope','ScoreSource'],
  'src/lib/v2/vlamaxBikeV2Enhanced.ts':['ClusterSelectionEnvelope'],
  'src/lib/physiologicalTargets.ts':['AmbitionLevel'],
};
const hooks = registerHooks({
  resolve(spec, ctx, next) {
    if (ctx.parentURL?.startsWith(pathToFileURL(root+'/').href) && (spec.startsWith('.') || spec.startsWith('@/'))) {
      const p=spec.startsWith('@/') ? join(root,'src',spec.slice(2)) : resolve(dirname(fileURLToPath(ctx.parentURL)),spec);
      const path=relative(root,p.endsWith('.ts') ? p : p+'.ts');
      assert(files.has(path),'unverified dependency '+path);
      return {url:pathToFileURL(join(root,path)).href,shortCircuit:true};
    }
    return next(spec,ctx);
  },
  load(url,ctx,next) {
    if (url.startsWith(pathToFileURL(root+'/').href)) {
      const p=relative(root,fileURLToPath(url));
      assert(files.has(p),'unverified file '+p);
      const source=files.get(p).replace(/(import\s*\{)([^}]*)(\}\s*from\s*["'][^"']+["'])/g,
        (_,a,b,c)=>a+b.split(',').map(s=>typeOnly[p]?.includes(s.trim())?s.replace(s.trim(),'type '+s.trim()):s).join(',')+c);
      return {format:'module',source:stripTypeScriptTypes(source,{mode:'transform'}),shortCircuit:true};
    }
    return next(url,ctx);
  }
});


let compute,bike,historical,validDate;
try {
  ({computeVLamaxEffectif:compute}=await import(pathToFileURL(join(root,'src/lib/vlamaxEffectif.ts'))));
  ({computeVLamaxBikeV2Enhanced:bike}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxBikeV2Enhanced.ts'))));
  ({validTestDate:validDate}=await import(pathToFileURL(join(root,'src/lib/testMeasurementReview.ts'))));
  historical=await makeHistoricalReview(root);
} finally {hooks.deregister();}
const LOCK=Object.freeze({researchOnly:true,scientificAdmission:false,diagnosticPermission:false,limiterPermission:false,planPermission:false,externalAiExportPermission:false});
const SPECS=Object.freeze({
  cap:{vma:['km/h','vma_test',true],pace_threshold_sec_per_km:['s/km','running_threshold_pace',true],sprint_15s_distance:['m','maximal_running_sprint_15s',false],weight_kg:['kg','body_mass',false]},
  velo:{ftp:['W','ftp_assessed',true],p30s_w:['W','maximal_cycling_30s_mean',true],p60s_w:['W','maximal_cycling_60s_mean',true],map5min_w:['W','maximal_cycling_5min_mean',true],pmax_5s:['W','maximal_cycling_5s_mean',false],weight_kg:['kg','body_mass',false]},
});
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys)=>obj(x)&&Object.keys(x).every(k=>keys.includes(k));
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&validDate(d);
const allowedSource='declared_local_observation_not_verified';
function refusal(reason){return {...LOCK,status:'indeterminate',reason,profile:null,comparison:null,provenanceStatus:allowedSource};}
function prepare(input){
  if(!exact(input,['sport','asOf','snapshotDate','availableThrough','metrics','context']))return {reason:'invalid_input_fields'};
  const {sport,asOf,snapshotDate,availableThrough,metrics}=input;
  if(typeof sport!=='string'||!Object.hasOwn(SPECS,sport)||!date(asOf)||!date(snapshotDate)||!date(availableThrough)||snapshotDate>availableThrough||availableThrough>=asOf)
    return {reason:'invalid_sport_or_snapshot_dates'};
  const specs=SPECS[sport];
  if(!exact(metrics,Object.keys(specs)))return {reason:'unknown_metric'};
  const vals={};
  for(const [key,[unit,protocol,required]] of Object.entries(specs)){
    if(!Object.hasOwn(metrics,key)){if(required)return {reason:'missing_required_metric'};continue;}
    const m=metrics[key];
    if(!exact(m,['value','unit','protocol','observedDate','availableDate'])||!finite(m.value)||m.value<=0||m.unit!==unit||m.protocol!==protocol||
      !date(m.observedDate)||!date(m.availableDate)||m.observedDate!==snapshotDate||m.availableDate<m.observedDate||m.availableDate>availableThrough)
      return {reason:'invalid_metric_value_unit_protocol_or_date'};
    vals[key]=m.value;
  }
  const orderProblem=valueOrderProblem(sport,vals);
  if(orderProblem)return {reason:orderProblem};
  return {sport,asOf,vals,snapshot:nativeSnapshot(sport,vals,snapshotDate,availableThrough)};
}
function valueOrderProblem(sport,vals){
  if(sport==='cap'&&3600/vals.pace_threshold_sec_per_km>vals.vma)return 'threshold_faster_than_vma';
  if(sport==='velo'&&!(vals.p30s_w>=vals.p60s_w&&vals.p60s_w>=vals.map5min_w&&vals.map5min_w>vals.ftp&&
     (!Object.hasOwn(vals,'pmax_5s')||vals.pmax_5s>=vals.p30s_w)))return 'inconsistent_power_order';
  return null;
}
function nativeSnapshot(sport,vals,scenarioDate,availableThrough){
  return {...vals,id:'local',athlete_id:'local',date:scenarioDate,created_at:availableThrough,sport_main:sport==='cap'?'run':'bike'};
}
const bounds={cap:{lo:0.20,hi:0.90},velo:{lo:0.20,hi:1.05}};
const rangeOK=(r,x,sport)=>r&&finite(r.low)&&finite(r.high)&&finite(x)&&r.low<=x&&x<=r.high&&r.low>=bounds[sport].lo&&r.high<=bounds[sport].hi;
const same=(a,b)=>Math.abs(a-b)<=1e-9;
function nativeEvidenceLoss(a, vals) {
  const c=a.components;
  if(!c||![c.r30,c.r60,c.rfm].every(x=>finite(x)&&x>0))return 'native_required_power_evidence_discarded';
  if(Object.hasOwn(vals,'pmax_5s')&&!(finite(c.r_pmax)&&c.r_pmax>0))return 'native_optional_sprint_evidence_discarded';
  if(c.cpResult?.dataQuality==='implausible')return 'native_short_efforts_suppressed';
  return null;
}
function computeNativePrepared(clean){
  const {sport,asOf,snapshot,vals}=clean;
  const w=compute({athleteId:'local',sportOverride:sport,asOf,objectif:'',snapshots:[snapshot],tests:[],previousEffective:null,raceRecords:null,activeSnapshotId:null});
  const v=w.v2;
  if(w.source!=='estimated'||v.source!=='estimation'||v.isLocked!==false||v.variationWarning!==false||v.sport!==sport||
     !same(w.value,v.effective)||!rangeOK(v.range,v.effective,sport))return {reason:'native_result_inadmissible'};
  let upstream=null;
  const downstream={...v.range};
  if(sport==='velo'){
    const a=bike({...vals,objectif:'',protocol_quality:3});
    const loss=nativeEvidenceLoss(a,vals);
    if(loss)return {reason:loss};
    upstream={low:a.rangeMin,high:a.rangeMax};
    if(a.formula==='insufficient'||w.details?.protocol!==a.formulaLabel||!finite(a.value)||!same(a.value,v.effective)||!rangeOK(upstream,v.effective,sport))
      return {reason:'native_upstream_mismatch'};
  } else if(!w.details?.protocol?.startsWith('CAP unifié — ')) return {reason:'unsupported_native_branch'};
  const envelope=upstream?{low:Math.min(upstream.low,downstream.low),high:Math.max(upstream.high,downstream.high)}:downstream;
  return {v,upstream,downstream,envelope};
}
function replay(input) {
  const clean=prepare(input);
  if(clean.reason)return refusal(clean.reason);
  const {sport}=clean;
  const native=computeNativePrepared(clean);
  if(native.reason)return refusal(native.reason);
  const {v,upstream,downstream,envelope}=native;
  const ctx=exact(input.context,['objective','ambition','chronoSeconds'])?input.context:null;
  // Do not accept free text, infer ambition, or pass context to the profile calculation.
  const c=ctx&&typeof ctx.objective==='string'&&typeof ctx.ambition==='string'?{sport,objective:ctx.objective,ambition:ctx.ambition}:null;
  const r=historical.review({...v,range:envelope},c);
  if(!r.profile.valid)return refusal(r.reason);
  return {...LOCK,status:'experimental_arithmetic_only',reason:r.reason,provenanceStatus:allowedSource,
    nativeRevision:'6921987fd14c43aa63943d45745623b30e43af8e',verifiedNativeBlobs:files.size,
    profile:r.profile,originalHeuristicRanges:{upstream,downstream},nativePath:sport==='cap'?'C0':'C1',
    comparison:r.comparison,chronoSecondsDeclared:ctx&&finite(ctx.chronoSeconds)&&ctx.chronoSeconds>0?ctx.chronoSeconds:null,
    chronoUsed:false,validatedDesiredZone:null,testingDecision:null};
}

// Explicit separate R&D mode: the internal snapshot date is a scenario, NOT an
// observation date. The local manifest keeps the true dates for every input.
const declaredRef=x=>typeof x==='string'&&x.trim().length>0;
function prepareMultiday(input){
  if(!exact(input,['sport','asOf','availableThrough','batteryRef','metrics']))return {reason:'invalid_multiday_fields'};
  const {sport,asOf,availableThrough,batteryRef,metrics}=input;
  if(typeof sport!=='string'||!Object.hasOwn(SPECS,sport)||!date(asOf)||!date(availableThrough)||availableThrough>=asOf)
    return {reason:'invalid_sport_or_cutoff'};
  if(!declaredRef(batteryRef))return {reason:'missing_battery_reference'};
  const specs=SPECS[sport];
  if(!exact(metrics,Object.keys(specs)))return {reason:'unknown_metric'};
  const vals={},retainedDates={};
  for(const [key,[unit,protocol,required]] of Object.entries(specs)){
    if(!Object.hasOwn(metrics,key)){if(required)return {reason:'missing_required_metric'};continue;}
    const m=metrics[key];
    if(!exact(m,['value','unit','protocol','observedDate','availableDate','batteryRef','sourceRef'])||!finite(m.value)||m.value<=0||m.unit!==unit||m.protocol!==protocol||
      !date(m.observedDate)||!date(m.availableDate)||m.availableDate<m.observedDate||m.availableDate>availableThrough)
      return {reason:'invalid_metric_value_unit_protocol_or_date'};
    if(m.batteryRef!==batteryRef||!declaredRef(m.sourceRef))return {reason:'battery_mismatch_or_missing_source'};
    vals[key]=m.value;
    retainedDates[key]={observedDate:m.observedDate,availableDate:m.availableDate};
  }
  const orderProblem=valueOrderProblem(sport,vals);
  if(orderProblem)return {reason:orderProblem};
  const dates=[...new Set(Object.values(retainedDates).map(m=>m.observedDate))].sort();
  if(dates.length<2)return {reason:'use_single_date_replay'};
  return {sport,asOf,availableThrough,vals,retainedDates,dates};
}
const multidayLock={...LOCK,profile:null,comparison:null,validatedDesiredZone:null,testingDecision:null,rangeIsCalibrated:false,
  provenanceStatus:'declared_multiday_battery_not_verified',temporalCompatibilityAdmitted:false,physiologicalCategoryAdmitted:false};
function multidayAudit(input){
  const clean=prepareMultiday(input);
  if(clean.reason)return {...multidayLock,status:'indeterminate',reason:clean.reason,scenarios:null};
  const {sport,asOf,availableThrough,vals,retainedDates,dates}=clean;
  const scenarios=[];
  for(const scenarioDate of dates){
    const native=computeNativePrepared({sport,asOf,vals,snapshot:nativeSnapshot(sport,vals,scenarioDate,availableThrough)});
    if(native.reason)return {...multidayLock,status:'indeterminate',reason:native.reason,retainedDates,scenarioDate,scenarios:null};
    scenarios.push({scenarioDate,point:native.v.effective,heuristicRange:[native.envelope.low,native.envelope.high]});
  }
  const points=scenarios.map(x=>x.point);
  return {...multidayLock,status:'experimental_snapshot_date_sensitivity_only',reason:'temporal_equivalence_not_validated',
    nativeRevision:'6921987fd14c43aa63943d45745623b30e43af8e',verifiedNativeBlobs:files.size,nativePath:sport==='cap'?'C0':'C1',
    asOf,availableThrough,retainedDates,scenarios,pointSpread:Math.max(...points)-Math.min(...points)};
}
function multidaySelfTest(){
  const dates=['2026-05-01','2026-05-02','2026-05-03','2026-05-04'],availableThrough='2026-05-05',asOf='2026-06-01',batteryRef='fixture-batch';
  const make=(sport,values)=>({sport,asOf,availableThrough,batteryRef,metrics:Object.fromEntries(values.map(([key,value,d],i)=>{
    const [unit,protocol]=SPECS[sport][key];return [key,{value,unit,protocol,observedDate:dates[d],availableDate:dates[d],batteryRef,sourceRef:'fixture-source-'+i}];
  }))});
  const cap=make('cap',[['vma',18,0],['pace_threshold_sec_per_km',245,3],['sprint_15s_distance',100,1]]);
  const bike=make('velo',[['ftp',240,0],['p30s_w',650,1],['p60s_w',450,2],['map5min_w',290,3],['pmax_5s',900,1]]);
  const loss=make('velo',[['ftp',240,0],['p30s_w',510,1],['p60s_w',380,2],['map5min_w',310,3],['pmax_5s',900,1]]);
  let assertions=0;const check=fn=>{fn();assertions++;};
  const lock=(r)=>{for(const [k,v] of Object.entries(multidayLock))check(()=>assert.deepEqual(r[k],v));};
  const summary=[];
  for(const x of [cap,bike]){
    const r=multidayAudit(x);
    check(()=>assert.equal(r.status,'experimental_snapshot_date_sensitivity_only'));
    check(()=>assert.equal(r.scenarios.length,new Set(Object.values(x.metrics).map(m=>m.observedDate)).size));
    check(()=>assert.deepEqual(r.retainedDates,Object.fromEntries(Object.entries(x.metrics).map(([k,m])=>[k,{observedDate:m.observedDate,availableDate:m.availableDate}]))));
    check(()=>assert.deepEqual(r,multidayAudit(x)));
    check(()=>assert.equal(JSON.stringify(r).includes('fixture-source-'),false));check(()=>assert.equal(JSON.stringify(r).includes(batteryRef),false));
    lock(r);
    const prior={sport:x.sport,asOf,snapshotDate:dates[0],availableThrough,metrics:Object.fromEntries(Object.entries(x.metrics).map(([k,{batteryRef,sourceRef,...rest}])=>[k,rest]))};
    check(()=>assert.equal(replay(prior).status,'indeterminate'));
    check(()=>assert.equal(replay(prior).reason,'invalid_metric_value_unit_protocol_or_date'));
    summary.push({sport:x.sport,prior:replay(prior).reason,scenarios:r.scenarios,pointSpread:r.pointSpread});
  }
  const rejected=multidayAudit(loss);
  check(()=>assert.equal(rejected.status,'indeterminate'));check(()=>assert.equal(rejected.reason,'native_short_efforts_suppressed'));check(()=>assert.equal(rejected.scenarios,null));lock(rejected);
  const change=(x,key,patch)=>({...x,metrics:{...x.metrics,[key]:{...x.metrics[key],...patch}}});
  const noVma={...cap,metrics:{...cap.metrics}};delete noVma.metrics.vma;
  const allSame={...cap,metrics:Object.fromEntries(Object.entries(cap.metrics).map(([k,m])=>[k,{...m,observedDate:dates[0],availableDate:dates[0]}]))};
  const bad=[
    [change(cap,'vma',{observedDate:'2026-06-02',availableDate:'2026-06-02'}),'invalid_metric_value_unit_protocol_or_date'],
    [change(cap,'vma',{availableDate:'2026-05-06'}),'invalid_metric_value_unit_protocol_or_date'],
    [change(cap,'vma',{observedDate:'2026-02-31'}),'invalid_metric_value_unit_protocol_or_date'],
    [change(cap,'vma',{availableDate:'2026-04-30'}),'invalid_metric_value_unit_protocol_or_date'],
    [change(cap,'vma',{unit:'m/s'}),'invalid_metric_value_unit_protocol_or_date'],
    [change(cap,'vma',{protocol:'cs'}),'invalid_metric_value_unit_protocol_or_date'],
    [noVma,'missing_required_metric'],
    [{...cap,batteryRef:''},'missing_battery_reference'],
    [change(cap,'vma',{sourceRef:''}),'battery_mismatch_or_missing_source'],
    [change(cap,'vma',{batteryRef:'different'}),'battery_mismatch_or_missing_source'],
    [allSame,'use_single_date_replay'],
    [{...cap,context:{objective:'semi'}},'invalid_multiday_fields'],
    [{...cap,availableThrough:asOf},'invalid_sport_or_cutoff'],
    [change(bike,'map5min_w',{protocol:'pma_ramp'}),'invalid_metric_value_unit_protocol_or_date']
  ];
  for(const [x,reason] of bad){const r=multidayAudit(x);check(()=>assert.equal(r.status,'indeterminate'));check(()=>assert.equal(r.reason,reason));check(()=>assert.equal(r.scenarios,null));lock(r);}
  return {kind:'synthetic_protection_only',individualEvidenceN:0,assertions,inputsRejected:bad.length+1,summary,nativeLoss:rejected.reason};
}

function selfTest(){
  const stamp='2026-05-01',cut='2026-06-01';
  function input(sport,values,context){
    return {sport,asOf:cut,snapshotDate:stamp,availableThrough:stamp,metrics:Object.fromEntries(Object.entries(values).map(([k,value])=>{
      const [unit,protocol]=SPECS[sport][k];return [k,{value,unit,protocol,observedDate:stamp,availableDate:stamp}];
    })),context};
  }
  const cap=input('cap',{vma:18,pace_threshold_sec_per_km:245,sprint_15s_distance:100},{objective:'semi',ambition:'finisher',chronoSeconds:5400});
  const velo=input('velo',{ftp:240,p30s_w:510,p60s_w:380,map5min_w:310,pmax_5s:900,weight_kg:70},{objective:'im',ambition:'finisher'});
  let n=0;
  const check=(fn)=>{fn();n++;};
  const both=[cap,velo],results=[];
  for(const x of both){
    const r=replay(x);
    if(x.sport==='velo'){
      check(()=>assert.equal(r.status,'indeterminate'));
      check(()=>assert.equal(r.reason,'native_short_efforts_suppressed'));
      check(()=>assert.equal(r.profile,null));
      check(()=>assert.equal(r.comparison,null));
      for(const context of [{...x.context,ambition:'elite'},{...x.context,chronoSeconds:9999},undefined])
        check(()=>assert.deepEqual(r,replay({...x,context})));
      results.push({sport:x.sport,status:r.status,reason:r.reason});
      continue;
    }
    check(()=>assert.equal(r.status,'experimental_arithmetic_only'));
    check(()=>assert.ok(r.comparison));
    check(()=>assert.equal(r.profile.physiologicalCategoryAdmitted,false));
    check(()=>assert.deepEqual(r,replay(x)));
    const ctrl=prepare(x);
    const original=compute({athleteId:'local',sportOverride:ctrl.sport,asOf:ctrl.asOf,objectif:'',snapshots:[ctrl.snapshot],tests:[],previousEffective:null});
    check(()=>assert.equal(r.profile.effective,original.value));
    for(const context of [{...x.context,ambition:'elite'},{...x.context,chronoSeconds:9999},{objective:x.context.objective,chronoSeconds:9999},undefined]){
      const other=replay({...x,context});check(()=>assert.deepEqual(r.profile,other.profile));
      check(()=>assert.equal(other.chronoUsed,false));
      if(!context?.ambition)check(()=>assert.equal(other.comparison,null));
    }
    results.push({sport:x.sport,path:r.nativePath,profile:r.profile,comparison:r.comparison,ranges:r.originalHeuristicRanges});
  }
  // Previous focused composition case: loss of evidence now takes priority over range composition.
  // Choose prior audit profile #1 (no new grid search), age 1, quality fixed 3.
  const focused=input('velo',{ftp:240,p30s_w:336,p60s_w:288,map5min_w:280,pmax_5s:720,weight_kg:70},{objective:'703',ambition:'elite'});
  focused.asOf='2026-05-02';
  const f=replay(focused);
  // The old compositional arithmetic test is retained via the pinned old reader.
  // Its focused case must no longer expose a profile after evidence suppression.
  check(()=>assert.equal(f.status,'indeterminate'));
  check(()=>assert.equal(f.reason,'native_short_efforts_suppressed'));
  check(()=>assert.equal(f.profile,null));
  check(()=>assert.equal(f.comparison,null));
  function patchMetric(base,key,patch){return {...base,metrics:{...base.metrics,[key]:{...base.metrics[key],...patch}}};}
  const bad=[
    {...cap,asOf:stamp},{...cap,asOf:'2026-04-30'}, {...cap,availableThrough:'2026-04-30'},
    patchMetric(cap,'vma',{availableDate:'2026-05-31'}),patchMetric(cap,'vma',{protocol:'cs'}),
    patchMetric(cap,'vma',{unit:'m/s'}),{...cap,rawValue:0.8},{...cap,metrics:{...cap.metrics,vlamax:{value:0.8}}},
    {...cap,metrics:{...cap.metrics,vma:undefined}},patchMetric(cap,'pace_threshold_sec_per_km',{value:120}),
    patchMetric(velo,'p60s_w',{value:900}),patchMetric(velo,'map5min_w',{protocol:'pma_ramp'}),
    patchMetric(cap,'vma',{observedDate:'2026-04-30'}),patchMetric(cap,'vma',{availableDate:'2026-04-30'}),
    {...velo,sport:'natation'}, {...cap,previousEffective:0.5}
  ];
  for(const x of bad){const r=replay(x);check(()=>assert.equal(r.status,'indeterminate'));check(()=>assert.equal(r.profile,null));check(()=>assert.equal(r.comparison,null));}
  for(const x of [...both,...bad,focused]){const r=replay(x);check(()=>{for(const [key,value] of Object.entries(LOCK))assert.equal(r[key],value);});}
  return {kind:'synthetic_protection_only',individualEvidenceN:0,assertions:n,refusals:bad.length,results,focused:{status:f.status,reason:f.reason,profile:f.profile,comparison:f.comparison}};
}
function retentionAudit(oldPath){
  assert.equal(blob(readFileSync(oldPath)),'34710b9fdc6a6593b8a78142f1d5f736df98b281','prior reader changed');
  const stamp='2026-05-01',cut='2026-06-01',base={ftp:240,weight_kg:70};
  const cases=[
    ['A_limit',{p30s_w:510,p60s_w:400,map5min_w:360,pmax_5s:900}],
    ['A_above',{p30s_w:510,p60s_w:400,map5min_w:361,pmax_5s:900}],
    ['B_limit',{p30s_w:510,p60s_w:380,map5min_w:310,pmax_5s:960}],
    ['B_above',{p30s_w:510,p60s_w:380,map5min_w:310,pmax_5s:961}],
    ['C_focus',{p30s_w:336,p60s_w:288,map5min_w:280,pmax_5s:720}],
    ['D_nominal',{p30s_w:510,p60s_w:380,map5min_w:310,pmax_5s:900}],
    ['D_absent_optional',{p30s_w:510,p60s_w:380,map5min_w:310}],
    ['E_exact_CP',{p30s_w:650,p60s_w:450,map5min_w:290,pmax_5s:900}],
    ['E_exact_CP_no_optional',{p30s_w:650,p60s_w:450,map5min_w:290}],
  ];
  const out=[];
  let checks=0;
  const check=fn=>{fn();checks++;};
  for(const [id,powers] of cases){
    const vals={...base,...powers};
    const input={sport:'velo',asOf:cut,snapshotDate:stamp,availableThrough:stamp,
      metrics:Object.fromEntries(Object.entries(vals).map(([k,value])=>{
        const [unit,protocol]=SPECS.velo[k];return [k,{value,unit,protocol,observedDate:stamp,availableDate:stamp}];
      })),context:{objective:'703',ambition:'elite'}};
    const native=bike({...vals,objectif:'',protocol_quality:3}),c=native.components;
    const run=spawnSync(process.execPath,[oldPath,root],{encoding:'utf8',input:JSON.stringify(input)});
    check(()=>assert.equal(run.status,0,run.stderr));
    const prior=JSON.parse(run.stdout), next=replay(input);
    if(id==='A_limit')check(()=>assert.ok(finite(c.rfm)&&c.rfm>0));
    if(id==='A_above')check(()=>assert.equal(c.rfm,null));
    if(id==='B_limit')check(()=>assert.ok(finite(c.r_pmax)&&c.r_pmax>0));
    if(id==='B_above')check(()=>assert.equal(c.r_pmax,null));
    if(id.startsWith('E_')){
      check(()=>assert.equal(c.cpResult.cp,250));
      check(()=>assert.equal(c.cpResult.wprimeKJ,12));
      check(()=>assert.equal(c.cpResult.dataQuality,'good'));
      check(()=>assert.equal(prior.status,'experimental_arithmetic_only'));
      check(()=>assert.equal(next.status,'experimental_arithmetic_only'));
    }
    const loss=!(c&&c.r30>0&&c.r60>0&&c.rfm>0)?'native_required_power_evidence_discarded':
      Object.hasOwn(vals,'pmax_5s')&&!(c.r_pmax>0)?'native_optional_sprint_evidence_discarded':
      c.cpResult?.dataQuality==='implausible'?'native_short_efforts_suppressed':null;
    if(loss){
      check(()=>assert.equal(next.status,'indeterminate'));
      check(()=>assert.equal(next.reason,loss));
      check(()=>assert.equal(next.profile,null));
      check(()=>assert.equal(next.comparison,null));
      check(()=>assert.equal(next.testingDecision??null,null));
    } else check(()=>assert.deepEqual(next,prior));
    check(()=>assert.deepEqual(next,replay(input)));
    check(()=>{for(const [k,v] of Object.entries(LOCK))assert.equal(next[k],v);});
    out.push({id,formula:native.formula,ratios:{r30:c?.r30,r60:c?.r60,rfm:c?.rfm,r_pmax:c?.r_pmax},
      cp:c?.cpResult?.dataQuality??null,cpWatts:c?.cpResult?.cp??null,wprimeKJ:c?.cpResult?.wprimeKJ??null,diagnosticCodes:c?.cpResult?.diagnostics?.map(d=>d.code)??[],warnings:native.warnings,
      prior:{status:prior.status,reason:prior.reason,point:prior.profile?.effective??null,range:prior.profile?.heuristicRange??null,category:prior.profile?.category??null},
      next:{status:next.status,reason:next.reason,category:next.profile?.category??null,comparison:next.comparison!==null}});
  }
  const cap={sport:'cap',asOf:cut,snapshotDate:stamp,availableThrough:stamp,
    metrics:Object.fromEntries(Object.entries({vma:18,pace_threshold_sec_per_km:245,sprint_15s_distance:100}).map(([k,value])=>{
      const [unit,protocol]=SPECS.cap[k];return [k,{value,unit,protocol,observedDate:stamp,availableDate:stamp}];
    })),context:{objective:'semi',ambition:'finisher',chronoSeconds:5400}};
  const capOld=spawnSync(process.execPath,[oldPath,root],{encoding:'utf8',input:JSON.stringify(cap)});
  check(()=>assert.equal(capOld.status,0,capOld.stderr));
  check(()=>assert.equal(replay(cap).status,'experimental_arithmetic_only'));
  check(()=>assert.deepEqual(replay(cap),JSON.parse(capOld.stdout)));
  const oldSelf=spawnSync(process.execPath,[oldPath,root,'--self-test'],{encoding:'utf8'});
  check(()=>assert.equal(oldSelf.status,0,oldSelf.stderr));
  const baseline=JSON.parse(oldSelf.stdout);
  check(()=>assert.equal(baseline.assertions,103));
  return {kind:'synthetic_protection_only',individualEvidenceN:0,checks,lossCases:out.filter(x=>x.next.reason.startsWith('native_')&&x.next.status==='indeterminate').length,
    unchangedCap:true,oldSelfTestAssertions:baseline.assertions,oldFocused:baseline.focused,rows:out};
}
if(process.argv[3]==='--retention-audit')console.log(JSON.stringify(retentionAudit(process.argv[4]),null,2));
else if(process.argv[3]==='--self-test')console.log(JSON.stringify(selfTest(),null,2));
else if(process.argv[3]==='--multiday-self-test')console.log(JSON.stringify(multidaySelfTest(),null,2));
else {
  const multiday=process.argv[3]==='--multiday-audit';
  let payload;try{payload=JSON.parse(readFileSync(0,'utf8'));}catch{console.log(JSON.stringify(multiday?{...multidayLock,status:'indeterminate',reason:'invalid_json',scenarios:null}:refusal('invalid_json'),null,2));process.exitCode=2;}
  if(payload!==undefined)console.log(JSON.stringify(multiday?multidayAudit(payload):replay(payload),null,2));
}
