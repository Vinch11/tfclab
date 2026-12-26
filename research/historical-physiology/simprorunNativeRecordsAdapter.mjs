/** Local-only adapter for version-pinned native CAP component. Private IPC; do not invoke with stdout to console. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {join,resolve,dirname,relative} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
const root=realpathSync(process.argv[2]);
const manifest={
 'src/lib/v2/vlamaxCapEstimator.ts':'30ff208dbac01372914ccc4676bb0048450d3a21',
 'src/lib/v2/vlamaxV2Engine.ts':'4262694b16929c8d758c4be0e8a7aca37762a5b7',
 'src/lib/v2/vlamaxRunV2Enhanced.ts':'38e70cf2f30fe054cffd651abe3fde33dcbdf3c2',
 'src/lib/v2/runningEconomyModel.ts':'dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910'};
const files=new Map();
for(const [p,h] of Object.entries(manifest)){
 const b=readFileSync(join(root,p));
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,'native blob mismatch');
 files.set(p,b.toString('utf8'));
}
const prefix=pathToFileURL(root+'/').href;
const hooks=registerHooks({
 resolve(spec,ctx,next){
  if(ctx.parentURL?.startsWith(prefix)&&spec.startsWith('.')){
   const p=resolve(dirname(fileURLToPath(ctx.parentURL)),spec);
   const name=relative(root,p.endsWith('.ts')?p:p+'.ts');
   assert(files.has(name),'unverified dependency');
   return {url:pathToFileURL(join(root,name)).href,shortCircuit:true};
  }
  return next(spec,ctx);
 },
 load(url,ctx,next){
  if(url.startsWith(prefix)){
   const p=relative(root,fileURLToPath(url));assert(files.has(p),'unverified source');
   return {format:'module',source:stripTypeScriptTypes(files.get(p),{mode:'transform'}),shortCircuit:true};
  }
  return next(url,ctx);
 }
});
const wrapper=readFileSync(join(root,'src/lib/vlamaxEffectif.ts'));
assert.equal(createHash('sha1').update('blob '+wrapper.length+'\0').update(wrapper).digest('hex'),'96f93c5ac724978434ef3255e139617fd8a6d887','wrapper blob mismatch');
const w=wrapper.toString('utf8');
const x=w.indexOf('const capEst = estimateVLamaxCap('), y=w.indexOf('if (capEst.method !== "insufficient" && capEst.value > 0)',x), z=w.indexOf('const runV2 = computeVLamaxRunV2Enhanced(',y);
assert(x>=0&&y>x&&z>y&&w.slice(y,z).includes('return wrapV2Result(v2,'));
let estimate,compute,category,enhanced,records;
try{
 ({estimateVLamaxCap:estimate}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxCapEstimator.ts'))));
 ({computeVLamaxV2:compute}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxV2Engine.ts'))));
 ({getRunVLamaxCategory:category,computeVLamaxRunV2Enhanced:enhanced,calibrateVLamaxFromRaceRecords:records}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxRunV2Enhanced.ts'))));
} finally {hooks.deregister();}
const labels=['Ultra-endurant','Endurant','Équilibré','Puissant','Explosif'];
const ord=v=>{const c=labels.indexOf(category(v));assert(c>=0);return c;};
function post(raw){
 assert(Number.isFinite(raw)&&raw>=0.2&&raw<=0.9);
 const r=compute({rawValue:raw,sport:'cap',source:'estimation'});
 assert(Number.isFinite(r.effective)&&r.range.low<=r.effective&&r.range.high>=r.effective);
 const c=ord(r.effective),lo=ord(r.range.low),hi=ord(r.range.high);
 return {point:r.effective,low:r.range.low,high:r.range.high,center:c,stable:lo===c&&hi===c?c:null,raw};
}
function evaluate({a,l,t}){
 assert([a,l,1000/t].every(v=>Number.isFinite(v)&&v>=1&&v<=10)&&Number.isFinite(t)&&t>0&&l<a);
 const input={runPowerThreshold:0,vma:3.6*a,paceThresholdSecPerKm:1000/l,protocolQuality:3};
 const record={vma:3.6*a,pace1km_sec:t};
 const p0=enhanced(input),p1=enhanced({...input,raceRecords:record}),p2=records(record);
 assert.equal(p0.components?.fusion_method,'pace_only');assert.deepEqual(p0.sources,['VMA/Seuil']);
 assert.equal(p1.components?.fusion_method,'records+pace');assert.deepEqual(p1.sources,['VMA/Seuil','Records 400m/1km']);
 assert.equal(p2.method,'1km_only');assert.equal(p1.vlamaxFromRecords?.method,'1km_only');
 assert.equal(p1.vlamaxFromRecords?.vlamax,p2.vlamax);
 assert.equal(p1.components?.vlamax_from_records,p2.vlamax);
 assert.equal(p0.components?.vlamax_from_pace,p1.components?.vlamax_from_pace);
 assert(Math.abs(p1.value-(0.85*p0.components.vlamax_from_pace+0.15*p2.vlamax))<=0.01,'native fusion mismatch');
 const u=estimate({vma:3.6*a,paceThresholdSecPerKm:1000/l});
 return {P0:post(p0.value),P1:post(p1.value),P2:post(p2.vlamax),
   unifiedFirst:u.method!=='insufficient'&&u.value>0,
   M3LowerStock:p2.vlamax===0.20,M3UpperStock:p2.vlamax===0.90};
}
let raw='';for await(const s of process.stdin)raw+=s;
const rows=JSON.parse(raw);
assert(Array.isArray(rows));
process.stdout.write(JSON.stringify(rows.map(evaluate)));
