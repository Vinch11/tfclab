/** R44 isolated offline QA — exact Git sources; no app/network/DB. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {stripTypeScriptTypes} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const manifest = {
  "stable/src/lib/raceTimePredictor.ts": "8b5fafe1be31bd89b609a4a3962be703ba081e63",
  "branch/src/lib/raceTimePredictor.ts": "8b5fafe1be31bd89b609a4a3962be703ba081e63",
  "stable/src/engines/diagnostic/raceTimeEstimator.ts": "edb9607044a48c8ab17a4538b4c6107f653abe61",
  "branch/src/engines/diagnostic/raceTimeEstimator.ts": "edb9607044a48c8ab17a4538b4c6107f653abe61",
  "stable/src/lib/coachingCompass/performanceComparison.ts": "e62b670078d376135caaf941c7b001148308d11e",
  "branch/src/lib/coachingCompass/performanceComparison.ts": "e62b670078d376135caaf941c7b001148308d11e",
  "stable/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "branch/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "stable/src/lib/v2/bikeSplitEstimator.ts": "10dd5e128a3cbd7b11bc8986c3da3e2679e924c5",
  "branch/src/lib/v2/bikeSplitEstimator.ts": "10dd5e128a3cbd7b11bc8986c3da3e2679e924c5",
  "stable/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "branch/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "stable/src/lib/v2/runSplitEstimator.ts": "baa50b6f9fee35be43c9eaf804741a1e9641b503",
  "branch/src/lib/v2/runSplitEstimator.ts": "baa50b6f9fee35be43c9eaf804741a1e9641b503",
  "stable/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "branch/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "stable/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "branch/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/components/CompassProfileComparison.tsx": "6ee1aa99da7f9fa1ecad1a84c1c5a0e9692c9d48",
  "branch/src/components/CompassProfileComparison.tsx": "9ca1c309c0f101a34b7807fca68548cb3ab6dc17",
  "stable/src/lib/coachingCompass/profileComparison.ts": "1c3c6cd2d43d5cee6d0deb7cb6a029e1d19eb54b",
  "branch/src/lib/coachingCompass/profileComparison.ts": "26e3ee3422c7aeefd98a3d6586a7270964e51db0",
  "stable/src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "branch/src/lib/v2/unifiedLimiterDetection.ts": "39a6f1e1800481ce823e45b1d327865e250f1945",
  "stable/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "branch/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "stable/src/lib/coachingCompass/raceStatistics.ts": "72eef9eb239a7068c23395a183a15d91931c6a6d",
  "branch/src/lib/coachingCompass/raceStatistics.ts": "72eef9eb239a7068c23395a183a15d91931c6a6d",
  "stable/src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "stable/src/lib/coachingCompass/criticalSpeedFraction.ts": "9715590ec10ff9d07e712fa6a331296993b26717",
  "branch/src/lib/coachingCompass/criticalSpeedFraction.ts": "2164781014758c89bf7d61da5b63ecb0e1f2182e",
  "stable/src/lib/coachingCompass/vmaReference.ts": "9794f7477df630692b812c570abbd187bcfdac8b",
  "branch/src/lib/coachingCompass/vmaReference.ts": "9794f7477df630692b812c570abbd187bcfdac8b",
  "stable/src/lib/coachingCompass/sportPresentation.ts": "b39173da768e5e8cef99cff46c519c81587273b8",
  "branch/src/lib/coachingCompass/sportPresentation.ts": "b39173da768e5e8cef99cff46c519c81587273b8",
  "stable/src/lib/coachingCompass/referenceRegistry.ts": "21bce35a27448ed36af0ceef38dffbefacc42af9",
  "branch/src/lib/coachingCompass/referenceRegistry.ts": "21bce35a27448ed36af0ceef38dffbefacc42af9",
  "stable/src/lib/coachingCompass/idealReferences.ts": "63d78d618d8b8a7cc702b27610b0ba6e46c3f721",
  "branch/src/lib/coachingCompass/idealReferences.ts": "63d78d618d8b8a7cc702b27610b0ba6e46c3f721",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "branch/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "branch/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "branch/src/lib/criticalSpeedVma.ts": "168c573db69a321a29b5ce78adbc70bced60a0de",
  "stable/src/lib/sportMainDeduction.ts": "b0769230d4c8bf2426d8ab44aadcbd35fbbced57",
  "branch/src/lib/sportMainDeduction.ts": "b0769230d4c8bf2426d8ab44aadcbd35fbbced57",
  "stable/src/lib/coachingCompass/objectiveDemands.ts": "32a8d21d83c4926201b2c19be7e66d751cdf10e2",
  "branch/src/lib/coachingCompass/objectiveDemands.ts": "32a8d21d83c4926201b2c19be7e66d751cdf10e2",
  "stable/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "branch/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "branch/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "branch/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "branch/src/lib/zones/thresholdOrigin.ts": "1c805f9888b0e11c3dd205c075cbd19e40c54b08",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "branch/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "stable/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "branch/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "stable/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "branch/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1"
};
const root=path.resolve(process.argv[2]||'.'), side=process.argv[3]||'stable';
assert.ok(['stable','branch'].includes(side));
for(const [p,h] of Object.entries(manifest)){
  const b=fs.readFileSync(path.join(root,p));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);
}
const today='2026-12-30';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-r44-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const staticOnly=new Set(['src/lib/diagnostic/athleteDiagnosticInput.ts','src/lib/diagnostic/dashboardAnalysis.ts','src/engines/diagnostic/computeDiagnostic.ts','src/components/CompassProfileComparison.tsx','src/lib/v2/unifiedLimiterDetection.ts']);
try{
for(const key of Object.keys(manifest).filter(p=>p.startsWith(side+'/'))){
 const p=key.slice(side.length+1);if(staticOnly.has(p))continue;
 const native=fs.readFileSync(path.join(root,key),'utf8');
 // Only remove an ordinary TS type specifier emitted by the original build tooling.
 const ts=native.replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }');
 const js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
  const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
  assert.ok(target,'nonlocal '+spec);
  const out=target.endsWith('.ts')?mjs(target):target+'.mjs';
  const rel=path.relative(path.dirname(p),out);return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 });
 const dest=path.join(dir,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,js);
}
const get=p=>import(pathToFileURL(path.join(dir,mjs(p))).href);
const {estimateFromRaceChronos}=await get('src/engines/diagnostic/raceTimeEstimator.ts');
const {predictRaceDurationMin}=await get('src/lib/raceTimePredictor.ts');
const {storedPerformance,readPerformanceGoal,comparePerformance}=await get('src/lib/coachingCompass/performanceComparison.ts');
const {buildProfileComparisons}=await get('src/lib/coachingCompass/profileComparison.ts');
const prefixes=['time_5k','time_10k','time_20k','time_half','time_marathon'];
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const serial=o=>JSON.stringify(o,(_k,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v);
const chrono=(prefix,sec,date)=>({[prefix+'_sec']:sec,[prefix+'_date']:date});
// Candidate review filter. No authority: chronology and numerical integrity are not physiological validation.
function reviewChronos(input){
 const accepted={},fields=[];
 for(const prefix of prefixes){
  const seconds=input[prefix+'_sec'],date=input[prefix+'_date'];
  let status;
  if(seconds==null)status='absent';
  else if(!positive(seconds))status='invalid_value';
  else if(date==null||date==='')status='unknown_date';
  else if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)status='invalid_date';
  else if(date>today)status='future';
  else {status='dated_candidate';accepted[prefix+'_sec']=seconds;accepted[prefix+'_date']=date;}
  fields.push({prefix,seconds,date,status});
 }
 return {accepted,fields,authority:false,comparablePairProven:false,note:'Dates valides seulement; fraîcheur et conditions de course à vérifier, projection non autorisée pour prescrire.'};
}
const S=['2026-12-01','2027-01-01','2026-02-30','inconnue',null,'2020-06-01',today];
const P=[{sec:5400,date:'2026-12-10'},{sec:5400,date:'2027-01-01'},{sec:5400,date:null},{sec:5400,date:'2026-02-30'},{sec:-5400,date:'2026-12-10'},{sec:Infinity,date:'2026-12-10'},{sec:NaN,date:'2026-12-10'}];
const N=[0,-2400,Infinity,NaN,null];
const cases=[
 ...S.map((date,i)=>({id:'S'+(i+1),goal:'10K',c:chrono('time_10k',2400,date),minutes:40,admitted:[0,5,6].includes(i)?['time_10k']:[]})),
 ...P.map(({sec,date},i)=>({id:'P'+(i+1),goal:'semi',c:{...chrono('time_10k',2400,'2026-11-30'),...chrono('time_half',sec,date)},minutes:90,admitted:i===0?['time_10k','time_half']:['time_10k']})),
 ...N.map((sec,i)=>({id:'N'+(i+1),goal:'10K',c:chrono('time_10k',sec,'2026-12-01'),minutes:40,admitted:[]})),
 {id:'C1',goal:'10K',c:{},minutes:null,admitted:[]},
 {id:'C2',goal:'70.3',c:{},minutes:null,admitted:[]},
 {id:'C3',goal:'10K',c:chrono('time_10k',2400,'2026-12-01'),minutes:40,admitted:['time_10k']},
 {id:'C4',goal:'IM',c:chrono('time_marathon',10800,'2026-12-01'),minutes:600,admitted:['time_marathon']}
];
const tri=g=>['IM','70.3'].includes(g);
function run(c,goal,minutes){
 const obs=storedPerformance(goal,c);
 const target=readPerformanceGoal(minutes==null?null:tri(goal)?{minutes,runMinutes:240}:{minutes});
 const input={objectif:goal,ambition:'age_group',sportFocus:tri(goal)?'triathlon':'run',athleteAge:40,athleteSex:'M',vma:null,paceThresholdSecPerKm:null,vo2max:null,performanceGoal:target,performanceObservation:obs,criticalMetrics:null};
 const perf=comparePerformance(input,target);
 const view=buildProfileComparisons(input,{presentation:{sport:tri(goal)?'triathlon':'run',axes:[]}},today);
 const metric=view.flatMap(v=>v.metrics).find(v=>v.key==='raceSpeed');
 const e=estimateFromRaceChronos(c);
 const p=predictRaceDurationMin({objective:goal,ambition:'perf',raceChronos:c});
 return {obs,goal:target,targetSpeed:perf.speed,view:metric?{value:metric.value,reference:metric.reference?.low,status:metric.status,source:metric.source}:null,
 estimate:e?{reliability:e.reliability,confidence:e.confidence,reference:e.reference,vo2max:e.vo2max_estimated,vma:e.vVO2max_kmh,threshold:e.paceThreshold_sec_km,economy:e.CE_mlO2_kg_km,ratio:e.durabilityIndex??null,label:e.durabilityLabel??null}:null,prediction:p};
}
const rows=cases.map(({id,goal,c,minutes,admitted})=>{
 const before=serial(c), native=run(c,goal,minutes), review=reviewChronos(c), filtered=run(review.accepted,goal,minutes);
 assert.equal(serial(c),before,id+' non-mutation');assert.deepEqual(review.fields.filter(f=>f.status==='dated_candidate').map(f=>f.prefix),admitted,id+' expected review');
 assert.equal(review.authority,false);
 return {id,native,review,filtered,nonMutation:true};
});
const ix=id=>rows.find(r=>r.id===id);
assert.equal(ix('S1').native.view.value,15);
assert.equal(ix('S1').native.prediction.targetRaceDurationMin,40);
assert.equal(ix('C1').native.prediction,null);
assert.equal(ix('C2').native.prediction.source,'triathlon_baseline');
assert.equal(ix('C3').native.targetSpeed,15);
assert.equal(ix('C4').native.obs,null);
assert.equal(ix('C4').native.view,null);
assert.ok(rows.every(r=>!r.review.authority));
console.log(serial({fixtureDate:today,rows,checks:{filter:rows.length,nonMutation:rows.length,authorityAllowed:0,blobs:Object.keys(manifest).length}}));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
