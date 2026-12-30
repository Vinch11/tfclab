// R39 research only; native source is never modified, no network/preview/delivery.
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


const manifest={
  "integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "public/__det/v1/manifest.json": "e0a22937d55ba82d8d73aa429401fe45df0a5ddf",
  "public/__det/v1/worker.js.gz": "f997ee5a99943a49612064ba860720c15b9af2e5",
  "supabase/functions/ai-training-plan/nutritionAndSafetyGuardrails.ts": "027381168f3f89083fa0161e3a928e5ca446322b",
  "supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "supabase/functions/ai-training-plan/index.ts": "5b1c61326f31ab6afd079d005a747a7f74349a74",
  "supabase/functions/ai-training-plan/jsonPlanHandler.ts": "56827afe2166dcb690459d645efc98780ad03dfd",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/lib/plan/prepareGenerationContracts.ts": "8fb5a60c93fa2e04902948548d1cd0937cde4cb4",
  "src/lib/plan/planDeliverySafety.ts": "82d15d90c1f602f620db410c0f9d127607503121",
  "src/lib/workoutCatalogBuilder.ts": "a43a0c6585d411322e0cba05cf22fae7fbe1773c",
  "src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "src/engines/plan/planWindowRegen.ts": "8b795caee76302f1a04766aa10c9fe94b5dd4401",
  "src/engines/plan/computePlan.ts": "b71b33f96b4c6d99ed092b0bdf9b0ca3ad291473",
  "supabase/functions/ai-training-plan/sportRatioMatrix.ts": "de1329a09e58170adf1ed72ddf2544c71ec3c317",
  "src/engines/plan/prepareTrainingPlanContext.ts": "3d58d114c43e71866cc46040a3397b9a342d4e49",
  "src/engines/decision/computeDecision.ts": "57db01946f7a2e4c71af656dbabeec2e0123b564"
}
;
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
const root=process.argv[2]??'.';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
for(const [p,sha] of Object.entries(manifest)){
  const b=fs.readFileSync(path.join(root,p));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
}
function range(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j)}
const asJS=s=>stripTypeScriptTypes(s,{mode:'transform'}).replace(/^export /gm,'');
const builder=read('src/engines/plan/planConfigBuilder.ts');
const prompt=read('supabase/functions/ai-training-plan/promptHelpers.ts');
const matrix=read('supabase/functions/ai-training-plan/sportRatioMatrix.ts');
const nutrition=read('supabase/functions/ai-training-plan/nutritionAndSafetyGuardrails.ts');
const hook=read('src/hooks/useAITrainingPlan.ts');
const catalog=read('src/lib/workoutCatalogBuilder.ts');
const athleteFunction=range(builder,'export function buildPlanAthleteDataFromDiagnostic','// ═════════');
const riskProjection=range(builder,'  const injuryRisk: PlanConfig["injuryRisk"] = {','  // ── Leviers');
const riskLine=builder.split('\n').find(l=>l.includes('injuryRisk: (injuryRisk.run || injuryRisk.bike)'));
assert(riskLine);
const project=new Function(asJS(athleteFunction)+'\n'+asJS('function risk(diagnostic){'+riskProjection+'return {'+riskLine+'};}')+'\nreturn {buildPlanAthleteDataFromDiagnostic,risk};')();
const quota=range(hook,'const planConfigWithQuota = {','\n      // JOUR 1');
const body=range(hook,'body: JSON.stringify({\n          athleteData,','\n      });').trim().replace(/^body: /,'').replace(/,$/,'');
const serialize=new Function('athleteData','planConfig',`const controlled=null,weeklyQuotas={},quotasByChunkText={},targetTable={},historicalUsage=new Map(),phaseCatalogs={},phaseRepairCatalogs={},chunkCatalogs=[],chunkRepairCatalogs=[],chunkRegenCatalogs=[],chunkRegenRepairCatalogs=[],chunkRegenWeeks=[],CHUNK_SIZE=4,catalogDurationStats={};${quota}return ${body};`);
const caller=range(prompt,'const nutriBlock = buildNutritionAndSafetyBlock({','\n  } catch (e) {');
const amb=range(matrix,'export function normalizeAmbKey','\n// === AMBITION SCALING');
const promptFn=new Function(asJS(nutrition)+'\n'+asJS(amb)+'\nreturn (data,config)=>{const lines=[];'+caller+'return lines.join("\\n");}')();
const toCatalog=new Function(asJS(range(catalog,'export function toInjuryRiskCatalogOption','// ═════════'))+'\nreturn toInjuryRiskCatalogOption;')();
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
function contract(d){
 const obs=[['checkin',d._rawInput?.checkinData?.painFlag],['readiness',d.readiness?.flags?.healthAlert]];
 const positive=obs.filter(([,v])=>v===true).map(([k])=>k);
 const negative=obs.filter(([,v])=>v===false).map(([k])=>k);
 const unknown=obs.filter(([,v])=>typeof v!=='boolean').map(([k])=>k);
 return {positive,negative,unknown,conflict:positive.length>0&&negative.length>0,warning:d.limiter?.fatigueWarning?.level??null,fatigueState:d._rawInput?.fatigueState??null,reviewRequired:positive.length>0||unknown.length>0||d.limiter?.fatigueWarning?.level==='critical'||d._rawInput?.fatigueState==='injured',prescriptionAllowed:false};
}
function detSurface(r){
 if(!r.ok)return {state:'refused',error:r.error??null,decision:r.decision??null};
 const p=r.value,q=p._detSourceProposal;
 const sessions=q.weeks.flatMap(w=>w.days.flatMap((d,di)=>d.sessions.map(s=>({week:w.week,day:di,sport:s.sport,role:s.role,duration:s.durationMinutes??null,known:s.knownMinutes??null,components:s.components?.map(c=>({sport:c.sport,id:c.sourceId,domain:c.sourceDomain,minutes:c.durationMinutes??null,targets:c.targets}))}))));
 const notes=p.weeks.map(w=>[w.weekNumber,w.coachNotes??null,w.sessions.map(s=>[s.dayIndex,s.title,s.details??null])]);
 const minutes=q.weeks.map(w=>w.days.flatMap(d=>d.sessions).filter(s=>s.role!=='race').reduce((n,s)=>n+(s.knownMinutes??0),0));
 return {state:'plan',fingerprint:q.planningInputFingerprint,sessionsHash:digest(JSON.stringify(sessions)),sessions:sessions.length,minutes,notesHash:digest(JSON.stringify(notes)),diagnosticText:p.diagnostic??null,targets:sessions.flatMap(s=>s.components?.flatMap(c=>c.targets?.targets??[])??[]).length,sourceIds:[...new Set(sessions.flatMap(s=>s.components?.map(c=>c.id)??[]))].sort(),checks:q.checks??null,finalValidationIssues:p.finalValidationIssues??null,limiterOrder:q.limiterOrder,provenance:p._provenance};
}
function iaSurface(i){
 const payload=serialize(i.athlete,i.config);
 const {athleteData,planConfig}=JSON.parse(payload);
 const block=promptFn(athleteData,planConfig);
 return {payloadHash:digest(payload),blockHash:digest(block),catalog:toCatalog(planConfig.injuryRisk)??null,risk:planConfig.injuryRisk,bodyHasPainFlag:/"painFlag"|"healthAlert"|"fatigueWarning"/.test(payload),constraint:block.includes('CONTRAINTE GÉNÉRATION')};
}
for(const group of ['R','B']){
 const baseline=fixture(group,'N');
 for(const v of ['P','U']){
  const x=fixture(group,v);
  assert(eq(x.athlete,baseline.athlete)&&eq(x.config,baseline.config));
  assert(eq(x.diagnostic.injuryRisk,baseline.diagnostic.injuryRisk));
 }
}
const rows=[];
for(const group of ['R','B','S']){
 for(const v of group==='S'?['N','I']:['N','P','U','C']){
  const input=fixture(group,v),snapshot=JSON.stringify(input); const ia=iaSurface(input);
  const det=detSurface(await loadDet(root)(structuredClone(input)));
  rows.push({id:group+v,ia,det,review:contract(input.diagnostic),nonMutation:snapshot===JSON.stringify(input)});
  console.error(group+v,det.state,det.sessions??null,ia.constraint);
 }
}
const compar=[];
for(const group of ['R','B','S']){
 const b=rows.find(x=>x.id===group+'N');
 for(const r of rows.filter(x=>x.id.startsWith(group)&&!x.id.endsWith('N'))){
  const keys=['state','error','decision','fingerprint','sessionsHash','minutes','notesHash','diagnosticText','checks','finalValidationIssues','limiterOrder'];
  compar.push({id:r.id,detComparable:b.det.state===r.det.state,detChanged:keys.filter(k=>!eq(b.det[k],r.det[k])),iaPayloadChanged:b.ia.payloadHash!==r.ia.payloadHash,iaBlockChanged:b.ia.blockHash!==r.ia.blockHash,iaCatalogChanged:!eq(b.ia.catalog,r.ia.catalog)});
 }
}
const contrast=fixture('R','P').diagnostic;contrast.readiness.flags.healthAlert=false;
const conflict=contract(contrast);
assert(rows.every(r=>r.nonMutation&&!r.review.prescriptionAllowed));
assert(rows.filter(r=>r.id.endsWith('P')).every(r=>r.review.positive.length===2&&r.review.reviewRequired));
assert(rows.filter(r=>r.id.endsWith('U')).every(r=>r.review.unknown.length===2&&r.review.negative.length===0&&r.review.reviewRequired));
assert(conflict.conflict&&conflict.reviewRequired&&!conflict.prescriptionAllowed);
console.log(JSON.stringify({manifest,rows,compar,conflict},null,2));
