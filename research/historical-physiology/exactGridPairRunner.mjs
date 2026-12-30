import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=x=>createHash('sha256').update(x).digest('hex');
const pos=x=>Number.isFinite(x)&&x>0;
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const before=(a,b)=>date(a)&&date(b)&&a<b;
const txt=x=>typeof x==='string'&&x.trim().length>0;
const anchor=(v,c,u)=>v&&pos(v.value)&&before(v.date,c)&&v.unit===u&&txt(v.source);
const exact=(x,keys)=>x&&typeof x==='object'&&Object.keys(x).every(k=>keys.includes(k));
export const revision='0a6807661746c5e683b29ade2ce43987c4c84688';
export function predict(rows,fit){
 const ids=new Set();
 return rows.map(r=>{
  if(!txt(r.id)||ids.has(r.id))throw Error('missing/duplicate case');
  ids.add(r.id);
  const out={id:r.id,athlete:r.athlete,centre:r.centre,cutoff:r.cutoff,protocol:r.protocol,estimate:null,sensitivity:null};
  if(!exact(r,['id','athlete','centre','cutoff','protocol','sport','source','mass','vo2','records','baseline'])||!txt(r.athlete)||!txt(r.centre)||!txt(r.protocol)||!txt(r.source)||r.sport!=='bike'||!date(r.cutoff))return {...out,reason:'invalid_case'};
  if(!anchor(r.mass,r.cutoff,'kg')||!anchor(r.vo2,r.cutoff,'ml/kg/min'))return {...out,reason:'missing_prior_anchor'};
  if(!Array.isArray(r.records)||r.records.some(p=>!exact(p,['date','durationSec','value','unit','source','sport'])||!before(p.date,r.cutoff)||p.unit!=='W'||!pos(p.value)||!pos(p.durationSec)||!txt(p.source)||p.sport!=='bike'))return {...out,reason:'invalid_or_nonprior_record'};
  const best=new Map();
  for(const p of r.records.filter(p=>p.durationSec>=30&&p.durationSec<=1200))if(!best.has(p.durationSec)||p.value>best.get(p.durationSec).value)best.set(p.durationSec,p);
  const env=[...best.values()].sort((a,b)=>a.durationSec-b.durationSec).map(({durationSec,value,date})=>({durationSec,value,date}));
  if(env.length<4||!env.some(p=>p.durationSec<=120)||!env.some(p=>p.durationSec>=300))return {...out,reason:'missing_durations'};
  const y=fit({poids:r.mass.value,vo2max:r.vo2.value,vlamaxEffectif:{value:null}},env);
  if(!y||!pos(y.vlamax)||!pos(y.sensitivity?.vlaMin)||!pos(y.sensitivity?.vlaMax))return {...out,reason:'model_abstained'};
  return {...out,estimate:y.vlamax,sensitivity:[y.sensitivity.vlaMin,y.sensitivity.vlaMax],baseline:anchor(r.baseline,r.cutoff,'mmol/L/s')?r.baseline.value:null,reason:null};
 });
}
export function score(pred,refs){
 const m=new Map();for(const r of refs){if(!txt(r.id)||m.has(r.id))throw Error('missing/duplicate reference');m.set(r.id,r);}
 const errors=[],base=[],groups=new Set(),centres=new Set(),widths=[],athleteErrors=new Map();let hit=0,invalid=0,refused=0;
 for(const p of pred){const r=m.get(p.id);if(!r||r.athlete!==p.athlete||r.centre!==p.centre||r.date!==p.cutoff||r.protocol!==p.protocol||r.sport!=='bike'||r.unit!=='mmol/L'||!txt(r.source)||!Number.isFinite(r.basal)||r.basal<0||!pos(r.peak)||r.peak<=r.basal||!pos(r.duration)||!Number.isFinite(r.alactic)||r.alactic<0||r.alactic>=r.duration){invalid++;continue}
 if(!pos(p.estimate)){refused++;continue}
 const y=(r.peak-r.basal)/(r.duration-r.alactic),e=p.estimate-y;errors.push(e);widths.push(p.sensitivity[1]-p.sensitivity[0]);athleteErrors.set(p.athlete,[...(athleteErrors.get(p.athlete)??[]),Math.abs(e)]);groups.add(p.athlete);centres.add(p.centre);
 hit+=y>=p.sensitivity[0]&&y<=p.sensitivity[1];if(pos(p.baseline))base.push([Math.abs(e),Math.abs(p.baseline-y)]);
 }
 const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
 return {rows:pred.length,unmatchedReferences:[...m.keys()].filter(k=>!pred.some(p=>p.id===k)).length,invalidReference:invalid,refused,n:errors.length,athletes:groups.size,centres:centres.size,mae:avg(errors.map(Math.abs)),rmse:errors.length?Math.sqrt(avg(errors.map(x=>x*x))):null,bias:avg(errors),maxAbs:errors.length?Math.max(...errors.map(Math.abs)):null,athleteMacroMAE:avg([...athleteErrors.values()].map(avg)),meanSensitivityWidth:avg(widths),sensitivityHitFraction:errors.length?hit/errors.length:null,predictionIntervalCoverage:null,baselinePairs:base.length,maeOnBaselinePairs:avg(base.map(x=>x[0])),baselineMAE:avg(base.map(x=>x[1])),candidate:false};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [mode,a,b,c,d]=process.argv.slice(2);
 if(mode==='predict'){const bytes=readFileSync(a);if(sha(bytes)!==b)throw Error('bundle hash mismatch');const m=createRequire(import.meta.url)(resolve(a));const rows=predict(JSON.parse(readFileSync(c)),m.fitBikeOnNolio);const payload=JSON.stringify({revision,bundleSha:b,rows});writeFileSync(d,payload,{mode:0o600,flag:'wx'});console.log(JSON.stringify({n:rows.length,predictions:rows.filter(x=>x.estimate!==null).length,predictionsSHA:sha(payload)}));}
 else if(mode==='score'){const bytes=readFileSync(a);if(sha(bytes)!==b)throw Error('prediction hash mismatch');const o=JSON.parse(bytes);if(o.revision!==revision)throw Error('wrong revision');console.log(JSON.stringify(score(o.rows,JSON.parse(readFileSync(c)))));}
 else throw Error('predict bundle sha inputs private-output | score predictions sha refs');
}
