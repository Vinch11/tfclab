/** R31: QA of exact native paired durability selection and running Compass. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/src/lib/diagnostic/durabilityDay.ts": "30c353eed6e20dec7c4096cedd6595e7291d833d",
  "stable/src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "stable/src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "stable/src/engines/diagnostic/runningCompassDiagnostic.ts": "ae8788587ed9b6391fc2ca02fb2b93ce096adfe1",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "stable/src/components/CompassDurability.tsx": "8b4b71522b297308f2f19de0836703939d19bf57",
  "stable/src/lib/coachingCompass/presentation.ts": "3cf43429fdc71942c4489854d7d9f1cceb7cb9fe",
  "stable/src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "stable/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "stable/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "stable/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "stable/src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "stable/src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "stable/src/lib/runningEconomySnapshot.ts": "0c1fff4102f857115378012849ab1761b77170d6",
  "stable/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "branch/src/lib/diagnostic/durabilityDay.ts": "30c353eed6e20dec7c4096cedd6595e7291d833d",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "branch/src/components/SnapshotManager.tsx": "892cecd8c487cd93f46dc9d16578a1c237b08a8b",
  "branch/src/components/CompassDurability.tsx": "0498a36f8488cb1970dc47778fdf3b1ea326a75e",
  "branch/src/lib/coachingCompass/presentation.ts": "3cf43429fdc71942c4489854d7d9f1cceb7cb9fe",
  "branch/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "branch/src/engines/diagnostic/runningCompassDiagnostic.ts": "ae8788587ed9b6391fc2ca02fb2b93ce096adfe1",
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "stable/src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "stable/src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "stable/supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "stable/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=n=>src[Object.keys(src).find(p=>p.startsWith('stable/')&&path.basename(p).replace(/\.tsx?$/,'')===n)];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z31-'));
const write=(n,ts)=>fs.writeFileSync(path.join(tmp,n+'.mjs'),stripTypeScriptTypes(ts.replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }'),{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+path.basename(p).replace(/\.(mjs|ts)$/,'')+'.mjs"'));
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
try{
 for(const n of ['referenceSnapshot','criticalEfforts','criticalMetrics','nolioV2Records','daySnapshot','thresholdOrigin','vlamaxTargets','ambitionLevel','normalizeObjectiveKey','prescriptionDiscipline','repairSportingEquivalence','limiterPrescription','targetCalibration','criticalSpeedVma','criticalSpeedVmaReference','fieldHold','testMeasurementReview','durabilityDecoupling','physiologicalTargets','unifiedLimiterDetection','durabilityDay','runningCompassDiagnostic','runningEconomySnapshot'])write(n,S(n));
 for(const p of ['src/lib/diagnostic/durabilityDay.ts','src/lib/coachingCompass/presentation.ts','src/engines/diagnostic/computeDiagnostic.ts','src/engines/diagnostic/runningCompassDiagnostic.ts'])assert.equal(src['stable/'+p],src['branch/'+p]);
 for(const side of ['stable/','branch/']){
  assert.match(src[side+'src/lib/diagnostic/dashboardAnalysis.ts'],/durabilityPairs: latestPairs\(tests, athlete\.id\),/);
  assert.match(src[side+'src/components/SnapshotManager.tsx'],/latestPairs\(tests, athleteId\)\.flatMap/);
  assert.match(src[side+'src/components/CompassDurability.tsx'],/Durabilité après effort prolongé/);
  assert.match(src[side+'src/components/CompassDurability.tsx'],/pair\.context/);
 }
 assert.equal(src['stable/src/components/CompassDurability.tsx'].replace('compass-durability-card ',''),src['branch/src/components/CompassDurability.tsx']);
 assert.match(S('presentation'),/key: 'tte', label: 'Tenue au seuil · TTE'/);
 const adapter=S('computeDiagnostic').match(/detectUnifiedLimiter\(\{[\s\S]*?\}\)/)?.[0];
 assert.ok(adapter); assert.doesNotMatch(adapter,/durabilityDecoupling/); assert.match(adapter,/economyScore: input\.runEconomyScore/);
 const {latestPairs,pairedDecoupling,intensity,durabilityPlanSession,durabilityProtocol}=await get('durabilityDay');
 const {computeRunningCompassDiagnostic}=await get('runningCompassDiagnostic');
 const {computeRunEconomyScore}=await get('runningEconomySnapshot');
 const {detectUnifiedLimiter}=await get('unifiedLimiterDetection');
 const day='2026-12-29',id='synthetic-A';
 const row=(v={},athlete_id=id,type=durabilityProtocol)=>({athlete_id,type,raw:{day:'2026-12-20',sport:'run',between:60,target:'5:00',early:'5:00',late:'5:00',hr1:140,hr2:154,rpe1:3,rpe2:5,context:'Conditions not independently verified',...v}});
 const cases=[
 ['R01','run',[row()],'2026-12-20',100*(1-140/154),false,false],
 ['R02','bike',[row({sport:'bike',between:120,target:'200',early:'200',late:'200'})],'2026-12-20',100*(1-140/154),false,false],
 ['R03','run',[row({late:'6:00',hr2:140})],'2026-12-20',100/6,true,false],
 ['R04','bike',[row({sport:'bike',between:120,target:'200',early:'200',late:'300',hr2:140})],'2026-12-20',-50,true,false],
 ['R05','run',[row(),row({day:'2027-01-02'})],'2026-12-20',100*(1-140/154),false,false],
 ['R06','run',[row({day:'2027-01-02'})],null,null,false,false],
 ['R07','run',[row({day:'2026-02-30'})],null,null,false,false],
 ['R08','run',[row(),row({day:'2026-12-28'},'synthetic-B'),row({day:'2026-12-28'},id,'other-protocol')],'2026-12-20',100*(1-140/154),false,false],
 ['R09','run',[row({sport:'bike',between:120,target:'200',early:'200',late:'200'})],null,null,false,false],
 ['R10','run',[row({context:' '})],null,null,false,false],
 ['R11','run',[row({between:1})],'2026-12-20',100*(1-140/154),false,true],
 ['R12','run',[row({context:'Chaleur et interruption entre blocs'})],'2026-12-20',100*(1-140/154),false,false]
 ];
 const defaultBetween=sport=>durabilityPlanSession(sport).structuredWorkout[2].step_duration_value/60;
 assert.equal(defaultBetween('run'),60);assert.equal(defaultBetween('bike'),120);
 const out=[];
 for(const [caseId,sport,rows,expectedDay,expectedPct,expectedMismatch,expectedShort] of cases){
  const native=latestPairs(rows,id).find(p=>p.sport===sport)??null;
  const pair=latestPairs(rows,id,day).find(p=>p.sport===sport)??null;
  const pct=pair?pairedDecoupling(pair):null;
  const candidate=pair?{pair,pct,targetMismatch:[pair.early,pair.late].some(v=>intensity(sport,v)!==intensity(sport,pair.target)),shorterThanNativeDefault:pair.between<defaultBetween(sport),comparability:'à vérifier',classification:null,prescription:null}:null;
  assert.equal(pair?.day??null,expectedDay,caseId);
  if(expectedPct===null)assert.equal(pct,null,caseId); else assert.ok(Math.abs(pct-expectedPct)<1e-8,caseId);
  assert.equal(candidate?.targetMismatch??false,expectedMismatch,caseId);
  assert.equal(candidate?.shorterThanNativeDefault??false,expectedShort,caseId);
  if(candidate){assert.equal(candidate.pair.context,pair.context);assert.equal(candidate.classification,null);assert.equal(candidate.prescription,null);}
  out.push({caseId,sport,nativeDay:native?.day??null,nativePct:native?pairedDecoupling(native):null,expectedDay,candidateDay:pair?.day??null,pct,mismatch:expectedMismatch,shorterThanDefault:expectedShort,context:pair?.context??null});
 }
 const rank=[];
 for(const objectif of ['10K','Marathon']){
  const base={objectif,ambition:'competitor',age:40,vma:15,vo2max:52,vo2Source:'test_labo',paceThresholdSecPerKm:270,vlamax:null,tte:{tte_min:35,source:'observed'}};
  const getUnified=score=>detectUnifiedLimiter({objectif,ambition:'competitor',age:40,sex:null,sportFocus:'run',vma:15,vo2max:52,ftpKg:null,vlamax:null,wprimeKj:null,tte:35,tteSource:'observed',fatmax:null,economyScore:score,availabilityScore:null,hasHealthAlerts:false});
  const absent=computeRunningCompassDiagnostic({...base,economy:null,drift:null}),unifiedAbsent=getUnified(null);
  for(const drift of [3,6,9,null]){
   const score=drift===null?null:computeRunEconomyScore({paceSec:270,hr:126,durationMin:60,driftPct:drift,fcMax:180}).score;
   const d=computeRunningCompassDiagnostic({...base,economy:score,drift});
   assert.deepEqual(d.priorities,absent.priorities);assert.deepEqual(d.axes.find(a=>a.key==='tte'),absent.axes.find(a=>a.key==='tte'));
   assert.ok(!d.axes.some(a=>a.key==='durability'));
   const econ=d.observations.find(s=>s.startsWith('Économie course')),dec=d.observations.find(s=>s.startsWith('Découplage course'));
   assert.equal(!!econ,score!==null);assert.equal(!!dec,drift!==null);
   const u=getUnified(score),g=u.gapAnalysis.find(x=>x.metric==='Économie');
   rank.push({objectif,drift,score,priorities:d.priorities.map(p=>p.key),tte:d.axes.find(a=>a.key==='tte').value,econ:econ??null,dec:dec??null,unifiedPrimary:u.primaryLimiter,unifiedPrimarySame:u.primaryLimiter===unifiedAbsent.primaryLimiter,economyImpact:g?.weightedImpact,unifiedCategories:u.categoryRanking.map(c=>c.category)});
  }
 }
 console.log(JSON.stringify({reference:'ad01e92b6ba3635c85a87af1ceb7eef97c4941e7',protocol:'c7f5bd449dbc80400496427743451c17d5ef267d',pairs:{n:out.length,nativeSelectionPass:out.filter(x=>x.nativeDay===x.expectedDay).length,candidateSelectionPass:out.filter(x=>x.candidateDay===x.expectedDay).length,observations:out.filter(x=>x.pct!==null).length,details:out},rank:{n:rank.length,priorityAndTtePass:rank.length,primarySame:rank.filter(x=>x.unifiedPrimarySame).length,details:rank},static:{unboundedDashboardAndSnapshot:true,pairNotPassedToUnifiedAdapter:true,legacyRadarRelabelsTte:true},scope:'synthetic QA (no physiology or coaching validation)'},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
