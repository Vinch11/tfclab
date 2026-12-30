/** Research only: exact native source, no athlete data; scale dependency audit, no production imports. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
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

let compute,bike,category;
try {
  ({computeVLamaxEffectif:compute}=await import(pathToFileURL(join(root,'src/lib/vlamaxEffectif.ts'))));
  ({computeVLamaxBikeV2Enhanced:bike,getVLamaxV2EnhancedCategory:category}=await import(pathToFileURL(join(root,'src/lib/v2/vlamaxBikeV2Enhanced.ts'))));
} finally {hooks.deregister();}

const replayPath=join(root,'research/historical-physiology/gIndexLocalCoachReplay.mjs');
const replayBytes=readFileSync(replayPath);
assert.equal(createHash('sha1').update('blob '+replayBytes.length+'\0').update(replayBytes).digest('hex'),'775a24b2871808f59266dfc6cd0cc83c32b1f62d');
const masses=[50,60,70,80,90,100,110,120],families=[150,220,400];
let checks=0; const check=fn=>{fn();checks++;};
const eq=(a,b)=>Math.abs(a-b)<1e-8;
const rnd=(x,p=6)=>Number(x.toFixed(p));
const day='2026-05-01',asOf='2026-06-01';
const specs={ftp:['W','ftp_assessed'],p30s_w:['W','maximal_cycling_30s_mean'],p60s_w:['W','maximal_cycling_60s_mean'],map5min_w:['W','maximal_cycling_5min_mean'],weight_kg:['kg','body_mass']};
const locks=['scientificAdmission','diagnosticPermission','limiterPermission','planPermission','externalAiExportPermission'];
const rows=[];
for(const mode of ['proportional','mass_only'])
for(const wkg of families)
for(const mass of masses){
 const scale=mode==='proportional'?mass:80;
 const vals={ftp:3.9*scale,p30s_w:(4+wkg/30)*scale,p60s_w:(4+wkg/60)*scale,map5min_w:(4+wkg/300)*scale,weight_kg:mass};
 const ratios=[vals.p30s_w/vals.ftp,vals.p60s_w/vals.ftp,vals.ftp/vals.map5min_w];
 check(()=>assert.ok(eq(ratios[0],(4+wkg/30)/3.9)&&eq(ratios[1],(4+wkg/60)/3.9)&&eq(ratios[2],3.9/(4+wkg/300))));
 if(mode==='proportional')check(()=>assert.ok(eq(vals.ftp/mass,3.9)&&eq(vals.p30s_w/mass,4+wkg/30)&&eq(vals.p60s_w/mass,4+wkg/60)&&eq(vals.map5min_w/mass,4+wkg/300)));
 else check(()=>assert.ok(eq(vals.ftp,3.9*80)&&eq(vals.p30s_w,(4+wkg/30)*80)&&eq(vals.p60s_w,(4+wkg/60)*80)&&eq(vals.map5min_w,(4+wkg/300)*80)));
 const r=bike({...vals,protocol_quality:3,objectif:''});
 const c=r.components, cp=c?.cpResult;
 check(()=>assert.ok(c&&cp));
 check(()=>assert.equal(r.formula,'tfcl_v2_enhanced'));
 check(()=>assert.equal(c.fusion_method,'scoreG_only'));
 check(()=>assert.ok(Math.abs(cp.cp-4*scale)<=1&&Math.abs(cp.wprime-wkg*scale)<=1));
 check(()=>assert.deepEqual(cp.points.filter(p=>p.regressionPoint).map(p=>p.durationSec),[30,60,300]));
 check(()=>assert.deepEqual(cp.points.filter(p=>p.regressionPoint).map(p=>p.powerWatts),[vals.p30s_w,vals.p60s_w,vals.map5min_w]));
 check(()=>assert.deepEqual(cp.points.filter(p=>!p.regressionPoint).map(p=>p.label),['FTP']));
 check(()=>assert.ok(eq(c.r30,ratios[0])&&eq(c.r60,ratios[1])&&eq(c.rfm,ratios[2])));
 const payload={sport:'velo',asOf,snapshotDate:day,availableThrough:day,metrics:Object.fromEntries(Object.entries(vals).map(([k,value])=>[k,{value,unit:specs[k][0],protocol:specs[k][1],observedDate:day,availableDate:day}]))};
 const proc=spawnSync(process.execPath,[replayPath,root],{encoding:'utf8',input:JSON.stringify(payload)});
 check(()=>assert.equal(proc.status,0,proc.stderr));
 const out=JSON.parse(proc.stdout);
 check(()=>assert.equal(out.researchOnly,true));
 for(const k of locks)check(()=>assert.equal(out[k],false));
 check(()=>assert.ok(out.comparison===null&&!(out.validatedDesiredZone!=null)&&!(out.testingDecision!=null)));
 const accepted=out.status==='experimental_arithmetic_only';
 if(accepted){
   check(()=>assert.equal(out.nativePath,'C1'));
   check(()=>assert.ok(Math.abs(out.profile.effective-r.value)<=0.01+1e-9));
   check(()=>assert.equal(out.profile.rangeIsCalibrated,false));
   check(()=>assert.equal(out.profile.physiologicalCategoryAdmitted,false));
   check(()=>assert.ok(out.profile.heuristicRange[0]<=r.rangeMin&&out.profile.heuristicRange[1]>=r.rangeMax));
 } else{
   check(()=>assert.equal(out.status,'indeterminate'));
   check(()=>assert.equal(out.profile,null));
 }
 rows.push({mode,wkg,mass,ratios:ratios.map(x=>rnd(x)),cpW:cp.cp,wprimeKJ:cp.wprimeKJ,wprimeJkg:cp.wprimeJkg,quality:cp.dataQuality,diagnostics:cp.diagnostics.map(d=>d.code),
  point:r.value,centralConvention:category(r.value),W:c.W,scoreG:c.scoreG,confidence:r.confidence,upstreamRange:[r.rangeMin,r.rangeMax],replayStatus:out.status,replayReason:out.reason,
  envelope:accepted?out.profile.heuristicRange:null,ambiguous:accepted?out.profile.nativeCategory===null:null});
}
const summary=(rows)=>{
 const by=(f)=>rows.filter(f).length,points=rows.map(r=>r.point),adj=rows.slice(1).map((r,i)=>({point:r.point!==rows[i].point,band:r.centralConvention!==rows[i].centralConvention,quality:r.quality!==rows[i].quality,refusal:r.replayStatus!==rows[i].replayStatus,direction:rnd(r.point-rows[i].point,2)}));
 return {n:rows.length,pointMin:Math.min(...points),pointMax:Math.max(...points),pointSpread:rnd(Math.max(...points)-Math.min(...points),2),centralConventions:[...new Set(rows.map(r=>r.centralConvention))],
  qualityCounts:Object.fromEntries(['good','suspect','implausible'].map(q=>[q,by(r=>r.quality===q)])),accepted:by(r=>r.replayStatus==='experimental_arithmetic_only'),refused:by(r=>r.replayStatus!=='experimental_arithmetic_only'),ambiguous:by(r=>r.ambiguous===true),
  adjacentChanges:Object.fromEntries(['point','band','quality','refusal'].map(k=>[k,adj.filter(x=>x[k]).length])),adjacentDeltas:adj.map(x=>x.direction)};
};
check(()=>assert.equal(rows.length,48));
const results=Object.fromEntries(['proportional','mass_only'].map(mode=>[mode,Object.fromEntries(families.map(wkg=>[wkg,summary(rows.filter(r=>r.mode===mode&&r.wkg===wkg))]))]));
console.log(JSON.stringify({kind:'synthetic_technical_only',individualEvidenceN:0,version:'C1-absolute-scale-v1',nativeRevision:'6921987fd14c43aa63943d45745623b30e43af8e',verifiedNativeBlobs:files.size,checks,
 arithmeticScaleInvariant:Object.values(results.proportional).every(x=>x.pointSpread===0&&x.adjacentChanges.refusal===0),
 massOnlyPointInvariant:Object.values(results.mass_only).every(x=>x.pointSpread===0),results,rows,scientificAdmission:false,coachingPermission:false},null,2));
