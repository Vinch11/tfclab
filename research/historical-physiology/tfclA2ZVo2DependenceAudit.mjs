import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const manifest={
  "src/pages/BikeTrackDayPage.tsx": "eb5d27eca5f63f07fe510a326a4fd9a23dd269cc",
  "src/pages/TrackDayPage.tsx": "1d1bce45d8f2cc6e66033eedd611f5c01feaae6d",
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
  "src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "src/lib/snapshotTestDays.ts": "a4ef84efcb86c43534e12c63ecec5e8e8d96e386",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "src/lib/aiBrief/briefLimiters.ts": "a4e150d7290a82ef61e12917bec98a58561c6ec2",
  "src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "src/engines/plan/planValidator.ts": "bc5f31f6c43b9654536bd812ef14f32c823e9e53",
  "src/engines/plan/index.ts": "077cd60cae28df2800baa5bd1e87a657cacdf990",
  "src/components/LimiterHierarchyEditor.tsx": "808d475840b1f9aa427b92fa6edf530c3e68e3c2",
  "src/lib/plan/coachProfileOverrides.ts": "009f127bd46c2c8e81d381de122d2d615081a747",
  "integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2"
};
const root=resolve(process.argv[2]??'.'),src={};
for(const [p,sha] of Object.entries(manifest)){const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[basename(p).replace(/\.tsx?$/,'')]=b.toString();}
const L=(n,a,b=a)=>src[n].split('\n').slice(a-1,b).join('\n');
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z18-'));
const write=(n,s)=>writeFileSync(join(tmp,n+'.mjs'),stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+basename(p).replace(/\.(mjs|ts)$/,'')+'.mjs"'));
for(const n of ['referenceSnapshot','criticalEfforts','criticalMetrics','nolioV2Records','daySnapshot','thresholdOrigin','vlamaxTargets','ambitionLevel','normalizeObjectiveKey','prescriptionDiscipline','repairSportingEquivalence','limiterPrescription','targetCalibration','criticalSpeedVma','criticalSpeedVmaReference','fieldHold','testMeasurementReview','durabilityDecoupling'])write(n,src[n]);
for(const n of ['physiologicalTargets','unifiedLimiterDetection'])write(n,src[n].replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }'));
assert.match(src.TrackDayPage,/Estimation TFCL \(3,5 × VMA, Track Day\)/);
assert.match(src.athleteDiagnosticInput,/vo2max: refs.vo2max,/);
assert.match(src.computeDiagnostic,/vo2max: input.vo2max,/);
assert.match(src.AITrainingPlanPage,/pageLimiterOrder:coachLimiterOrder/);
assert.match(src.DetCoachPanel,/client.runDet\(\{action:'generate',input\},signal\)/);
assert.match(src.AITrainingPlanPage,/applyCoachProfileOverrides\(payload, baseConfig, athleteContext\?\.diagnostic\)/);
const slice=(n,a,b)=>{const s=src[n],i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,[n,a,b].join(' '));return s.slice(i,j)};
write('consumers',`
import {CS_LIMITER_METRIC} from './criticalSpeedVma.mjs';
import {canGuidePrescription,rankPrescriptionGaps,resolveCoachLimiterOrder} from './limiterPrescription.mjs';
const pct=(v)=>v.toLocaleString("fr-FR",{maximumFractionDigits:1});
${slice('briefLimiters','const csNote','export function briefLimiters')}
${slice('planConfigBuilder','const METRIC_TO_LIMITER_MAP','// ═══════════════════════════════════════════════════════════════════════════════\n// FORM CONFIG')}
${slice('planConfigBuilder','function buildLimitersRawList','// ═══════════════════════════════════════════════════════════════════════════════\n// PROHIBITIONS')}
${slice('planConfigBuilder','export function computeChantierDurationWeeks','// ═══════════════════════════════════════════════════════════════════════════════\n//',)}
${slice('LimiterHierarchyEditor','export function displayedLimiterOrder','export function LimiterHierarchyEditor')}
${slice('planValidator','function detectLimiterKeyFromMetric','/**\n * Compte, parmi les séances')}
${slice('coachProfileOverrides','export function applyCoachProfileOverrides','  if (payload.metabolicProfile)')}
 return cfg;
}
export function transmit(limiterResult,objective,manual){
 const automatic=rankPrescriptionGaps(limiterResult.gapAnalysis,objective), policy=manual?{limiterOrder:['VO2max','VMA','FTP/kg','TTE']}:undefined;
 const gaps=automatic;
 // Exact native Brief order and result mapping (sprint policy out of scope).
 ${L('briefLimiters',34)}
 const brief=order.map(metric=>gaps.find(g=>g.metric===metric)).filter(Boolean).map(g=>({metric:g.metric,value:g.value,status:g.status,target:g.target}));
 const list=buildLimitersRawList(limiterResult,policy?.limiterOrder);
 const prompt=formatLimitersForPrompt(limiterResult,objective,policy?.limiterOrder);
 const cfg=manual?applyCoachProfileOverrides(policy,{objective,weeksAvailable:12,identifiedLimitersRaw:list,identifiedLimiters:prompt},{limiter:limiterResult}):{identifiedLimitersRaw:list,identifiedLimiters:prompt};
 const detDisplay=displayedLimiterOrder(limiterResult.gapAnalysis,policy?.limiterOrder);
 const validatorKeys=deriveLimiterKeysFromGapAnalysis(limiterResult.gapAnalysis,cfg.identifiedLimitersRaw,cfg.identifiedLimitersRaw);
 return {brief:brief.map(x=>x.metric),ia:cfg.identifiedLimitersRaw,prompt:cfg.identifiedLimiters.filter(x=>/^### Limiteur #.* — VO2max/.test(x)).length,detDisplay,validatorKeys};
}
`);
try{
const {detectUnifiedLimiter}=await import(pathToFileURL(join(tmp,'unifiedLimiterDetection.mjs')));
const {transmit}=await import(pathToFileURL(join(tmp,'consumers.mjs')));
const goals=[['10K','run'],['Marathon','run'],['IM','tri']], modes=['track-derived','bike-derived','measured-compatible','unknown','absent','measured-other'];
const levels=[10,14,18],p5=[220,300,380];
const agg={cases:0,transmissions:0,native:{rank:0,bothLow:0,brief:0,ia:0,prompt:0,detDisplay:0,validatorKeys:0,anyTransmission:0},candidate:{rank:0,bothLow:0,brief:0,ia:0,prompt:0,detDisplay:0,validatorKeys:0,anyTransmission:0},categoryPrimaryChanged:0,detailsChanged:0,impactChanged:0,blocked:0,blockedTransmissions:0,observationsPreserved:0,otherGapsPreserved:0,measuredControls:0,measuredTransmissionsSame:0,absentAutomaticSame:0,byMode:{},byGoal:{},trackCapDoubleCount:0,trackCapCases:0,trackCapBothLow:0,trackCapImpactBonus:[]};
const counts=(bucket,t)=>{const flags={brief:t.brief.includes('VO2max'),ia:t.ia.includes('VO2max'),prompt:t.prompt>0,detDisplay:t.detDisplay.includes('VO2max'),validatorKeys:t.validatorKeys.includes('vo2max')};for(const [k,v] of Object.entries(flags))bucket[k]+=+v;bucket.anyTransmission+=+Object.values(flags).some(Boolean);return flags;};
for(const [goal,focus] of goals)for(const [i,vma] of levels.entries())for(const mode of modes){
 const value=mode==='absent'?null:mode==='bike-derived'?10.8*p5[i]/70+7:3.5*vma;
 const observation=Object.freeze({value,source:mode,sport:mode==='track-derived'?'run':mode==='bike-derived'?'bike':mode==='measured-compatible'?(focus==='run'?'run':'bike'):mode==='measured-other'?(focus==='run'?'bike':'run'):null});
 const raw={vo2max:value,vma,ftpKg:3,vlamax:null,wprimeKj:null,tte:35,tteSource:'observed',fatmax:null,economyScore:null,availabilityScore:null,hasHealthAlerts:false,objectif:goal,sportFocus:focus,ambition:'competitor',age:40,sex:null};
 const blocked=mode!=='measured-compatible';
 const native=detectUnifiedLimiter(raw);
 // Candidate only for directional review; retain immutable observation separately, never promote it as diagnosis.
 const candidate=blocked?detectUnifiedLimiter({...raw,vo2max:null}):detectUnifiedLimiter(raw);
 if(blocked){const g=candidate.gapAnalysis.find(x=>x.metric==='VO2max');g.prescriptionApplicable=false;g.prescriptionNote='VO2: observation séparée; provenance, dépendance ou discipline à vérifier.';}
 agg.cases++;agg.blocked+=+blocked;agg.observationsPreserved+=+(observation.value===value&&raw.vo2max===value);
 const other=d=>d.gapAnalysis.filter(g=>g.metric!=='VO2max');
 assert.deepEqual(other(candidate),other(native));agg.otherGapsPreserved++;
 const gSummary=agg.byGoal[goal]??={cases:0,blocked:0,nativeAny:0,candidateAny:0,primaryChanged:0};gSummary.cases++;gSummary.blocked+=+blocked;
 const row=agg.byMode[mode]??={cases:0,nativeRank:0,nativeBoth:0,nativeAny:0,candidateAny:0,primaryChanged:0,impactChanged:0};row.cases++;
 const hasRank=d=>d.categoryRanking.some(c=>c.metrics.some(g=>g.metric==='VO2max'));
 const impact=d=>d.categoryRanking.find(c=>c.category==='aerobic_power')?.totalImpact??0;
 if(blocked){
 agg.native.rank+=+hasRank(native);agg.candidate.rank+=+hasRank(candidate);row.nativeRank+=+hasRank(native);
 agg.native.bothLow+=+(native.aerobicWeaknessDetail==='both_low');agg.candidate.bothLow+=+(candidate.aerobicWeaknessDetail==='both_low');row.nativeBoth+=+(native.aerobicWeaknessDetail==='both_low');
 const pc=native.primaryLimiter!==candidate.primaryLimiter,ic=impact(native)!==impact(candidate);
 if(mode==='track-derived'&&focus==='run'){
 agg.trackCapCases++;const group=native.categoryRanking.find(c=>c.category==='aerobic_power');
 if(group?.metrics.some(g=>g.metric==='VO2max')&&group.metrics.some(g=>g.metric==='VMA')){agg.trackCapDoubleCount++;agg.trackCapImpactBonus.push(+((impact(native)-impact(candidate)).toFixed(3)));}
 agg.trackCapBothLow+=+(native.aerobicWeaknessDetail==='both_low');
 }
 gSummary.primaryChanged+=+pc;
 agg.categoryPrimaryChanged+=+pc;row.primaryChanged+=+pc;agg.impactChanged+=+ic;row.impactChanged+=+ic;agg.detailsChanged+=+(native.aerobicWeaknessDetail!==candidate.aerobicWeaknessDetail);
 assert.equal(hasRank(candidate),false);assert.notEqual(candidate.aerobicWeaknessDetail,'both_low');
 }else{assert.deepEqual(native,candidate);agg.measuredControls++;}
 for(const manual of [false,true]){
 agg.transmissions++;
 const n=transmit(native,goal,manual),c=transmit(candidate,goal,manual);
 if(blocked){agg.blockedTransmissions++;const nf=counts(agg.native,n),cf=counts(agg.candidate,c);row.nativeAny+=+Object.values(nf).some(Boolean);row.candidateAny+=+Object.values(cf).some(Boolean);gSummary.nativeAny+=+Object.values(nf).some(Boolean);gSummary.candidateAny+=+Object.values(cf).some(Boolean);assert.ok(!Object.values(cf).some(Boolean));}
 else {assert.deepEqual(n,c);agg.measuredTransmissionsSame++;}
 if(mode==='absent'&&!manual){assert.deepEqual(n,c);agg.absentAutomaticSame++;}
 }
}
console.log(JSON.stringify(agg,null,2));
}finally{rmSync(tmp,{recursive:true,force:true});}
