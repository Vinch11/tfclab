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
let estimate,compute,category;
try{
 ({estimateVLamaxCap:estimate}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxCapEstimator.ts'))));
 ({computeVLamaxV2:compute}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxV2Engine.ts'))));
 ({getRunVLamaxCategory:category}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxRunV2Enhanced.ts'))));
} finally {hooks.deregister();}
const labels=['Ultra-endurant','Endurant','Équilibré','Puissant','Explosif'];
const ord=v=>{const c=labels.indexOf(category(v));assert(c>=0);return c;};
function evaluate(a,l,e,mode){
 const input={vma:a*3.6,paceThresholdSecPerKm:mode==='P0'?null:1000/l};
 if(mode==='P2') input.runningEconomyMlPerKgKm=e;
 const v=estimate(input), allowed=mode==='P0'?['VMA']:mode==='P1'?['Seuil/VMA']:['Seuil/VMA','Modèle C'];
 assert(v.sources.includes(allowed[0])&&v.sources.every(x=>allowed.includes(x)),'unexpected native path');
 const r=compute({rawValue:v.value,sport:'cap',source:'estimation'});
 assert(Number.isFinite(r.effective)&&r.range.low<=r.effective&&r.range.high>=r.effective);
 const c=ord(r.effective),lo=ord(r.range.low),hi=ord(r.range.high);
 return {point:r.effective,low:r.range.low,high:r.range.high,center:c,stable:lo===c&&hi===c?c:null,modelC:v.sources.includes('Modèle C')};
}
let raw='';for await(const s of process.stdin)raw+=s;
const rows=JSON.parse(raw);
assert(Array.isArray(rows));
const out=rows.map(({a,l,e})=>{
 assert([a,l,e].every(x=>Number.isFinite(x)&&x>0)&&l<a,'inadmissible inputs');
 return Object.fromEntries(['P0','P1','P2'].map(m=>[m,evaluate(a,l,e,m)]));
});
process.stdout.write(JSON.stringify(out));