/** Research only, native local replay. Node >=24. No network or file writes. */
import assert from 'node:assert/strict';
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
  if(sport==='cap'&&3600/vals.pace_threshold_sec_per_km>vals.vma)return {reason:'threshold_faster_than_vma'};
  if(sport==='velo'&&!(vals.p30s_w>=vals.p60s_w&&vals.p60s_w>=vals.map5min_w&&vals.map5min_w>vals.ftp&&
     (!Object.hasOwn(vals,'pmax_5s')||vals.pmax_5s>=vals.p30s_w)))return {reason:'inconsistent_power_order'};
  return {sport,asOf,vals,snapshot:{...vals,id:'local',athlete_id:'local',date:snapshotDate,created_at:availableThrough,sport_main:sport==='cap'?'run':'bike'}};
}
const bounds={cap:{lo:0.20,hi:0.90},velo:{lo:0.20,hi:1.05}};
const rangeOK=(r,x,sport)=>r&&finite(r.low)&&finite(r.high)&&finite(x)&&r.low<=x&&x<=r.high&&r.low>=bounds[sport].lo&&r.high<=bounds[sport].hi;
const same=(a,b)=>Math.abs(a-b)<=1e-9;
function replay(input) {
  const clean=prepare(input);
  if(clean.reason)return refusal(clean.reason);
  const {sport,asOf,snapshot,vals}=clean;
  const w=compute({athleteId:'local',sportOverride:sport,asOf,objectif:'',snapshots:[snapshot],tests:[],previousEffective:null,raceRecords:null,activeSnapshotId:null});
  const v=w.v2;
  if(w.source!=='estimated'||v.source!=='estimation'||v.isLocked!==false||v.variationWarning!==false||v.sport!==sport||
     !same(w.value,v.effective)||!rangeOK(v.range,v.effective,sport))return refusal('native_result_inadmissible');
  let upstream=null;
  const downstream={...v.range};
  if(sport==='velo'){
    const a=bike({...vals,objectif:'',protocol_quality:3});
    upstream={low:a.rangeMin,high:a.rangeMax};
    if(a.formula==='insufficient'||w.details?.protocol!==a.formulaLabel||!finite(a.value)||!same(a.value,v.effective)||!rangeOK(upstream,v.effective,sport))
      return refusal('native_upstream_mismatch');
  } else if(!w.details?.protocol?.startsWith('CAP unifié — ')) return refusal('unsupported_native_branch');
  const envelope=upstream?{low:Math.min(upstream.low,downstream.low),high:Math.max(upstream.high,downstream.high)}:downstream;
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
    const r=replay(x);check(()=>assert.equal(r.status,'experimental_arithmetic_only'));
    check(()=>assert.ok(r.comparison));
    check(()=>assert.equal(r.profile.physiologicalCategoryAdmitted,false));
    check(()=>assert.deepEqual(r,replay(x)));
    const ctrl=prepare(x);
    const original=compute({athleteId:'local',sportOverride:ctrl.sport,asOf:ctrl.asOf,objectif:'',snapshots:[ctrl.snapshot],tests:[],previousEffective:null});
    check(()=>assert.equal(r.profile.effective,original.value));
    if(x.sport==='velo')check(()=>{for(const t of Object.values(r.originalHeuristicRanges)){assert.ok(r.profile.heuristicRange[0]<=t.low&&r.profile.heuristicRange[1]>=t.high);}});
    for(const context of [{...x.context,ambition:'elite'},{...x.context,chronoSeconds:9999},{objective:x.context.objective,chronoSeconds:9999},undefined]){
      const other=replay({...x,context});check(()=>assert.deepEqual(r.profile,other.profile));
      check(()=>assert.equal(other.chronoUsed,false));
      if(!context?.ambition)check(()=>assert.equal(other.comparison,null));
    }
    results.push({sport:x.sport,path:r.nativePath,profile:r.profile,comparison:r.comparison,ranges:r.originalHeuristicRanges});
  }
  // Focused composition case, same native input, wider uncertainty must not create certainty.
  // Choose prior audit profile #1 (no new grid search), age 1, quality fixed 3.
  const focused=input('velo',{ftp:240,p30s_w:336,p60s_w:288,map5min_w:280,pmax_5s:720,weight_kg:70},{objective:'703',ambition:'elite'});
  focused.asOf='2026-05-02';
  const f=replay(focused);
  check(()=>assert.equal(f.status,'experimental_arithmetic_only'));
  const cf=prepare(focused);
  const w=compute({athleteId:'local',sportOverride:'velo',asOf:cf.asOf,objectif:'',snapshots:[cf.snapshot],tests:[],previousEffective:null});
  const old=historical.review(w.v2,{sport:'velo',...focused.context});
  check(()=>{assert.ok(f.profile.heuristicRange[0]<=old.profile.heuristicRange[0]);assert.ok(f.profile.heuristicRange[1]>=old.profile.heuristicRange[1]);});
  check(()=>{if(old.profile.category==='Indéterminé')assert.equal(f.profile.category,'Indéterminé');});
  for(const table of ['historical','canonical'])check(()=>{if(old.comparison[table].relation==='boundary_ambiguous')assert.equal(f.comparison[table].relation,'boundary_ambiguous');});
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
  return {kind:'synthetic_protection_only',individualEvidenceN:0,assertions:n,refusals:bad.length,results,focused:{old:{category:old.profile.category,historical:old.comparison.historical.relation,canonical:old.comparison.canonical.relation,range:old.profile.heuristicRange},composed:{category:f.profile.category,historical:f.comparison.historical.relation,canonical:f.comparison.canonical.relation,range:f.profile.heuristicRange}}};
}
if(process.argv[3]==='--self-test')console.log(JSON.stringify(selfTest(),null,2));
else {
  let payload;try{payload=JSON.parse(readFileSync(0,'utf8'));}catch{console.log(JSON.stringify(refusal('invalid_json'),null,2));process.exitCode=2;}
  if(payload!==undefined)console.log(JSON.stringify(replay(payload),null,2));
}
