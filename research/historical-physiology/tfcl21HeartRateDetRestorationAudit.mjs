// R43 — synthetic, offline worker and restitution. No real plan or delivery.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';
const expected={"schema":1,"version":"det-ccd8cd85b659da80150ed70a469e4d4a01dfc7a097660e05a97d3db3dcfcb410","entry":"worker.js.gz","encoding":"gzip","bytes":804727,"sha256":"419ff8aca16368f84c1e3dd274eb20db08427faf6592a0b35e157c5e046f8025","workerSha256":"7a8f44c16e1a70e07571aac862771be206300d9d2b3b5b559758cb8f0733fbe1"};
const digest=x=>createHash('sha256').update(x).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=x=>JSON.parse(JSON.stringify(x));


import os from "node:os"; import {pathToFileURL} from "node:url";
const manifest={
  "stable/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "stable/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "stable/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "stable/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "stable/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "stable/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "stable/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "stable/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "stable/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "stable/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "stable/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "stable/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "stable/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "stable/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "stable/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "stable/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "stable/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "stable/supabase/functions/_shared/trainingZonesDefinition.ts": "7ac2cca8a167a70cacf802de96e5c0cfa69cedf8",
  "stable/src/lib/plan/renderIntensities.ts": "c6046378017b422badc5247c6f2b9b68332ae786",
  "stable/src/lib/plan/racePaceText.ts": "51f2fdfc0a5cf887998262e687b8fe93de153cdd",
  "stable/src/lib/plan/trainingZonesMirror.ts": "0a2af227a235c6221420017e65902fcd848282a3",
  "stable/src/lib/plan/refreshPlanValues.ts": "ab160cb234fd75ec117cf31855cbac8e68edd1b0",
  "stable/public/__det/v1/manifest.json": "e0a22937d55ba82d8d73aa429401fe45df0a5ddf",
  "stable/public/__det/v1/worker.js.gz": "f997ee5a99943a49612064ba860720c15b9af2e5",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "stable/integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "branch/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "branch/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "branch/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "branch/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "branch/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "branch/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "branch/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "branch/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "branch/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "branch/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "branch/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "branch/src/lib/zones/thresholdOrigin.ts": "1c805f9888b0e11c3dd205c075cbd19e40c54b08",
  "branch/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "branch/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "branch/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "branch/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "branch/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "branch/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "branch/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "branch/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "branch/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "branch/supabase/functions/_shared/trainingZonesDefinition.ts": "7ac2cca8a167a70cacf802de96e5c0cfa69cedf8",
  "branch/src/lib/plan/renderIntensities.ts": "c6046378017b422badc5247c6f2b9b68332ae786",
  "branch/src/lib/plan/racePaceText.ts": "51f2fdfc0a5cf887998262e687b8fe93de153cdd",
  "branch/src/lib/plan/trainingZonesMirror.ts": "0a2af227a235c6221420017e65902fcd848282a3",
  "branch/src/lib/plan/refreshPlanValues.ts": "ab160cb234fd75ec117cf31855cbac8e68edd1b0",
  "branch/public/__det/v1/manifest.json": "e0a22937d55ba82d8d73aa429401fe45df0a5ddf",
  "branch/public/__det/v1/worker.js.gz": "f997ee5a99943a49612064ba860720c15b9af2e5",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "branch/integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
function loadDet(root){
 const archive=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz')),m=JSON.parse(fs.readFileSync(path.join(root,'public/__det/v1/manifest.json'),'utf8'));
 if(!eq(m,expected)||archive.length!==expected.bytes||digest(archive)!==expected.sha256)throw Error('wrong manifest or archive');
 const bytes=gunzipSync(archive);if(digest(bytes)!==expected.workerSha256)throw Error('wrong source');
 let code=bytes.toString('utf8');
 const now=Date.parse('2026-12-29T12:00:00Z');
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 let reply;const self={postMessage:v=>{reply=v}};
 const context=vm.createContext({self,crypto:webcrypto,TextEncoder,TextDecoder,structuredClone,Date:FixedDate,performance,console:new Proxy({}, {get:()=>()=>{}}),setTimeout,clearTimeout,URL,Blob,AbortController,DOMException});
 vm.runInContext(code,context,{filename:'checked-det-worker.js'});
 return async input=>{reply=null;await self.onmessage({data:{action:'generate',input}});if(!reply)throw Error('no reply');return reply;};
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-r43-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,ts)=>{const dest=path.join(tmp,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
 const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
 if(!target)throw Error('Nonlocal import '+spec);
 const dest=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=path.relative(path.dirname(p),dest);
 return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 }));};
const get=p=>import(pathToFileURL(path.join(tmp,mjs(p))).href);
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const side=process.argv[3]??'stable';assert.ok(['stable','branch'].includes(side));
const read=p=>src[side+'/'+p];
function range(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j)}
const asJS=s=>stripTypeScriptTypes(s,{mode:'transform'}).replace(/^export /gm,'');
const builder=read('src/engines/plan/planConfigBuilder.ts');
const athleteFunction=range(builder,'export function buildPlanAthleteDataFromDiagnostic','// ═════════');
const riskProjection=range(builder,'  const injuryRisk: PlanConfig["injuryRisk"] = {','  // ── Leviers');
const riskLine=builder.split('\n').find(l=>l.includes('injuryRisk: (injuryRisk.run || injuryRisk.bike)'));
assert(riskLine);
const project=new Function(asJS(athleteFunction)+'\n'+asJS('function risk(diagnostic){'+riskProjection+'return {'+riskLine+'};}')+'\nreturn {buildPlanAthleteDataFromDiagnostic,risk};')();
const r38Eleve={level:'ELEVE',score:53,why:'Risque CAP élevé (53%). Facteurs critiques : Fatigue fonctionnelle (58%), Charge (proxy global) (undefined TSS). Limiter intensité CAP, privilégier vélo pour maintenir la charge.',guardrails:['Limiter intensité CAP haute (seuil, VMA)','Privilégier vélo pour charge cardiovasculaire','Insérer journée recovery entre qualités CAP','Réduire volume CAP de 10-20%']};
const moderate={level:'MODERE',score:40,why:'Synthetic risk control',guardrails:[]};
const high={level:'ELEVE',score:55,why:'Synthetic risk control',guardrails:['Synthetic risk review']};
function fixture(group,variant){
 const bike=group==='B',special=group==='S',sport=bike?'bike':'run';
 const objective=bike?'Cyclisme FTP':'10K',metric=bike?'FTP':special?'TTE':'VO2max',val=bike?250:special?40:52;
 const athleteId='synthetic-r39-'+group;
 const raw={athleteName:'Synthetic R39',age:35,sex:'M',weightKg:70,vma:17,vo2max:52,paceThresholdSecPerKm:250,ftp:250,css:95,map5minW:330,fatigueState:variant==='I'?'injured':'fresh'};
 if(variant!=='U')raw.checkinData={sleep:7,fatigue:10,soreness:2,stress:3,motivation:7,painFlag:variant==='P'};
 const gap={metric,value:val,target:bike?280:special?50:58,status:'limiting',weightedImpact:10,prescriptionApplicable:true};
 const risk=bike?(variant==='C'?high:moderate):(variant==='C'||special?moderate:r38Eleve);
 const diagnostic={athleteId,objectif:objective,sportFocus:sport,_rawInput:raw,effectifs:{vlamax:{value:null},tte:{tte_min:40}},limiter:{primaryLimiter:metric,insufficientData:false,gapAnalysis:[gap],fatigueWarning:{level:variant==='P'?'critical':'moderate'}},readiness:{flags:{healthAlert:variant==='U'?undefined:variant==='P'}},injuryRisk:{[sport]:copy(risk)}};
 const a=project.buildPlanAthleteDataFromDiagnostic(diagnostic);
 const athlete={...a,fcMax:185,gridSnapshot:{ftp:250,vma:17,pace_threshold_sec_per_km:250,map5min_w:330,field_sources:{pace_threshold_sec_per_km:{source:'lab'},ftp:{source:'lab',date:'2026-12-15'}},critical_metrics:{running:{status:'confirmed',critical:14/3.6,reserve:200,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]},cycling:{status:'confirmed',critical:250,reserve:18000,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[],coachReview:{verdict:'valid',text:'synthetic',date:'2026-12-15'}}}}};
 const raceDate=bike?'2027-02-28':'2027-02-14',ambition=special?'finisher':'age_group',weeklyHours=special?4:6;
 const config={athleteId,objective,raceName:'Synthetic '+objective,raceDate,raceGoals:[{objective,raceName:'Synthetic '+objective,priority:'A',raceDate,raceFormat:'continuous'}],planStartDate:'2027-01-04',weeksAvailable:bike?8:6,weeklyHours,weeklyHoursSource:'coach',sessionsPerWeek:special?3:4,maxSessionsPerDay:1,maxDoubleDaysPerWeek:0,strengthSessionsPerWeek:0,ambition,ambitionMeta:{saisie:ambition,effective:ambition,saisieLabel:ambition,effectiveLabel:ambition,downgraded:false,trainingLevel:special?'untrained':'trained',trainingLevelSource:'manual',diagnosticNote:null},constraints:'',identifiedLimitersRaw:[metric],loadHistory:{recentWeeklyHours:special?3:5,chronicWeeklyHours:special?3:5,recentWeeksCount:6},crossTrainingMaintenance:{velo:false,natation:false},physiologicalTrace:{diagnostic:{limiters:[{...gap,priority:1}]}},...project.risk(diagnostic)};
 return {athleteId,athlete,config,diagnostic,pageLimiterOrder:[],coachPayload:null,...(special?{roadReturnThresholdReps:3}:{})};
}
const tri={"athleteId":"synthetic-r41","athlete":{"nom":"Synthetic-R41","sex":"M","age":40,"ftp":250,"weightKg":72,"vlamax":null,"vlamaxRun":null,"vo2max":55,"vma":16,"css":95,"fcMax":185,"tte":60,"map5min":330,"paceThresholdSecPerKm":250,"runEconomyScore":null,"runMLSSEffectivePct":null,"runMLSSEffectiveSource":null},"config":{"athleteId":"synthetic-r41","objective":"703","raceName":"Synthetic","raceDate":"2027-03-28","raceGoals":[{"objective":"703","priority":"A","raceName":"Synthetic","raceDate":"2027-03-28","raceFormat":"continuous","targetTimeMinutes":300}],"planStartDate":"2027-01-04","weeksAvailable":12,"weeklyHours":10,"weeklyHoursSource":"coach","sessionsPerWeek":5,"maxSessionsPerDay":1,"maxDoubleDaysPerWeek":0,"strengthSessionsPerWeek":0,"ambition":"competitor","ambitionMeta":{"saisie":"competitor","effective":"competitor","trainingLevel":"trained","trainingLevelSource":"manual"},"constraints":"","identifiedLimitersRaw":[],"loadHistory":{"recentWeeklyHours":6,"chronicWeeklyHours":6,"recentWeeksCount":6},"crossTrainingMaintenance":{"velo":false,"natation":false},"physiologicalTrace":{"diagnostic":{"limiters":[]}},"injuryRisk":{"bike":{"level":"MODERE","score":40,"why":"Synthetic risk control","guardrails":[]},"run":{"level":"MODERE","score":40,"why":"Synthetic risk control","guardrails":[]}}},"diagnostic":{"athleteId":"synthetic-r41","objectif":"703","sportFocus":"run","_rawInput":{"age":40,"sex":"M","weightKg":72,"vma":16,"vo2max":55,"paceThresholdSecPerKm":250,"css":95,"map5minW":330,"ambition":"competitor","fatmax":null,"wprimeKj":null,"cpDataQuality":null,"criticalSpeedVmaPct":null,"criticalSpeedStatus":null,"vlamax":null,"vlamaxRun":null,"fieldHold":null,"runEconomyScore":null,"athleteName":"Synthetic-R41","ftp":250,"ftpKg":3.4722222222222223,"objectif":"703","sportFocus":"run","tteObservedMin":25,"tteObservedMinRun":60,"tteMode":"OBSERVED","tss7d":null,"snapshotDate":"2026-12-30","athleteId":"synthetic-r41"},"effectifs":{"tte":{"tte_min":60,"source":"observed","confidence":0.95,"label":"60 min (mesuré)","target":44,"status":"ok","status_message":"TTE ≥ cible (44 min) ✓"},"vlamax":{"value":null}},"limiter":{"targetCalibration":{"age":40,"sex":"M","status":"uncalibrated","evidence":"coaching_reference","ageAdjustment":"coaching_heuristic","sexAdjustment":"not_validated","canInferPercentile":false,"canCertifyAmbition":false,"note":"Repères de coaching, non validés pour les hommes de 40 ans. Les coefficients d’âge sont des hypothèses de coaching, pas des normes. Un écart suggère un point à examiner ; il ne prouve ni un limiteur ni une impossibilité de réussir. Un chrono visé reste identique quel que soit l’âge ou le sexe."},"primaryLimiter":"none","limiterLabel":"Priorité à préciser sur le terrain","limiterEmoji":"✅","limiterExplanation":"À renseigner · VLamax, W', FatMax, Économie","fatigueWarning":{"active":false,"level":null,"message":null},"insufficientData":false,"insufficientDataMessage":"À renseigner · VLamax, W', FatMax, Économie","missingMetrics":["VLamax","W'","FatMax","Économie"],"aerobicWeaknessDetail":"none","aerobicWeaknessLabel":null,"primaryLever":"maintain","leverLabel":"Maintenir","leverEmoji":"✅","secondaryLimiter":"none","secondaryLimiterLabel":null,"secondaryLever":"maintain","secondaryLeverLabel":null,"severity":"none","gapAnalysis":[{"metric":"VO2max","value":55,"target":54.6,"gap":0.3999999999999986,"gapPercent":0.73260073260073,"status":"optimal","weight":0.81,"weightedImpact":0},{"metric":"VLamax","coachingRange":{"min":0.28,"max":0.44},"value":null,"target":0.36,"gap":0,"gapPercent":0,"status":"unknown","weight":0.85,"weightedImpact":0},{"metric":"W' (kJ)","measurementDiscipline":"bike","prescriptionApplicable":false,"prescriptionNote":"Réserve cycliste absolue : pas de norme validée par masse, sexe et protocole permettant de classer ce besoin automatiquement.","value":null,"target":20,"gap":0,"gapPercent":0,"status":"unknown","weight":0.55,"weightedImpact":0},{"metric":"TTE","value":60,"target":49,"gap":11,"gapPercent":22.448979591836736,"status":"optimal","weight":0.85,"weightedImpact":0},{"metric":"FatMax","value":null,"target":60,"gap":0,"gapPercent":0,"status":"unknown","weight":0.8,"weightedImpact":0},{"metric":"Économie","value":null,"target":70,"gap":0,"gapPercent":0,"status":"unknown","weight":0.7,"weightedImpact":0}],"categoryRanking":[],"isRobust":false,"robustnessScore":50,"robustnessNote":"Décision marginale — plusieurs facteurs proches, validation coach recommandée","confidence":0.3333333333333333,"confidenceLabel":"Limitée","targetsUsed":{"vlamax":{"min":0.28,"max":0.44,"optimal":0.36},"tte_min":49,"ftp_kg_min":3.8,"charge_optimale":450,"nutrition_bike_gph":{"min":75,"max":95},"nutrition_run_gph":{"min":50,"max":70}},"version":"1.4.0"},"injuryRisk":{"bike":{"level":"MODERE","score":40,"why":"Synthetic risk control","guardrails":[]},"run":{"level":"MODERE","score":40,"why":"Synthetic risk control","guardrails":[]}},"readiness":{"flags":{"healthAlert":false}}},"pageLimiterOrder":[],"coachPayload":null};
const modules=["src/lib/plan/targetTable.ts", "src/lib/zones/deriveTrainingZones.ts", "src/lib/zones/anchoredZoneGrid.ts", "src/lib/v2/fatmaxTFCL.ts", "src/lib/trainingZonesDefinition.ts", "src/lib/zones/zoneMapping.ts", "src/lib/raceSimulation/raceBikePower.ts", "src/lib/deriveRaceTargets.ts", "src/lib/raceAnalysis.ts", "src/lib/normalizeObjectiveKey.ts", "src/lib/criticalMetrics.ts", "src/lib/criticalEfforts.ts", "src/lib/zones/thresholdOrigin.ts", "src/lib/zones/thresholdPaceLevels.ts", "src/lib/zones/vo2maxCoherence.ts", "src/lib/zones/zoneGridConfig.ts", "src/lib/v2/maderMetabolicModel.ts", "src/lib/v2/scenarioEngine.ts", "src/lib/v2/runningEconomyModel.ts", "src/lib/nolioV2Records.ts", "supabase/functions/_shared/raceBikePower.ts", "supabase/functions/_shared/racePowerCap.ts", "supabase/functions/_shared/trainingZonesDefinition.ts", "src/lib/plan/renderIntensities.ts", "src/lib/plan/racePaceText.ts", "src/lib/plan/trainingZonesMirror.ts", "src/lib/plan/refreshPlanValues.ts"];
const variants=[['A',180,55],['B',165,50],['C',null,null],['D',180,160]];
const bases=[['bike',fixture('B','N')],['run',fixture('R','C')],['tri',tri]];
const tests=['30 min Z2','30 min à 72% FCmax','30 min FC 140 bpm','30 min Z2 (FC 140 bpm)'];
const fixedNow=Date.parse('2026-12-30T08:13:00Z'),NativeDate=Date;globalThis.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[fixedNow]));}static now(){return fixedNow;}};
const hrRx=/\b(?:FC\s*(?:max|repos|cible)?|bpm|cardiaque|fréquence cardiaque|heart[ -]?rate)\b/i,absRx=/\b\d{2,3}\s*bpm\b/i,pctRx=/\b\d{1,3}\s*%\s*FC\s*max\b/i;
const actual=(v)=>v??null;
const textLeaves=(x,list=[])=>{if(typeof x==='string')list.push(x);else if(Array.isArray(x))x.forEach(v=>textLeaves(v,list));else if(x&&typeof x==='object')Object.values(x).forEach(v=>textLeaves(v,list));return list;};
try {
 for(const p of modules)write(p,read(p));
 assert.match(read('src/lib/validationSchemas.ts'),/fc_repos: intOptional\(30, 90\)/);
 assert.match(read('src/pages/AITrainingPlanPage.tsx'),/data\.fcMax = refs\.fcMax/);
 assert.match(read('src/pages/AITrainingPlanPage.tsx'),/fc_repos: gridSnap\.fc_repos/);
 const view=read('src/components/AIPlanViewer.tsx');
 assert.match(view,/enrichWithAbsoluteValues\(session\.details/);
 assert.match(view,/Watts, allures et bpm sont recalculés à l'affichage/);
 assert.match(view,/refreshPlanAbsoluteValues\(plan, currentPhysioRefs\)/);
 const {buildTargetTable}=await get('src/lib/plan/targetTable.ts');
 const {enrichWithAbsoluteValues}=await get('src/lib/plan/renderIntensities.ts');
 const {anchoredBikeGrid,anchoredRunGrid,gridHeartRates}=await get('src/lib/zones/anchoredZoneGrid.ts');
 const {refreshPlanAbsoluteValues,computePhysioDrift}=await get('src/lib/plan/refreshPlanValues.ts');
 const rows=[],render=[];
 const renderOnly=process.argv.includes("--render-only");
 const gen=renderOnly?null:loadDet(path.join(root,side));
 for(const [group,base] of (renderOnly?[]:bases)){
   for(const [id,max,rest] of variants){
     const x=structuredClone(base);
     x.athlete.fcMax=max;
     // For the R41 tri fixture gridSnapshot was not supplied; preserve other fields.
     x.athlete.gridSnapshot={...x.athlete.gridSnapshot,fc_repos:rest};
     const before=JSON.stringify(x),r=await gen(structuredClone(x));
     const row={group,id,max,rest,nonMutation:before===JSON.stringify(x),state:r.ok?'plan':'refused'};
     if(!r.ok){row.error=r.error??null;row.decision=r.decision??null;}
     else{
       const p=r.value,q=p._detSourceProposal;
       const nativeSessions=q.weeks.flatMap(w=>w.days.flatMap((d,di)=>d.sessions.map(s=>({week:w.week,day:di,sport:s.sport,role:s.role,duration:s.durationMinutes??s.knownMinutes??null,components:s.components?.map(c=>({sport:c.sport,id:c.sourceId,targets:c.targets}))}))));
       const targetLeaves=nativeSessions.flatMap(s=>s.components?.flatMap(c=>textLeaves(c.targets))??[]);
       const final=p.weeks.flatMap(w=>w.sessions.map(s=>({sport:s.sport,title:s.title,details:s.details,duration:s.durationMin})));
       const matches=final.flatMap(s=>[s.title,s.details].filter(t=>typeof t==='string'&&hrRx.test(t)).map(text=>({sport:s.sport,text})));
       Object.assign(row,{fingerprint:q.planningInputFingerprint,sessions:nativeSessions.length,sessionHash:digest(JSON.stringify(nativeSessions)),finalHash:digest(JSON.stringify(final)),sportCounts:Object.fromEntries([...new Set(nativeSessions.map(s=>s.sport))].sort().map(k=>[k,nativeSessions.filter(s=>s.sport===k).length])),targetCount:nativeSessions.flatMap(s=>s.components?.flatMap(c=>c.targets?.targets??[])??[]).length,hrTargetLeaves:targetLeaves.filter(t=>hrRx.test(t)),hrTextCount:matches.length,hrAbsoluteCount:matches.filter(s=>absRx.test(s.text)).length,hrRelativeCount:matches.filter(s=>pctRx.test(s.text)).length,hrSamples:matches.slice(0,4)});
     }
     rows.push(row); console.error(group,id,row.state,row.sessions??0,row.hrTextCount??0);
   }
 }
 for(const [id,max,rest] of variants){
   const f={ftp:250,vma:16,paceThresholdSecPerKm:270,css:95,fcMax:max,fcRest:rest,objective:'im',ambition:'age_group'};
   const snap={ftp:f.ftp,vma:f.vma,pace_threshold_sec_per_km:f.paceThresholdSecPerKm,fc_max:max,fc_repos:rest};
   const t=buildTargetTable(f),grids={bike:anchoredBikeGrid(snap,{ambition:f.ambition}),run:anchoredRunGrid(snap,{ambition:f.ambition})};
   const refs={ftp:250,vma:16,css:95,fcMax:max,paceThresholdSecPerKm:270};
   const baseline={...refs,fcMax:180};
   for(const sport of ['bike','run']){
     const g=grids[sport]&&gridHeartRates(grids[sport]),z2=g?.Z2??null;
     for(const original of [...tests,...(['B','C'].includes(id)?['30 min à 72% FCmax (130 bpm)','30 min Z2 (130 bpm)']:[])]){
       const plan={physioRefs:baseline,weeks:[{weekNumber:1,sessions:[{title:'Synthetic session',details:original,sport}]}]};
       const before=JSON.stringify(plan),drift=computePhysioDrift(plan.physioRefs,refs),result=refreshPlanAbsoluteValues(plan,refs);
       const after=result.plan.weeks[0].sessions[0].details,r0=enrichWithAbsoluteValues(original,t,sport),r1=enrichWithAbsoluteValues(after,t,sport);
       const hasAbsolute=absRx.test(original),hasRelative=pctRx.test(original);
       render.push({series:tests.includes(original)?'primary':'addendum',id,sport,original,rendered:r0,afterRefresh:after,renderedAfter:r1,z2,tableZ2:t.fcZonesBpm.Z2??null,zoneSource:t.meta.zoneSource.hr,mechanical:sport==='bike'?t.bikeZonesW.Z2:t.runPacesSecPerKm.Z2,drift:drift.items,afterDrift:computePhysioDrift(result.plan.physioRefs,refs).items,changedSessions:result.changedSessions,hasAbsolute,hasRelative,absolutePreserved:hasAbsolute&&absRx.test(r1),newAbsolute:!hasAbsolute&&absRx.test(r1),inModelZ2:z2?140>=z2[0]&&140<=z2[1]:null,review:{sport,fcMax:max,fcRest:rest,needsReview:hasAbsolute||(hasRelative&&max==null)||(rest!=null&&(rest<30||rest>90||(max!=null&&rest>=max))),original,prescriptionAllowed:false},nonMutation:before===JSON.stringify(plan)});
     }
   }
 }
 const pairs=rows.filter(x=>x.id!=='A').map(x=>{const a=rows.find(y=>y.group===x.group&&y.id==='A');return {group:x.group,id:x.id,sameState:x.state===a.state,fingerprintChanged:a.fingerprint!==x.fingerprint,sameSessions:a.sessionHash===x.sessionHash,sameFinal:a.finalHash===x.finalHash,sameError:a.error===x.error};});
 assert.equal(rows.length,renderOnly?0:12);assert.equal(render.length,40);assert.ok(rows.every(r=>r.nonMutation)&&render.every(r=>r.nonMutation));
 console.log(JSON.stringify({version:'R43',rows,pairs,render},null,2));
}finally{globalThis.Date=NativeDate;fs.rmSync(tmp,{recursive:true,force:true});}
