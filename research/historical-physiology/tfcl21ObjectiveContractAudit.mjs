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
const aliases=[
 {id:'R1',goal:'10K',expected:{km:10,tri:false},target:{minutes:40},ambition:'perf'},
 {id:'R2',goal:'10 km',expected:{km:10,tri:false},target:{minutes:40},ambition:'perf'},
 {id:'R3',goal:'semi-marathon',expected:{km:21.0975,tri:false},target:{minutes:90},ambition:'perf'},
 {id:'R4',goal:'Marathon',expected:{km:42.195,tri:false},target:{minutes:240},ambition:'perf'},
 {id:'R5',goal:'Ironman 70.3',expected:null,target:{minutes:330,runMinutes:110},ambition:'perf'},
 {id:'R5b',goal:'Triathlon 70.3',expected:null,target:{minutes:330,runMinutes:110},ambition:'perf'},
 {id:'R6',goal:'70,3',expected:{km:21.0975,tri:true},target:{minutes:330,runMinutes:110},ambition:'perf'},
 {id:'R6c',goal:'70.3',expected:{km:21.0975,tri:true},target:{minutes:330,runMinutes:110},ambition:'perf'},
 {id:'R7',goal:'Ironman',expected:{km:42.195,tri:true},target:{minutes:660,runMinutes:240},ambition:'finish'},
 {id:'R8',goal:'IM',expected:{km:42.195,tri:true},target:{minutes:660,runMinutes:240},ambition:'finish'},
 {id:'R9',goal:'Olympique',expected:{km:10,tri:true},target:{minutes:145,runMinutes:50},ambition:'perf'},
 {id:'R10',goal:'Sprint',expected:{km:5,tri:true},target:{minutes:80,runMinutes:25},ambition:'finish'},
 {id:'R11',goal:'unknown event',expected:null,target:{minutes:120},ambition:'perf'},
];
const invalidGoals=[null,'', '   ', 'trail 30 km'];
const invalidTargets=[
 {id:'I1',goal:'70.3',target:{minutes:330,runMinutes:0},expected:null},
 {id:'I2',goal:'70.3',target:{minutes:330,runMinutes:330},expected:null},
 {id:'I3',goal:'70.3',target:{minutes:100,runMinutes:70,bikeMinutes:40},expected:null},
 {id:'I4',goal:'70.3',target:{minutes:330,runMinutes:110,bikeMinutes:Infinity},expected:null},
 {id:'I5',goal:'10K',target:{minutes:40,runMinutes:40},expected:null},
];
const ambitions=[
 ['finish',330],['perf',290],['sub',264],['elite',238],['world_class',218]
];
function runGoal(goal,target,ambition){
 const valid=readPerformanceGoal(target);
 const input={objectif:goal,ambition:'age_group',sportFocus:'triathlon',athleteAge:40,athleteSex:'M',vma:null,paceThresholdSecPerKm:null,vo2max:null,performanceGoal:valid,performanceObservation:null,criticalMetrics:null};
 const errors=[];
 let perf=null,view=[],prediction=null;
 try { perf=comparePerformance(input,valid); } catch(e) { errors.push({stage:'comparePerformance',message:String(e?.message||e)}); }
 if(!errors.length) { try { view=buildProfileComparisons(input,{presentation:{sport:'triathlon',axes:[]}},today); } catch(e) { errors.push({stage:'buildProfileComparisons',message:String(e?.message||e)}); } }
 try { prediction=predictRaceDurationMin({objective:goal,ambition,raceChronos:null}); } catch(e) { errors.push({stage:'predictRaceDurationMin',message:String(e?.message||e)}); }
 return {distance:perf?.distance??null,speed:perf?.speed??null,validGoal:valid,prediction,viewCount:view.length,errors};
}
const cases=[
 ...aliases.map(x=>({id:x.id,kind:'alias',goal:x.goal,target:x.target,expected:x.expected,ambition:x.ambition})),
 ...invalidTargets.map(x=>({id:x.id,kind:'invalid_target',goal:x.goal,target:x.target,expected:x.expected,ambition:'perf'})),
 ...invalidGoals.map((goal,i)=>({id:'G'+(i+1),kind:'invalid_goal',goal,target:{minutes:120},expected:null,ambition:'perf'})),
 ...ambitions.map(([ambition,expected],i)=>({id:'A'+(i+1),kind:'ambition',goal:'70.3',target:null,expected:{targetRaceDurationMin:expected},ambition}))
];
function testCase(c){
 const before=serial(c.target);const native=runGoal(c.goal,c.target,c.ambition);assert.equal(serial(c.target),before,c.id+' non-mutation');
 if(c.kind==='alias'){
  if(c.expected){assert.equal(native.distance.km,c.expected.km,c.id+' km');assert.equal(native.distance.tri,c.expected.tri,c.id+' tri');assert.ok(native.validGoal,c.id+' target valid');}
  else {assert.equal(native.distance,null,c.id+' unknown distance');}
 }
 if(c.kind==='invalid_target') assert.equal(native.validGoal,null,c.id+' invalid target');
 if(c.kind==='invalid_goal'){ if(c.goal==null) assert.ok(native.errors.some(e=>e.stage==='comparePerformance'),c.id+' should expose invalid null input'); else assert.equal(native.distance,null,c.id+' invalid goal'); }
 if(c.kind==='ambition') assert.equal(native.prediction?.targetRaceDurationMin,c.expected.targetRaceDurationMin,c.id+' ambition');
 return {id:c.id,kind:c.kind,goal:c.goal,target:c.target,native};
}
const rows=cases.map(testCase);
const by=id=>rows.find(r=>r.id===id);
assert.ok(Math.abs(by('R6').native.speed-11.507727272727273)<1e-10);
assert.equal(by('R6c').native.prediction.source,'triathlon_baseline');
assert.equal(by('R11').native.prediction,null);
assert.equal(by('I4').native.validGoal,null);
assert.ok(rows.every(r=>r.native.viewCount===0));
console.log(serial({fixtureDate:today,rows,checks:{filter:rows.length,nonMutation:rows.length,authorityAllowed:0,blobs:Object.keys(manifest).length}}));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
