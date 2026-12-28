/** Research only, R-A2Z-03; Node 24+. Exact hashed native source, no data, no network. */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
const manifest={
  "src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "src/lib/v2/criticalPowerModel.ts": "51338634dbb8e51b7d2510111f6c8c72ea94e77d",
  "src/lib/v2/unifiedLimiterDetection.ts": "39a6f1e1800481ce823e45b1d327865e250f1945",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49"
};

const root=resolve(process.argv[2]??'.');
const src={};
for(const [p,sha] of Object.entries(manifest)){
  const b=readFileSync(resolve(root,p));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
  src[p]=b.toString('utf8');
}
const L=(p,a,b=a)=>src[p].split('\n').slice(a-1,b).join('\n');
function replace(s,old,next){assert.equal(s.split(old).length,2,'non-unique adaptation: '+old);return s.replace(old,next);}
const temp=mkdtempSync(join(tmpdir(),'tfcl-a2z-cp-'));
const paths={
  ref:'src/lib/referenceSnapshot.ts', refs:'src/lib/effectiveRefs.ts',
  cp:'src/lib/v2/criticalPowerModel.ts', dash:'src/lib/diagnostic/dashboardAnalysis.ts',
  diag:'src/lib/diagnostic/athleteDiagnosticInput.ts', gaps:'src/lib/v2/unifiedLimiterDetection.ts',
  targets:'src/lib/physiologicalTargets.ts', ambition:'src/types/ambitionLevel.ts',
  vlamax:'src/lib/v2/vlamaxTargets.ts', limiter:'src/lib/limiterPrescription.ts',
  norm:'src/lib/normalizeObjectiveKey.ts', discipline:'supabase/functions/_shared/prescriptionDiscipline.ts',
  repair:'supabase/functions/_shared/repairSportingEquivalence.ts'
};
const map={
  '@/lib/referenceSnapshot':'ref','@/types/ambitionLevel':'ambition','./v2/vlamaxTargets':'vlamax',
  '@/lib/normalizeObjectiveKey':'norm','../../supabase/functions/_shared/prescriptionDiscipline':'discipline',
  './repairSportingEquivalence.ts':'repair'
};
const written=[];
function write(name,ts){
  const js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,path)=>{
    if(map[path])return 'from "./'+map[path]+'.mjs"';
    assert.match(path,/^\.\/\w+\.mjs$/,'unexpected runtime import '+path);
    return match;
  });
  const f=join(temp,name+'.mjs');writeFileSync(f,js);written.push(f);
}
const ls=src[paths.refs];
const boundary='import { supabase } from "@/integrations/supabase/client";';
assert.equal(ls.split(boundary).length,2);
const safe=String.raw`
function finiteFit(r){
  return !!r && [r.cp,r.effectiveCP,r.wprime,r.wprimeKJ,r.r2].every(Number.isFinite);
}
function safeCp(s){
  const r=analyzeCriticalPower(s);
  return finiteFit(r)?r:null;
}
`;
function produce(){
  for(const name of ['ref','cp','ambition','vlamax','limiter','norm','discipline','repair'])write(name,src[paths[name]]);
  // Native TS imports a type without the type modifier; Node transform does not elide it.
  write('targets',replace(src[paths.targets],'import { AmbitionLevel, DEFAULT_AMBITION }','import { type AmbitionLevel, DEFAULT_AMBITION }'));
  write('refs',ls.split(boundary)[0]);
  const pre='import { analyzeCriticalPower } from "./cp.mjs";\n'+safe;
  for(const [name,candidate] of [['native',false],['candidate',true]]){
    let dash=L(paths.dash,69,75);
    let diag=L(paths.diag,53,59);
    let dashData=L(paths.dash,148,149),diagData=L(paths.diag,171,172);
    if(candidate){
      dash=replace(dash,'ftp: snapshot.ftp','ftp: effectiveRefs.ftp');
      dash=replace(dash,'analyzeCriticalPower({','safeCp({');
      diag=replace(diag,'analyzeCriticalPower({','safeCp({');
      diagData=replace(diagData,'cpResult?.wprimeKJ ?? null','cpResult && !cpResult.cpBounded ? cpResult.wprimeKJ ?? null : null');
    }
    const dashFtp=candidate?'effectiveRefs.ftp':'snapshot.ftp';
    write(name,pre+
      'export function dashboard(snapshot,effectiveRefs){\n'+dash+'\nreturn {ftp:'+dashFtp+',fit:cpResultForLimiter,input:{\n'+dashData+'\n}};}\n'+
      'export function diagnostic(activeSnap,refs){\n'+diag+'\nreturn {ftp:refs.ftp,fit:cpResult,input:{\n'+diagData+'\n}};}\n');
  }
  write('gap',
    'import { normalizeObjective } from "./targets.mjs";\n'+
    L(paths.gaps,410,421)+'\n'+L(paths.gaps,440,449)+'\n'+L(paths.gaps,457,460)+'\n'+L(paths.gaps,468,472)+'\n'+
    'export function gap(input,objective){const normalized=normalizeObjective(objective);const weights=getWeights(objective);const gapAnalysis=[];\n'+
    L(paths.gaps,714,754)+'\nreturn gapAnalysis[0];}\n');
}
const load=name=>import(pathToFileURL(join(temp,name+'.mjs')).href);
const curve=(wp)=>({pmax_5s:1000,p30s_w:250+wp/30,p60s_w:250+wp/60,map5min_w:250+wp/300});
const scenarios=[
  [240,null],[230,null],[229,null],[225,null],[224,null],
  [270,null],[271,null],[275,null],[276,null],
  [null,null],[null,240],[null,225],[null,275],
  [240,225],[550,240],[240,null,15000],[240,null,4000],
  [240,null,45000],[240,null,46000],
  [240,null,9000,{p30s_w:null}],
  [240,null,9000,{p30s_w:-1,p60s_w:null}],
  [240,null,9000,{p30s_w:Infinity}],
  [240,null,9000,{pmax_5s:1500}],
  [225,null,9000,{},'Marathon']
];
const finiteFit=r=>!!r&&[r.cp,r.effectiveCP,r.wprime,r.wprimeKJ,r.r2].every(Number.isFinite);
const sameFitState=(a,b)=>a===null&&b===null||!!a&&!!b&&a.effectiveCP===b.effectiveCP&&a.cpBounded===b.cpBounded&&a.dataQuality===b.dataQuality;
const expectGap=(v,quality)=>quality==='implausible'||(quality==='suspect'&&v!==null&&v<5)||(v!==null&&v<3)?null:v;
function formatFit(f){return f&&{cp:f.cp,effectiveCP:f.effectiveCP,wprime:f.wprime,wprimeKJ:f.wprimeKJ,r2:f.r2,cpBounded:f.cpBounded,quality:f.dataQuality};}
try{
  produce();
  const [{getEffectiveRefs},{analyzeCriticalPower},native,candidate,{gap},{canGuidePrescription,rankPrescriptionGaps}]=await Promise.all(
    ['refs','cp','native','candidate','gap','limiter'].map(load));
  const result={native:[],candidate:[]};
  for(let n=0;n<scenarios.length;n++){
    const [ftp,profileFtp,wp=9000,change={},objective='IM']=scenarios[n];
    const athlete={id:'synthetic',active_snapshot_id:'s',refs:{ftp:profileFtp}};
    const snapshot={id:'s',athlete_id:'synthetic',date:'2026-12-01',ftp,...curve(wp),...change};
    const refs=getEffectiveRefs(athlete,[snapshot]);
    const reference=analyzeCriticalPower({...snapshot,ftp:refs.ftp});
    const expectedFit=finiteFit(reference)?reference:null;
    const expectAbsent=n===20||n===21;
    assert.equal(expectedFit===null,expectAbsent,'analytic reference admission '+(n+1));
    const expectW=expectedFit&&!expectedFit.cpBounded?expectedFit.wprimeKJ:null;
    const expectedQuality=expectedFit?.dataQuality??null;
    const expectedGap=expectGap(expectW,expectedQuality);
    for(const [kind,variant] of [['native',native],['candidate',candidate]]){
      const row={case:n+1,objective,ref:{ftp:refs.ftp,source:refs.sources.ftp,fit:formatFit(expectedFit)},surfaces:{}};
      for(const [name,fn] of Object.entries(variant)){
        const obs=fn(snapshot,refs);
        const g=gap({...obs.input,ambition:'competitor'},objective);
        const can=canGuidePrescription(g,objective);
        const ranked=rankPrescriptionGaps([g],objective).length;
        const checks={
          ftp:obs.ftp===refs.ftp,
          fit:expectAbsent?obs.fit===null:finiteFit(obs.fit)&&Math.abs(obs.fit.cp-250)<=1&&Math.abs(obs.fit.wprime-wp)<=1,
          state:sameFitState(obs.fit,expectedFit),
          observation:obs.input.wprimeKj===expectW&&g.value===expectedGap,
          rank:!can&&ranked===0
        };
        row.surfaces[name]={ftp:obs.ftp,fit:formatFit(obs.fit),input:obs.input,
          gap:{value:g.value,status:g.status,weightedImpact:g.weightedImpact,prescriptionApplicable:g.prescriptionApplicable},
          canGuide:can,ranked,checks};
      }
      result[kind].push(row);
    }
  }
  function summarize(rows){
    const checks={ftp:0,fit:0,state:0,observation:0,rank:0}, perSurface={},divergences={ftp:0,fitState:0,input:0,gap:0};
    let finiteMismatch=0,total=0,positive=0,nonfinite=0,ranked=0;
    for(const row of rows){
      const a=row.surfaces.dashboard,b=row.surfaces.diagnostic;
      divergences.ftp+=Number(a.ftp!==b.ftp);
      divergences.fitState+=Number(JSON.stringify(a.fit)!==JSON.stringify(b.fit));
      divergences.input+=Number(!Object.is(a.input.wprimeKj,b.input.wprimeKj)||a.input.cpDataQuality!==b.input.cpDataQuality);
      divergences.gap+=Number(!Object.is(a.gap.value,b.gap.value)||a.gap.status!==b.gap.status||!Object.is(a.gap.weightedImpact,b.gap.weightedImpact));
      for(const [name,s] of Object.entries(row.surfaces)){
        perSurface[name]??={positive:0,admitted:0,nonfinite:0,passed:0,failedCases:[]};
        let ps=perSurface[name], pass=Object.values(s.checks).filter(Boolean).length;
        ps.passed+=pass;
        if(pass!==5)ps.failedCases.push(row.case);
        for(const [key,value] of Object.entries(s.checks)){checks[key]+=Number(value);total+=Number(value);}
        if(s.gap.weightedImpact>0){positive++;ps.positive++;}
        if(s.ranked){ranked++;ps.admitted++;}
        if(s.fit&&[s.fit.cp,s.fit.wprime,s.fit.r2].some(x=>!Number.isFinite(x))){nonfinite++;ps.nonfinite++;}
      }
    }
    return {checks,total,denominator:rows.length*2*5,divergences,positive,ranked,nonfinite,perSurface};
  }
  const summary=Object.fromEntries(Object.entries(result).map(([k,v])=>[k,summarize(v)]));
  console.log(JSON.stringify({version:'R-A2Z-03',summary,cases:result},(_k,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v,2));
  if(summary.candidate.total!==240)process.exitCode=1;
}finally{rmSync(temp,{recursive:true,force:true});}
