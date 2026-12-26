/** Research only: exact native source, no athlete data; interval transport audit, no production imports. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, realpathSync} from 'node:fs';
import {join, resolve, dirname, relative} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {registerHooks, stripTypeScriptTypes} from 'node:module';
const root = realpathSync(process.argv[2]);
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

let compute,bike,category;
try {
  ({computeVLamaxEffectif:compute}=await import(pathToFileURL(join(root,'src/lib/vlamaxEffectif.ts'))));
  ({computeVLamaxBikeV2Enhanced:bike,getVLamaxV2EnhancedCategory:category}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxBikeV2Enhanced.ts'))));
} finally {hooks.deregister();}
const epsilon=1e-9;
const valid=(r,x)=>r && Number.isFinite(r.low) && Number.isFinite(r.high) &&
  Number.isFinite(x) && r.low<=r.high && r.low>=0.20 && r.high<=1.05 &&
  r.low<=x+epsilon && r.high>=x-epsilon;
const contained=(outer,inner)=>outer.low<=inner.low+epsilon && outer.high>=inner.high-epsilon;
const band=(r,x)=>valid(r,x)&&category(r.low)===category(r.high)&&category(r.low)===category(x)?category(x):null;
const width=r=>Number((r.high-r.low).toFixed(10));
export function preserveNativeHeuristicEnvelope({sport,source,x,upstream,downstream,warning}) {
  if(sport!=='velo'||source!=='estimation'||warning||!valid(upstream,x)||!valid(downstream,x))
    return {status:'indeterminate',envelope:null,exploratoryBand:null};
  const envelope={low:Math.min(upstream.low,downstream.low),high:Math.max(upstream.high,downstream.high)};
  const a=band(upstream,x),b=band(downstream,x),c=band(envelope,x);
  return {status:'heuristic-only-not-admitted',envelope,exploratoryBand:a&&a===b&&b===c?c:null};
}
const fixtures=[
  [720,336,288,280],[840,432,336,300],[960,492,372,320],[960,540,408,360],
];
const asOf='2026-06-01',rows=[];
for(const [i,[pmax,p30,p60,p5]] of fixtures.entries())
for(const quality of [1,3,5])
for(const age of [1,30,60]){
  const day=new Date(Date.parse(asOf)-age*86400000).toISOString().slice(0,10);
  const x={ftp:240,pmax_5s:pmax,p30s_w:p30,p60s_w:p60,map5min_w:p5,weight_kg:70,protocol_quality:quality};
  const m=bike({...x,objectif:''});
  const w=compute({athleteId:'synthetic',asOf,sportOverride:'velo',objectif:'',tests:[],
    snapshots:[{...x,id:'synthetic',athlete_id:'synthetic',sport_main:'bike',source:'bike_track_day',date:day,created_at:day}]});
  assert.equal(w.v2.source,'estimation');
  assert.equal(w.value,m.value,'C1 point changed');
  assert.equal(w.details.protocol,m.formulaLabel,'not native C1');
  const upstream={low:m.rangeMin,high:m.rangeMax},downstream=w.range;
  assert(valid(upstream,w.value)&&valid(downstream,w.value));
  const guard=preserveNativeHeuristicEnvelope({sport:'velo',source:w.v2.source,x:w.value,upstream,downstream,warning:w.variationWarning});
  assert(guard.envelope&&contained(guard.envelope,upstream)&&contained(guard.envelope,downstream));
  const upstreamBand=band(upstream,w.value),downstreamBand=w.variationWarning?null:band(downstream,w.value);
  if(!upstreamBand||!downstreamBand)assert.equal(guard.exploratoryBand,null);
  rows.push({fixture:i+1,quality,age,formula:m.formula,point:w.value,upstream,downstream,
    upstreamConfidence:m.confidence,downstreamConfidence:w.confidence,sources:m.sources.length,
    widthDelta:Number((width(downstream)-width(upstream)).toFixed(10)),loss:!contained(downstream,upstream),
    upstreamBand,downstreamBand,unsafeBand:!!downstreamBand&&!upstreamBand,warning:w.variationWarning,
    fieldRange:!!w.details?.fieldRange,fieldLoss:!!w.details?.fieldRange&&!contained(w.details.fieldRange,upstream),
    guardBand:guard.exploratoryBand,guardEnvelope:guard.envelope});
}
assert.equal(rows.length,36);
const sample={sport:'velo',source:'estimation',x:0.55,upstream:{low:0.48,high:0.64},downstream:{low:0.50,high:0.60},warning:false};
const bad=[
  {upstream:null},{downstream:null},{upstream:{low:0.64,high:0.48}},
  {downstream:{low:0.60,high:0.65}},{upstream:{low:0.48,high:Infinity}},
  {upstream:{low:0.19,high:0.64}},{sport:'cap'},{source:'test_labo'},{warning:true}
];
for(const patch of bad)assert.deepEqual(preserveNativeHeuristicEnvelope({...sample,...patch}),{status:'indeterminate',envelope:null,exploratoryBand:null});
assert.equal(preserveNativeHeuristicEnvelope(sample).exploratoryBand,null);
const summary=r=>({n:r.length,loss:r.filter(y=>y.loss).length,narrower:r.filter(y=>y.widthDelta<0).length,
  medianWidthDelta:(()=>{const v=r.map(y=>y.widthDelta).sort((a,b)=>a-b);return (v[Math.floor((v.length-1)/2)]+v[Math.ceil((v.length-1)/2)])/2;})(),
  maxWidthReduction:Math.max(...r.map(y=>-y.widthDelta)),upstreamDetermined:r.filter(y=>y.upstreamBand).length,
  downstreamDetermined:r.filter(y=>y.downstreamBand).length,unsafeBand:r.filter(y=>y.unsafeBand).length,
  fieldRange:r.filter(y=>y.fieldRange).length,fieldLoss:r.filter(y=>y.fieldLoss).length,guardDetermined:r.filter(y=>y.guardBand).length});
console.log(JSON.stringify({kind:'synthetic-technical-only',nativeRevision:'6921987fd14c43aa63943d45745623b30e43af8e',
  verifiedFiles:files.size,all:summary(rows),
  byAge:Object.fromEntries([1,30,60].map(age=>[age,summary(rows.filter(y=>y.age===age))])),
  byQuality:Object.fromEntries([1,3,5].map(q=>[q,summary(rows.filter(y=>y.quality===q))])),
  rows,guardRefusals:bad.length},null,2));
