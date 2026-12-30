/** Research only: exact native source, no athlete data, no production imports. */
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
let compute, bike, validDate;
try {
  ({computeVLamaxEffectif:compute}=await import(pathToFileURL(join(root,'src/lib/vlamaxEffectif.ts'))));
  ({computeVLamaxBikeV2Enhanced:bike}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxBikeV2Enhanced.ts'))));
  ({validTestDate:validDate}=await import(pathToFileURL(join(root,'src/lib/testMeasurementReview.ts'))));
} finally {hooks.deregister();}
const cut='2026-06-01', athleteId='synthetic';
const ante='2026-05-01', future='2026-06-02';
const common={athlete_id:athleteId,date:ante,created_at:ante,weight_kg:70};
const snapshots={
  velo:{...common,id:'bike-old',sport_main:'bike',ftp:240,pmax_5s:900,p30s_w:510,p60s_w:380,map5min_w:310},
  cap:{...common,id:'run-old',sport_main:'run',vma:18,pace_threshold_sec_per_km:245,sprint_15s_distance:100}
};
const changed={
  velo:{ftp:330,pmax_5s:1100,p30s_w:650,p60s_w:500,map5min_w:395},
  cap:{vma:16,pace_threshold_sec_per_km:285,sprint_15s_distance:115}
};
const metadata = new Set(['id','athlete_id','date','created_at','sport_main']);
const allowedFields = {
  velo:['weight_kg','ftp','pmax_5s','p30s_w','p60s_w','map5min_w','tte_observed_min','protocol_quality','vo2max'],
  cap:['weight_kg','vma','pace_threshold_sec_per_km','sprint_15s_distance','running_power_threshold','running_power_max','running_power_1s','running_power_5s','running_power_30s','running_power_60s','running_power_5min','tte_observed_min_run','protocol_quality']
};
// Local research pilot: snapshot-only, each input row must be supplied with latest
// availability date of all allowed fields. Caller must independently verify these dates
// against the source before admission. This function does NOT authenticate provenance.
export function makeHistoricalInput({sport,athleteId,referenceDate,rows}) {
  if (!['velo','cap'].includes(sport)||!validDate(referenceDate)||!athleteId||!Array.isArray(rows))
    return null;
  const prior = d=>validDate(d)&&d<referenceDate;
  const ss=rows.flatMap(({snapshot:s,availableThrough})=>{
    if(!s||s.athlete_id!==athleteId||s.sport_main!==(sport==='velo'?'bike':'run')||
      !prior(s.date)||!prior(availableThrough)||availableThrough<s.date||
      (s.created_at!=null&&(typeof s.created_at!=='string'||!prior(s.created_at.slice(0,10))||s.created_at.slice(0,10)>availableThrough))) return [];
    return [Object.fromEntries(Object.entries(s).filter(([k])=>metadata.has(k)||allowedFields[sport].includes(k)))];
  });
  return {athleteId,asOf:referenceDate,sportOverride:sport,objectif:'',snapshots:ss,tests:[],previousEffective:null,raceRecords:null,activeSnapshotId:null};
}
const project = r=>({value:r.value,raw:r.rawValue,source:r.source,range:r.range,confidence:r.confidence,sport:r.v2?.sport});
const eq=(a,b)=>JSON.stringify(project(a))===JSON.stringify(project(b));
const row=(s,availableThrough=s.date)=>({snapshot:s,availableThrough});
const outputs=[];
for(const sport of ['velo','cap']){
  const old=snapshots[sport], base={athleteId,asOf:cut,objectif:'',sportOverride:sport,tests:[],snapshots:[old]};
  const baseline=compute(base);
  assert(baseline.value>0&&baseline.source==='estimated','native baseline estimate');
  const late=(date,more={})=>({...old,...changed[sport],...more,id:'extra',date,created_at:date});
  const ref=(date)=>({...old,id:'reference',date,created_at:date,source:'staff',vlamax_source:'lab',
    vlamax_protocol:sport==='velo'?'Sprint lactate bike':'Sprint lactate course',
    ...(sport==='velo'?{vlamax:0.91}:{vlamax_run:0.82})});
  const test=(date,labo)=>({athlete_id:athleteId,sport:sport==='velo'?'bike':'run',date,created_at:date,
      name:labo?'Sprint lactate lab':'Sprint 15s',type:labo?'lab':'field',vlamax:0.89});
  const cases=[
    ['future-snapshot',{snapshots:[old,late(future)]}],
    ['same-day-snapshot',{snapshots:[old,late(cut)]}],
    ['invalid-date-snapshot',{snapshots:[old,late('invalid')]}],
    ['active-future-snapshot',{snapshots:[old,late(future)],activeSnapshotId:'extra'}],
    ['future-lactate-snapshot',{snapshots:[old,ref(future)]}],
    ['same-day-lactate-snapshot',{snapshots:[old,ref(cut)]}],
    ['future-field-test',{tests:[test(future,false)]}],
    ['future-lab-test',{tests:[test(future,true)]}],
    ['undated-previous',{previousEffective:0.9}],
    ['objective-5k',{objectif:'5k'}],
    ['objective-IM',{objectif:'IM'}],
    ...(sport==='velo'?[['objective-ultra-trail',{objectif:'ultra trail'}]]:[]),
  ];
  const protectedBase=compute(makeHistoricalInput({sport,athleteId,referenceDate:cut,rows:[row(old)]}));
  assert(eq(baseline,protectedBase),'clean input differs');
  for(const [name,patch] of cases){
    const params={...base,...patch};
    const direct=compute(params);
    const safe=compute(makeHistoricalInput({sport,athleteId,referenceDate:cut,rows:params.snapshots.map(s=>row(s))}));
    assert(eq(safe,protectedBase),sport+' '+name);
    outputs.push({sport,case:name,nativeChanged:!eq(direct,baseline),valueChanged:direct.value!==baseline.value,
      sourceChanged:direct.source!==baseline.source,rangeChanged:JSON.stringify(direct.range)!==JSON.stringify(baseline.range),
      confidenceChanged:direct.confidence!==baseline.confidence,protectedInvariant:true});
  }
  // An old snapshot carrying a newly acquired field must not slip through.
  const noHistory=compute(makeHistoricalInput({sport,athleteId,referenceDate:cut,rows:[row(old,future)]}));
  assert.equal(noHistory.source,'unknown');
  const unknownDate=compute(makeHistoricalInput({sport,athleteId,referenceDate:cut,rows:[{snapshot:old,availableThrough:null}]}));
  assert.equal(unknownDate.source,'unknown');
  const oldRef=compute(makeHistoricalInput({sport,athleteId,referenceDate:cut,rows:[row({...old,...ref(ante),id:old.id})]}));
  assert(eq(oldRef,protectedBase));
  assert.equal(makeHistoricalInput({sport:null,athleteId,referenceDate:cut,rows:[row(old)]}),null);
}
const bikeFixture={ftp:240,pmax_5s:900,weight_kg:70,p30s_w:510,p60s_w:380,map5min_w:310,protocol_quality:3};
const rawBike=['','5k','IM','ultra trail'].map(objectif=>{const r=bike({...bikeFixture,objectif});return {objectif,value:r.value,range:[r.rangeMin,r.rangeMax],confidence:r.confidence,isOutlier:r.isOutlier??null,clusterId:r.cluster?.clusterId??null}});
console.log(JSON.stringify({kind:'synthetic-software-audit-not-physiological-evidence',nativeRevision:'6921987fd14c43aa63943d45745623b30e43af8e',verifiedFiles:files.size,outputs,rawBike,guardAssertions:8},null,2));
