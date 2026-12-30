/** R30: native score -> diagnostic -> plan transport. Synthetic product QA only. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
 "stable/src/lib/runningEconomySnapshot.ts":"0c1fff4102f857115378012849ab1761b77170d6",
 "stable/src/lib/v2/runMLSSPredictor.ts":"9545cfdf44d485eadc1c1236b9ab1662ffd8ccf4",
 "stable/src/engines/diagnostic/computeDiagnostic.ts":"30247cafe5fe1333ebdc590f3e655f8b9070f531",
 "stable/src/engines/plan/planConfigBuilder.ts":"bb5e868921cf7249dfb5d4441e2912f80d0192dc",
 "stable/supabase/functions/ai-training-plan/promptHelpers.ts":"bf9d25f071690bffe238a48d3325337a4d510607",
 "stable/src/components/SnapshotManager.tsx":"11868aca05e765c79e26140b8667d5e699305c3c",
 "stable/src/lib/diagnostic/athleteDiagnosticInput.ts":"178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
 "stable/src/lib/diagnostic/dashboardAnalysis.ts":"cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
 "stable/src/pages/AITrainingPlanPage.tsx":"c00bc5da6d99aaec2aa47bccf885a36d739e3290",
 "branch/src/components/SnapshotManager.tsx":"892cecd8c487cd93f46dc9d16578a1c237b08a8b",
 "branch/src/lib/diagnostic/athleteDiagnosticInput.ts":"a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
 "branch/src/lib/diagnostic/dashboardAnalysis.ts":"d73a3b5a6a1fe41998cdca0c20297c913d871f9e"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=n=>src[Object.keys(src).find(p=>p.startsWith('stable/')&&path.basename(p).replace(/\.tsx?$/,'')===n)];
const L=(s,i,j)=>s.split('\n').slice(i-1,j).join('\n');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z30-'));
const write=(n,ts)=>fs.writeFileSync(path.join(tmp,n+'.mjs'),stripTypeScriptTypes(ts,{mode:'transform'}));
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
try{
  for(const p of ['src/components/SnapshotManager.tsx','src/lib/diagnostic/athleteDiagnosticInput.ts','src/lib/diagnostic/dashboardAnalysis.ts']){
    const relevant=s=>s.split('\n').filter(l=>/run_economy_score|runEconomyScore|computeRunEconomyScore/.test(l)).map(l=>l.trim());
    assert(eq(relevant(src['stable/'+p]),relevant(src['branch/'+p])),p);
  }
  assert.match(S('SnapshotManager'),/run_economy_score: economyResult.score,/);
  assert.match(S('SnapshotManager'),/run_economy_score: economyResult.score \?\? editingSnapshot.run_economy_score \?\? null/);
  assert.match(S('athleteDiagnosticInput'),/runEconomyScore: activeSnap.run_economy_score/);
  assert.match(S('dashboardAnalysis'),/runEconomyScore: snapshot.run_economy_score \?\? null/);
  assert.match(S('AITrainingPlanPage'),/const data = buildPlanAthleteDataFromDiagnostic\(diagnostic\)/);
  write('economy',S('runningEconomySnapshot'));
  write('predictor',S('runMLSSPredictor'));
  write('diagnostic','import {predictRunMLSSPctFromVLaCE,crossValidateRunMLSS} from "./predictor.mjs";\nexport '+L(S('computeDiagnostic'),401,455));
  write('alert','export function alert(runMLSS){const alerts=[];\n'+L(S('computeDiagnostic'),496,502)+'\nreturn alerts;}');
  write('transport',L(S('planConfigBuilder'),36,63));
  write('prompt','export function prompt(data){const lines=[];\n'+L(S('promptHelpers'),2057,2061)+'\n'+L(S('promptHelpers'),2064,2064)+'\n'+L(S('promptHelpers'),2121,2139)+'\nreturn lines;}');
  const {computeRunEconomyScore,getEconomyPotentielBonus}=await get('economy'),{predictRunMLSSPctFromVLaCE}=await get('predictor');
  const {computeRunMLSSFromInput}=await get('diagnostic'),{alert}=await get('alert'),{buildPlanAthleteDataFromDiagnostic}=await get('transport'),{prompt}=await get('prompt');
  const branches=[];
  for(const paceSec of [270,330]) for(const durationMin of [null,30,45,60]) for(const driftPct of [null,3,6,9]) for(const [hr,fcMax] of [[140,null],[126,180],[148,180],[162,180]]) {
    const input={paceSec,hr,durationMin,driftPct,fcMax};const r=computeRunEconomyScore(input);
    branches.push({input,score:r.score,label:r.label,bonus:getEconomyPotentielBonus(r.score,r.label).bonus});
  }
  assert.equal(branches.length,128);
  const scoreGrid={n:branches.length,min:Math.min(...branches.map(r=>r.score)),max:Math.max(...branches.map(r=>r.score)),
    uniqueScores:[...new Set(branches.map(r=>r.score))].sort((a,b)=>a-b),
    labels:Object.fromEntries(['excellent','good','fragile','unknown'].map(k=>[k,branches.filter(r=>r.label===k).length])),
    bonuses:Object.fromEntries([-4,0,4,8].map(k=>[k,branches.filter(r=>r.bonus===k).length]))};
  const mk=(paceSec,hr,durationMin,driftPct,fcMax)=>({paceSec,hr,durationMin,driftPct,fcMax});
  const inputs=[['A',mk(270,126,60,3,180)],['B',mk(330,162,30,9,180)],['C',mk(330,148,45,6,180)],['D',mk(270,140,null,null,null)]];
  const controls=[['E_missing_pace',mk(null,126,60,3,180)],['F_missing_hr',mk(270,null,60,3,180)]];
  const cases=[];const vma=17;
  function verify({id,input,vla,hasThreshold,control}){
    const scoreResult=computeRunEconomyScore(input);
    // Exact snapshot field, then diagnostic raw projection, with synthetic dependencies.
    const snapshot={run_economy_score:scoreResult.score};
    const pace=hasThreshold?3600/(vma*0.8):null;
    const raw={sportFocus:'run',vma,vlamaxRun:vla,runEconomyScore:snapshot.run_economy_score,paceThresholdSecPerKm:pace};
    const before=JSON.stringify(raw);
    const runMLSS=computeRunMLSSFromInput(raw),diagnostic={_rawInput:raw,runMLSS,effectifs:{vlamax:{value:null},tte:{tte_min:null}}};
    const data=buildPlanAthleteDataFromDiagnostic(diagnostic);
    const originalPrompt=prompt(data).join('\n');
    const originalAlert=alert(runMLSS);
    const prediction=runMLSS?.prediction??null;
    // Internal reference contrast, explicitly not a correct CE for these fictional cases.
    const nominal=predictRunMLSSPctFromVLaCE(vla,200);
    const ceUsed=prediction?Number((200+prediction.trace.ceContribution/(100*0.0021)).toFixed(6)):null;
    // Candidate non-prescriptive projection; no documented CE input in the test. The actual
    // raw score and declared threshold stay untouched; ratio is explicitly not MLSS.
    const ratio=pace===null?null:Number((3600/pace/vma*100).toFixed(1));
    const candidate={score:scoreResult.score,scoreKind:'unitless_field_score',costO2:null,
      thresholdPaceSecPerKm:pace,thresholdSpeedOverVmaPct:ratio,source:pace===null?'none':'declared_pace_ratio',MLSS:null,
      review:prediction!==null?'incompatible_unit_no_ce':'ce_missing'};
    const candidateData=buildPlanAthleteDataFromDiagnostic({...diagnostic,runMLSS:null});
    const candidatePrompt=prompt(candidateData).join('\n');
    const candidateOK=eq(candidateData.runEconomyScore,scoreResult.score)&&eq(candidateData.paceThresholdSecPerKm,pace)&&
       candidateData.runMLSSEffectivePct===null&&candidateData.runMLSSEffectiveSource===null&&
       candidate.thresholdSpeedOverVmaPct===(hasThreshold?80:null)&&
       !candidatePrompt.includes('repère de calibration Z5')&&alert(null).length===0&&before===JSON.stringify(raw);
    const preservation=eq(data.runEconomyScore,scoreResult.score)&&eq(data.paceThresholdSecPerKm,pace);
    const nativeOK=prediction===null&&originalAlert.length===0&&!originalPrompt.includes('repère de calibration Z5')&&preservation;
    cases.push({id,vla,hasThreshold,control,score:scoreResult.score,scoreLabel:scoreResult.label,ceUsed,
      predicted:prediction?.mlssPct??null,nominalCE200:nominal?.mlssPct??null,
      contrastPP:prediction?Number((prediction.mlssPct-nominal.mlssPct).toFixed(1)):null,
      observedRatio:runMLSS?.observedPct??null,effective:runMLSS?.effectivePct??null,effectiveSource:runMLSS?.effectiveSource??null,
      crossSeverity:runMLSS?.crossValidation?.severity??null,warning:originalAlert.length!==0,
      calibration:originalPrompt.includes('repère de calibration Z5'),preservation,nativeOK,candidateOK,
      candidateRatio:candidate.thresholdSpeedOverVmaPct,candidateReview:candidate.review,
      examplePrompt:originalPrompt.split('\n').find(l=>l.includes('ESTIMÉE'))??null});
  }
  for(const [id,input] of inputs) for(const vla of [0.2,0.4,0.6]) for(const hasThreshold of [false,true])verify({id,input,vla,hasThreshold,control:false});
  for(const [id,input] of controls)for(const hasThreshold of [false,true])verify({id,input,vla:0.4,hasThreshold,control:true});
  const count=f=>cases.filter(f).length;
  const rows=cases.filter(x=>!x.control&&!x.hasThreshold);
  const aggregate={n:cases.length,scorePresent:count(x=>!x.control),nativePassing:count(x=>x.nativeOK),candidatePassing:count(x=>x.candidateOK),
    invalidUnitPredictions:count(x=>!x.control&&x.predicted!==null),clampedCE150:count(x=>!x.control&&x.ceUsed===150),
    effectivePredictions:count(x=>x.effectiveSource==='predicted'),calibrationInstructions:count(x=>x.calibration),
    criticalCrossAlerts:count(x=>x.warning),invalidUnitCoherent:count(x=>!x.control&&x.crossSeverity==='ok'),
    observedRatio80:count(x=>x.observedRatio===80),preservation:count(x=>x.preservation),
    controlsNativeOK:count(x=>x.control&&x.nativeOK),
    byVla:[0.2,0.4,0.6].map(v=>({vla:v,scores:rows.filter(x=>x.vla===v).map(x=>x.score),
      uniqueNativePredictions:[...new Set(rows.filter(x=>x.vla===v).map(x=>x.predicted))],
      nominalCE200:rows.find(x=>x.vla===v).nominalCE200,contrastPP:rows.find(x=>x.vla===v).contrastPP}))};
  assert.equal(aggregate.n,28);assert.equal(aggregate.candidatePassing,28);assert.equal(aggregate.preservation,28);assert.equal(aggregate.observedRatio80,14);
  console.log(JSON.stringify({version:'R30',sourceBlobs:Object.keys(manifest).length,scoreGrid,aggregate,cases},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
