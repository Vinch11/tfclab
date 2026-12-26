/** Local-only adapter for version-pinned native FatMax inverse. Private IPC; do not invoke with stdout to console. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {join,resolve,dirname,relative} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
const root=realpathSync(process.argv[2]);
const manifest={
 'src/lib/v2/maderMetabolicModel.ts':'85b069719d2ebb36c47b4811efec0b13029fc241',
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
let inverse,forward,compute,category;
try{
 ({calibrateVLamaxFromFatMax:inverse,findFatMax:forward}=await import(pathToFileURL(join(root,'src/lib/v2/maderMetabolicModel.ts'))));
 ({computeVLamaxV2:compute}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxV2Engine.ts'))));
 ({getRunVLamaxCategory:category}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxRunV2Enhanced.ts'))));
} finally {hooks.deregister();}
const labels=['Ultra-endurant','Endurant','Équilibré','Puissant','Explosif'];
const ord=v=>{const c=labels.indexOf(category(v));assert(c>=0);return c;};
let raw='';for await(const s of process.stdin)raw+=s;
const rows=JSON.parse(raw);assert(Array.isArray(rows));
const out=rows.map(({f,v,w})=>{
 assert([f,v,w].every(x=>Number.isFinite(x)&&x>0)&&f<=1,'inadmissible inputs');
 const x=inverse(f*100,v,w);
 assert(Number.isFinite(x));
 const r=compute({rawValue:x,sport:'cap',source:'estimation'});
 const rawResidual=forward({vo2max:v,vlamax:x,weight:w}).fatMaxIntensity-100*f;
 const pointResidual=forward({vo2max:v,vlamax:r.effective,weight:w}).fatMaxIntensity-100*f;
 assert([r.effective,r.range.low,r.range.high,rawResidual,pointResidual].every(Number.isFinite)&&r.range.low<=r.effective&&r.range.high>=r.effective);
 const c=ord(r.effective),lo=ord(r.range.low),hi=ord(r.range.high);
 return {point:r.effective,low:r.range.low,high:r.range.high,center:c,stable:lo===c&&hi===c?c:null,raw:x,rawResidual,pointResidual,boundary:x<=.155||x>=.995};
});
process.stdout.write(JSON.stringify(out));
