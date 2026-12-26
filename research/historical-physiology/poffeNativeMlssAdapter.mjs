import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.argv[2];
const manifest = {
  'maderMetabolicModel.ts':'ea8f4a76a718389555fc3c5000c5c4a54b165080e7bf747e206f9766fb2bd0b1',
  'runningEconomyModel.ts':'212ae04e85c748b77fe40f91e10d7c25e4dc7a3901f66a88abece151a7d9bf43',
  'vlamaxV2Engine.ts':'d38b49afb7ab337e86dd96ea62387962b5128fb638cbc8620a497bdf22c25ec7'
};
function checked(name) {
  const p=resolve(root,'src/lib/v2',name);
  if(createHash('sha256').update(readFileSync(p)).digest('hex')!==manifest[name]) throw Error('native blob mismatch');
  return pathToFileURL(p).href;
}
const economyURL=checked('runningEconomyModel.ts');
registerHooks({resolve(specifier,context,nextResolve){
  if(specifier==='./runningEconomyModel' && context.parentURL===checked('maderMetabolicModel.ts')) return nextResolve(economyURL,context);
  return nextResolve(specifier,context);
}});
const {calibrateVLamaxFromMLSS}=await import(checked('maderMetabolicModel.ts'));
const {computeVLamaxV2}=await import(checked('vlamaxV2Engine.ts'));
const inputs=JSON.parse(readFileSync(0,'utf8'));
const out=inputs.map(({mlss,vo2,mass})=>{
  if (![mlss,vo2,mass].every(v=>Number.isFinite(v)&&v>0)) throw Error('invalid native input');
  const raw=calibrateVLamaxFromMLSS(mlss,vo2,mass);
  const x=computeVLamaxV2({rawValue:raw,source:'estimation',sport:'velo'});
  if(!x.range||!Number.isFinite(x.effective)||x.source!=='estimation'||x.isLocked) throw Error('unexpected native route');
  return [raw,x.effective,x.range.low,x.range.high];
});
process.stdout.write(JSON.stringify(out)); // Private IPC; outer runner aggregates, never prints these rows.
