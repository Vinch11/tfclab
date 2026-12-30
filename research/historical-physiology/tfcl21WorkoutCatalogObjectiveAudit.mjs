/** R48 isolated offline QA — exact Git sources; no app/network/DB. */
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
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "branch/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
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
  "branch/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "stable/src/lib/sportMainDeduction.ts": "b0769230d4c8bf2426d8ab44aadcbd35fbbced57",
  "branch/src/lib/sportMainDeduction.ts": "b0769230d4c8bf2426d8ab44aadcbd35fbbced57",
  "stable/src/lib/workoutCatalogBuilder.ts": "a43a0c6585d411322e0cba05cf22fae7fbe1773c",
  "branch/src/lib/workoutCatalogBuilder.ts": "a43a0c6585d411322e0cba05cf22fae7fbe1773c"
};
const root=path.resolve(process.argv[2]||'.'), side=process.argv[3]||'stable';
assert.ok(['stable','branch'].includes(side));
for(const [p,h] of Object.entries(manifest)){
 const b=fs.readFileSync(path.join(root,p));
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);
}
const today='2026-12-30';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-r48-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const staticOnly=new Set(['src/lib/diagnostic/athleteDiagnosticInput.ts','src/lib/diagnostic/dashboardAnalysis.ts','src/engines/diagnostic/computeDiagnostic.ts','src/components/CompassProfileComparison.tsx','src/lib/v2/unifiedLimiterDetection.ts','src/lib/workoutCatalogBuilder.ts']);
try{
for(const [key] of Object.entries(manifest).filter(([p])=>p.startsWith(side+'/'))){
 const p=key.slice(side.length+1);if(staticOnly.has(p))continue;
 const native=fs.readFileSync(path.join(root,key),'utf8');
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
const {predictRaceDurationMin}=await get('src/lib/raceTimePredictor.ts');
const {goalDistance}=await get('src/lib/coachingCompass/performanceComparison.ts');
const {normalizeObjectiveKey}=await get('src/lib/normalizeObjectiveKey.ts');
const {deduceSportMainFromGoal}=await get('src/lib/sportMainDeduction.ts');
const builder=fs.readFileSync(path.join(root,side,'src/lib/workoutCatalogBuilder.ts'),'utf8');
const match=builder.match(/export function normalizeGoal\(objective: string\): WorkoutGoal\[\] \{[\s\S]*?\n\}\n\/\*\* Score a workout/);
assert.ok(match,'normalizeGoal not found');
const fnSource=stripTypeScriptTypes(match[0].replace('export function','function').replace(/\n\/\*\* Score a workout[\s\S]*$/,'')).trim();
const normalizeGoal=new Function(fnSource+'; return normalizeGoal;')();
const serial=o=>JSON.stringify(o,(_k,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v);
const cases=[
 {id:'R1',raw:'Ironman 70.3',known:true},{id:'R2',raw:'70.3',known:true},{id:'R3',raw:'70,3',known:true},
 {id:'R4',raw:'703',known:true},{id:'R5',raw:'IM',known:true},{id:'R6',raw:'Ironman',known:true},
 {id:'R7',raw:'Triathlon Sprint',known:true},{id:'R8',raw:'Sprint',known:true},
 {id:'R9',raw:'Triathlon Olympic',known:true},{id:'R10',raw:'Olympic',known:true},
 {id:'R11',raw:'5 km',known:true},{id:'R12',raw:'10 km',known:true},{id:'R13',raw:'semi-marathon',known:true},
 {id:'R14',raw:'Marathon',known:true},{id:'R15',raw:'Trail Ultra',known:true},{id:'R16',raw:'Cycling',known:false},
 {id:'R17',raw:'unknown event',known:false},{id:'R18',raw:'',known:false},{id:'R19',raw:null,known:false}
];
function evaluate(raw){
 const canonical=typeof raw==='string'?normalizeObjectiveKey(raw):null;
 const goals=typeof canonical==='string'?normalizeGoal(canonical):[];
 const sport=deduceSportMainFromGoal(canonical);
 const distance=typeof canonical==='string'?goalDistance(canonical):null;
 let prediction=null,error=null;
 try { prediction=typeof canonical==='string'?predictRaceDurationMin({objective:canonical,ambition:'perf',raceChronos:null}):null; } catch(e) { error=String(e?.message||e); }
 return {raw,canonical,goals,sport,distance,prediction:error?null:{source:prediction?.source??null,duration:prediction?.targetRaceDurationMin??null},error};
}
const rows=cases.map(c=>{const before=serial(c);const out=evaluate(c.raw);assert.equal(serial(c),before,c.id+' non-mutation');return {...c,out};});
assert.ok(rows.every(r=>r.out.error==null));
const knownEmpty=rows.filter(r=>r.known && r.out.goals.length===0).map(r=>r.id);
const triSportMismatch=rows.filter(r=>r.out.distance?.tri===true && r.out.sport!=='tri').map(r=>r.id);
console.log(serial({fixtureDate:today,rows,divergences:{knownEmpty,triSportMismatch},checks:{filter:rows.length,nonMutation:rows.length,authorityAllowed:0,blobs:Object.keys(manifest).length}}));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
