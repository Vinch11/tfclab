import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const manifest={
  "src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "supabase/functions/ai-training-plan/vlamaxTargets.ts": "245a1dca9459b95de2d410dbc7dc93fcf33e1fb4",
  "supabase/functions/ai-training-plan/index.ts": "5b1c61326f31ab6afd079d005a747a7f74349a74",
  "supabase/functions/ai-training-plan/jsonPlanHandler.ts": "56827afe2166dcb690459d645efc98780ad03dfd",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce"
};
const root=resolve(process.argv[2]??'.'),src={};
for(const [p,sha] of Object.entries(manifest)){
 const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
 const n=p.includes('ai-training-plan/vlamaxTargets')?'edgeVlamaxTargets':basename(p).replace(/\.tsx?$/,'');src[n]=b.toString();
}
const L=(n,a,b=a)=>src[n].split('\n').slice(a-1,b).join('\n');
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z19-'));
const write=(n,s)=>writeFileSync(join(tmp,n+'.mjs'),stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+basename(p).replace(/\.(mjs|ts)$/,'')+'.mjs"'));
for(const n of ['referenceSnapshot','criticalEfforts','criticalMetrics','nolioV2Records','daySnapshot','thresholdOrigin','vlamaxTargets','ambitionLevel','normalizeObjectiveKey','prescriptionDiscipline','repairSportingEquivalence','limiterPrescription','targetCalibration','criticalSpeedVma','criticalSpeedVmaReference','fieldHold','testMeasurementReview','durabilityDecoupling','edgeVlamaxTargets'])write(n,src[n]);
for(const n of ['physiologicalTargets','unifiedLimiterDetection'])write(n,src[n].replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }'));
assert.match(src.AITrainingPlanPage,/buildPlanAthleteDataFromDiagnostic\(diagnostic\)/);
assert.match(src.useAITrainingPlan,/body: JSON.stringify\(\{\s*athleteData,\s*planConfig: planConfigWithQuota,/);
assert.match(src.index,/buildUserPrompt\(athleteData, planConfig, catalogDurationStats\)/);
assert.match(src.jsonPlanHandler,/buildUserPrompt\(athleteData, planConfig, catalogDurationStats, true\)/);
assert.match(src.computeDiagnostic,/vlamaxSource: vlamax.v2\?.source \?\? vlamax.source/);
assert.match(src.promptHelpers,/const vlmCurrent = data.vlamax \?\? data.vlamaxRun \?\? null/);
write('transport',L('planConfigBuilder',36,63));
write('prompt',`
import {getVLamaxRangeForPlan} from './edgeVlamaxTargets.mjs';
export function aerobic(data){
 const lines=[];
 ${L('promptHelpers',1933,1938)}
 return lines;
}
export function glycolytic(data,config){
 const lines=[];
 ${L('promptHelpers',2013,2033)}
 return {lines,vlmRange,sportForVlamax,vlmCurrent};
}
`);
try{
const {detectUnifiedLimiter}=await import(pathToFileURL(join(tmp,'unifiedLimiterDetection.mjs')));
const {rankPrescriptionGaps}=await import(pathToFileURL(join(tmp,'limiterPrescription.mjs')));
const {buildPlanAthleteDataFromDiagnostic}=await import(pathToFileURL(join(tmp,'transport.mjs')));
const {aerobic,glycolytic}=await import(pathToFileURL(join(tmp,'prompt.mjs')));
const {getVLamaxRangeForPlan}=await import(pathToFileURL(join(tmp,'edgeVlamaxTargets.mjs')));
const contexts=[['10K','10K','run'],['Marathon','Marathon','run'],['IM','IM','tri'],['StartToRun','StartToRun','run'],['Marathon','IM','run']];
const modes=['estimate-high','estimate-low','measured-high','measured-low','estimate-middle','absent','other'];
const vals={'estimate-high':.90,'estimate-low':.12,'measured-high':.90,'measured-low':.12,'estimate-middle':.40,'absent':null,'other':null};
const result={cases:0,native:{directions:0,high:0,low:0,absentRankDirections:0,rawTargets:0,bikeLabelForRun:0,vo2Unqualified:0,otherSportFallback:0,cycleTargetMismatch:0,admittedVlaRank:0},candidate:{directions:0,targets:0,unqualifiedVo2:0,unqualifiedVla:0,compatibleObservations:0,otherCasesNoValue:0,sourcePreserved:0,otherAerobicLinesUnchanged:0,rankUnchanged:0,transportUnchanged:0},byMode:{},byContext:{},examples:[]};
for(const [cycle,final,focus] of contexts)for(const mode of modes){
 const vla=vals[mode], measured=mode.startsWith('measured'), obsSport=focus==='run'?'run':'bike';
 const vo2=mode==='absent'?null:49;
 const vlaRun=focus==='run'?vla:(mode==='other'?.90:null);
 const provenance={vlamax:{value:mode==='other'?.90:vla,sport:mode==='other'?(obsSport==='run'?'bike':'run'):obsSport,origin:measured?'test_labo':mode==='absent'?'none':mode==='other'?'other_sport':'estimated'},vo2:{value:vo2,sport:mode==='other'?(obsSport==='run'?'bike':'run'):obsSport,origin:measured?'independent_lab':mode==='absent'?'none':mode==='other'?'other_sport':'estimated'}};
 const evidence=JSON.stringify(provenance);
 const raw={vo2max:vo2,vma:14,ftp:210,weightKg:70,ftpKg:3,vlamax:vla,vlamaxRun:vlaRun,vlamaxSource:measured?'test_labo':vla!=null?'estimated':'unknown',wprimeKj:null,tte:35,tteSource:'observed',fatmax:null,economyScore:null,availabilityScore:null,hasHealthAlerts:false,objectif:cycle,sportFocus:focus,ambition:'competitor',age:40,sex:null,athleteName:'Synthetic',css:null};
 const diag=detectUnifiedLimiter(raw);
 const rank=rankPrescriptionGaps(diag.gapAnalysis,cycle).map(g=>g.metric);
 const diagFrozen=JSON.stringify(diag),rawFrozen=JSON.stringify(raw);
 const data=buildPlanAthleteDataFromDiagnostic({_rawInput:raw,effectifs:{vlamax:{value:vla},tte:{tte_min:35}}});
 // Actual JSON transport drops undefined fields. No live athlete data or request.
 const wire=JSON.parse(JSON.stringify(data));const wireFrozen=JSON.stringify(wire);
 const cfg={objective:final,catalogObjective:cycle,ambition:'competitor',identifiedLimitersRaw:rank};
 const nA=aerobic(wire), nG=glycolytic(wire,cfg);
 const nativeDirection=nG.lines.some(x=>x.includes('travail de capacité glycolytique requis')||x.includes('priorité VLamax↓'));
 const high=nG.lines.some(x=>x.includes('priorité VLamax↓')),low=nG.lines.some(x=>x.includes('travail de capacité glycolytique requis'));
 const inRank=rank.includes('VLamax'),offRank=nativeDirection&&!inRank;
 const vo2Label=nA.some(x=>x.startsWith('- VO₂max :'));
 const wrongLabel=focus==='run'&&vla!=null&&nG.lines.some(x=>x.startsWith('- VLamax vélo :'));
 const mismatch=JSON.stringify(nG.vlmRange)!==JSON.stringify(getVLamaxRangeForPlan(cycle,'competitor',obsSport));
 result.cases++;
 for(const [k,v] of Object.entries({directions:nativeDirection,high,low,absentRankDirections:offRank,rawTargets:nG.lines.some(x=>x.includes('Cible VLamax pour')),bikeLabelForRun:wrongLabel,vo2Unqualified:vo2Label,otherSportFallback:mode==='other'&&nG.vlmCurrent!=null,cycleTargetMismatch:cycle!==final&&mismatch,admittedVlaRank:inRank}))result.native[k]+=+v;
 const m=result.byMode[mode]??={cases:0,directions:0,outsideRank:0,rank:0,unqualifiedVO2:0};m.cases++;m.directions+=+nativeDirection;m.outsideRank+=+offRank;m.rank+=+inRank;m.unqualifiedVO2+=+vo2Label;
 const c=result.byContext[cycle+'→'+final]??={cases:0,directions:0,outsideRank:0,wrongLabel:0,cycleTargetMismatch:0};c.cases++;c.directions+=+nativeDirection;c.outsideRank+=+offRank;c.wrongLabel+=+wrongLabel;c.cycleTargetMismatch+=+(cycle!==final&&mismatch);
 // Candidate only replaces the two tested direct blocks. Retains observation in the immutable review; no changes to any other rank or data.
 const candA=nA.filter(x=>!x.startsWith('- VO₂max :'));
 const candG=['\n#### Glycolytique – observation de bilan'];
 if(measured){
  candA.push('- VO₂max : mesure indépendante '+obsSport+' '+vo2+' mL/kg/min (observation).');
  candG.push('- VLamax : bilan indépendant '+obsSport+' '+vla+' mmol/L/s (observation, aucune consigne à partir de ce bloc).');
 }else{
  candA.push('- VO₂max : origine, dépendance ou discipline à vérifier ; pas d’orientation de ce bloc.');
  candG.push('- Profil glycolytique : indéterminé pour la prescription ; observation et méthode conservées dans le dossier, aucune consigne de ce bloc.');
 }
 const cdir=candG.some(x=>x.includes('travail de capacité glycolytique requis')||x.includes('priorité VLamax↓'));
 const ct=candG.some(x=>x.includes('Cible VLamax pour'));
 const uVo2=candA.some(x=>x.startsWith('- VO₂max :')&&/mL\/kg\/min/.test(x)&&!x.includes('mesure indépendante'));
 const uVla=candG.some(x=>/mmol\/L\/s/.test(x)&&!x.includes('bilan indépendant'));
 result.candidate.directions+=+cdir;result.candidate.targets+=+ct;result.candidate.unqualifiedVo2+=+uVo2;result.candidate.unqualifiedVla+=+uVla;
 assert.ok(!cdir&&!ct&&!uVo2&&!uVla);
 if(measured){assert.ok(candA.some(x=>x.includes('mesure indépendante '+obsSport+' '+vo2+' mL/kg/min')));assert.ok(candG.some(x=>x.includes('bilan indépendant '+obsSport+' '+vla+' mmol/L/s')));result.candidate.compatibleObservations++;}
 else {assert.ok(!candA.some(x=>x.includes('mL/kg/min'))&&!candG.some(x=>x.includes('mmol/L/s')));result.candidate.otherCasesNoValue++;}
 assert.equal(JSON.stringify(provenance),evidence);assert.equal(JSON.stringify(raw),rawFrozen);result.candidate.sourcePreserved++;
 assert.deepEqual(candA.filter(x=>!x.startsWith('- VO₂max :')),nA.filter(x=>!x.startsWith('- VO₂max :')));result.candidate.otherAerobicLinesUnchanged++;
 assert.equal(JSON.stringify(diag),diagFrozen);assert.deepEqual(rank,rankPrescriptionGaps(diag.gapAnalysis,cycle).map(g=>g.metric));result.candidate.rankUnchanged++;
 assert.equal(JSON.stringify(wire),wireFrozen);result.candidate.transportUnchanged++;
 if((mode==='estimate-high'||mode==='estimate-low'||mode==='other')&&(cycle==='10K'||cycle==='IM'||cycle==='StartToRun'))result.examples.push({cycle,final,mode,rank:inRank,action:high?'down':low?'up':'none',otherSportFallback:mode==='other'&&nG.vlmCurrent!=null});
}
assert.equal(result.cases,35);assert.equal(result.candidate.compatibleObservations,10);assert.equal(result.candidate.otherCasesNoValue,25);
console.log(JSON.stringify(result,null,2));
}finally{rmSync(tmp,{recursive:true,force:true});}
