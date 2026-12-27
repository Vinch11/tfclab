/** Research-only native CAP dependency and boundary audit. No athlete data, writes, or network. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';
import { spawnSync } from 'node:child_process';

const root=realpathSync(process.argv[2]??'.');
const nativeRev='6921987fd14c43aa63943d45745623b30e43af8e';
const blobs={
 'src/lib/v2/vlamaxCapEstimator.ts':'30ff208dbac01372914ccc4676bb0048450d3a21',
 'src/lib/v2/vlamaxV2Engine.ts':'4262694b16929c8d758c4be0e8a7aca37762a5b7',
 'src/lib/v2/vlamaxRunV2Enhanced.ts':'38e70cf2f30fe054cffd651abe3fde33dcbdf3c2',
 'src/lib/v2/runningEconomyModel.ts':'dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910',
 'research/historical-physiology/gIndexLocalCoachReplay.mjs':'775a24b2871808f59266dfc6cd0cc83c32b1f62d',
};
const verified=new Set();
for(const [p,sha] of Object.entries(blobs)){
 const path=resolve(root,p), bytes=readFileSync(path);
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha,p);
 verified.add(path);
}
const hook=registerHooks({resolve(spec,ctx,next){
 if(ctx.parentURL?.startsWith(pathToFileURL(root+'/').href)&&spec.startsWith('.')){
  const p=resolve(dirname(fileURLToPath(ctx.parentURL)),spec.endsWith('.ts')?spec:spec+'.ts');
  assert(verified.has(p),'unverified dependency '+p);
  return {url:pathToFileURL(p).href,shortCircuit:true};
 }return next(spec,ctx);
}});
let estimate,category;
try{
 ({estimateVLamaxCap:estimate}=await import(pathToFileURL(resolve(root,'src/lib/v2/vlamaxCapEstimator.ts')).href));
 ({getRunVLamaxCategory:category}=await import(pathToFileURL(resolve(root,'src/lib/v2/vlamaxRunV2Enhanced.ts')).href));
}finally{hook.deregister();}
let assertions=0;
function check(condition,label){assert(condition,label);assertions++;}
const round=v=>Math.round(v*100)/100;
function point(r,vma,d){
 const out=estimate({vma,paceThresholdSecPerKm:3600/(r*vma),...(d===undefined?{}:{sprint15sDistance:d})});
 check(out.method!=='insufficient'&&out.sources.includes('Seuil/VMA'),'native route');
 check(d===undefined?out.sources.length===1:out.sources.length===2&&out.sources.includes('Sprint 15s'),'unexpected contributor');
 return out.value;
}
const expected=r=>round(r>=.95?.22:r<=.70?.72:.72-2*(r-.70));
const a={n:0,identities:0,mismatches:0};
const b={n:0,decreases:0,equals:0,increases:0,centralConventionChanges:0,controlDecreases:0,deltasCounts:{},maxAbsDelta:0};
const nativePoints=new Map();
for(let i=70;i<=95;i++){
 const r=i/100;
 for(const vma of [18,24]){
  a.n++;
  if(point(r,vma)===expected(r))a.identities++;else a.mismatches++;
 }
 const z=point(r,18,138.99),l=point(r,18,139.99),h=point(r,18,140),delta=round(h-l);
 b.n++;
 if(delta<0)b.decreases++;else if(delta===0)b.equals++;else b.increases++;
 b.deltasCounts[delta]=(b.deltasCounts[delta]??0)+1;
 b.maxAbsDelta=Math.max(b.maxAbsDelta,Math.abs(delta));
 if(category(l)!==category(h))b.centralConventionChanges++;
 if(l<z)b.controlDecreases++;
 if(i===80||i===90)nativePoints.set(i,{before:l,at:h});
}
const componentLeft=Math.min(1,Math.max(.2,(-.5066+.01420*140)*.8-.05));
const componentAt=Math.min(1,Math.max(.2,.95*.8-.05));
const exactDelta=(componentAt-componentLeft)*.20/(.65+.20);
const c={monoMatches:0,multiMatches:0,monoRangesChanged:0,multiScenarioPointsChecked:0,details:[]};
const runner=resolve(root,'research/historical-physiology/gIndexLocalCoachReplay.mjs');
function run(i,d,multi){
 const fields={vma:[18,'km/h','vma_test'],pace_threshold_sec_per_km:[3600/(i/100*18),'s/km','running_threshold_pace'],sprint_15s_distance:[d,'m','maximal_running_sprint_15s']};
 const stamp='2026-05-01', asOf='2026-06-01', availableThrough=multi?'2026-05-03':stamp;
 const metrics=Object.fromEntries(Object.entries(fields).map(([k,[value,unit,protocol]],j)=>{
  const date=multi?'2026-05-0'+(j+1):stamp;
  return [k,{value,unit,protocol,observedDate:date,availableDate:date,...(multi?{batteryRef:'probe',sourceRef:'probe-'+j}:{})}];
 }));
 const input={sport:'cap',asOf,availableThrough,metrics,...(multi?{batteryRef:'probe'}:{snapshotDate:stamp})};
 const p=spawnSync(process.execPath,[runner,root,...(multi?['--multiday-audit']:[])],{encoding:'utf8',input:JSON.stringify(input),timeout:20000});
 check(p.status===0,'replay process '+p.stderr);
 const out=JSON.parse(p.stdout);
 for(const key of ['scientificAdmission','diagnosticPermission','limiterPermission','planPermission','externalAiExportPermission'])check(out[key]===false,key);
 check(out.comparison===null&&out.validatedDesiredZone===null&&out.testingDecision===null,'no decision');
 return out;
}
for(const i of [80,90]){
 const detail={ratio:i/100,mono:[],multi:[]};
 for(const [key,d] of [['before',139.99],['at',140]]){
  const ex=nativePoints.get(i)[key],m=run(i,d,false),u=run(i,d,true);
  check(m.status==='experimental_arithmetic_only'&&m.nativePath==='C0','mono route');
  check(u.status==='experimental_snapshot_date_sensitivity_only'&&u.nativePath==='C0','multi route');
  if(m.profile.effective===ex)c.monoMatches++;
  check(m.profile.rangeIsCalibrated===false&&u.rangeIsCalibrated===false,'range not calibrated');
  check(u.profile===null&&u.physiologicalCategoryAdmitted===false,'multi no category');
  check(u.scenarios.length===3,'scenario count');
  if(u.scenarios.every(s=>s.point===ex))c.multiMatches++;
  c.multiScenarioPointsChecked+=u.scenarios.filter(s=>s.point===ex).length;
  detail.mono.push({point:m.profile.effective,heuristicRange:m.profile.heuristicRange,categoryDeterminate:m.profile.category!=='Indéterminé'});
  detail.multi.push({point:u.scenarios[0].point,range:u.scenarios[0].heuristicRange});
 }
 if(JSON.stringify(detail.mono[0].heuristicRange)!==JSON.stringify(detail.mono[1].heuristicRange))c.monoRangesChanged++;
 c.details.push(detail);
}
console.log(JSON.stringify({version:'cap-boundary-audit-v1',nativeRev,blobs,individualEvidenceN:0,assertions,a,b,
 algebra:{componentLeft,componentAt,exactDelta},c,
 criteria:{ratioIdentity:a.identities===52,nondecreasingBoundary:b.decreases===0,control:b.controlDecreases===0,wrapperAgreement:c.monoMatches===4&&c.multiMatches===4},
 scientificAdmission:false,coachingPermission:false},null,2));
