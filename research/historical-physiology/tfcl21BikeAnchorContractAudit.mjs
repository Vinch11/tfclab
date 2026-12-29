// Research only. No imports from production, remote APIs, preview or writes.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
const expected={"schema":1,"version":"det-ccd8cd85b659da80150ed70a469e4d4a01dfc7a097660e05a97d3db3dcfcb410","entry":"worker.js.gz","encoding":"gzip","bytes":804727,"sha256":"419ff8aca16368f84c1e3dd274eb20db08427faf6592a0b35e157c5e046f8025","workerSha256":"7a8f44c16e1a70e07571aac862771be206300d9d2b3b5b559758cb8f0733fbe1"};
const digest=x=>createHash('sha256').update(x).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=x=>JSON.parse(JSON.stringify(x));

import {stripTypeScriptTypes} from 'node:module';
import {pathToFileURL} from 'node:url';
import os from 'node:os';
import assert from 'node:assert/strict';
const manifest={
  "src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "src/lib/plan/renderIntensities.ts": "c6046378017b422badc5247c6f2b9b68332ae786",
  "src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "src/lib/plan/trainingZonesMirror.ts": "0a2af227a235c6221420017e65902fcd848282a3",
  "src/lib/plan/racePaceText.ts": "51f2fdfc0a5cf887998262e687b8fe93de153cdd",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/lib/plan/refreshPlanValues.ts": "ab160cb234fd75ec117cf31855cbac8e68edd1b0",
  "supabase/functions/ai-training-plan/valueCheck.ts": "be4572f56ff9eb0c2631c52372fbc63175dddc8c",
  "src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "src/lib/plan/nolioSessionStructure.ts": "79af0c4991d87bdf24a54726a1833f7844cd2e9d",
  "src/lib/plan/planDeliverySafety.ts": "82d15d90c1f602f620db410c0f9d127607503121",
  "src/lib/plan/planText.ts": "4fe711ee014deba5176c971d90e394f541f8a6ac",
  "supabase/functions/_shared/nolioPrescription.ts": "17e8e865daf16b1d7bf66bb45f025e066f97f941",
  "src/lib/plan/resolveDurationRanges.ts": "f4f9514495cd4a7983e8e5093b9aed81559b97fb",
  "supabase/functions/_shared/trainingZonesDefinition.ts": "7ac2cca8a167a70cacf802de96e5c0cfa69cedf8",
  "integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "supabase/functions/ai-training-plan/jsonPlanHandler.ts": "56827afe2166dcb690459d645efc98780ad03dfd"
};
const sports=['swim','bike','run','brick','strength'];
function compactQuota(map){
 return Object.fromEntries(Object.entries(map??{}).map(([id,e])=>[id,{quota:e.quota,floors:e.floors,weekType:e.weekType,phase:e.phase,volumeBudget:e.volumeBudget,layout:e.layout?{officialRaceOutsideTrainingQuota:e.layout.officialRaceOutsideTrainingQuota,targetsBySport:e.layout.targetsBySport,requiredEvents:e.layout.requiredEvents,days:e.layout.days.map(d=>({day:d.dayName,rest:d.isRest,slots:d.slots.map(s=>({sport:s.sport,role:s.isRaceEvent?'race':s.isLongSession?'long':s.isKeySession?'key':'support',minimumMinutes:s.minDurationMin??null,maximumMinutes:s.maxDurationMin??null}))}))}:null}]));
}
const compactSessions=s=>({sport:s.sport,role:s.role,durationMinutes:s.durationMinutes??null,knownMinutes:s.knownMinutes??null,components:(s.components??[]).map(c=>({sport:c.sport,durationMinutes:c.durationMinutes??null,sourceId:c.sourceId,sourceDomain:c.sourceDomain,targets:c.targets}))});
function compactProposal(object,stage){
 return object.weeks.map(w=>({week:w.week,weekType:w.weekType,phase:w.phase,days:w.days.map(d=>({day:d.day,rest:d.rest,slots:stage==='initial'?d.slots.map(s=>({sport:s.sport,role:s.role,minimumMinutes:s.minimumMinutes,maximumMinutes:s.maximumMinutes})):d.sessions.map(compactSessions)}))}));
}


const fixtures=[
 ['F0',250,250,'confirmed'],['F1',250,220,'confirmed'],['F2',250,285,'confirmed'],
 ['F3',null,250,'confirmed'],['F4',225,250,'confirmed'],['F5',250,null,null],
 ['F6',241,250,'confirmed'],['F7',250,220,'estimate']
];
function item(id){
 const [_,ftp,cp,status]=fixtures.find(x=>x[0]===id);
 const objective='Cyclisme FTP',weeksAvailable=8,weeklyHours=6,sessionsPerWeek=4,maxSessionsPerDay=1,maxDoubleDaysPerWeek=0,metric='FTP',raceDate='2027-02-28';
 const athlete={nom:'Synthetic R26',age:35,sex:'M',weightKg:70,vma:17,vo2max:52,paceThresholdSecPerKm:250,tte:40,fcMax:185,ftp,css:95,map5min:330,gridSnapshot:{ftp,vma:17,pace_threshold_sec_per_km:250,map5min_w:330,field_sources:{pace_threshold_sec_per_km:{source:'lab'},...(ftp?{ftp:{source:'lab',date:'2026-12-15'}}:{})},critical_metrics:{running:{status:'confirmed',critical:14/3.6,reserve:200,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]},...(cp?{cycling:{status,critical:cp,reserve:18000,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[],...(status==='confirmed'?{coachReview:{verdict:'valid',text:'synthetic',date:'2026-12-15'}}:{})}}:{})}}};
 const gap={metric,value:ftp,target:280,status:ftp?'limiting':'missing',weightedImpact:ftp?10:0,prescriptionApplicable:!!ftp};
 const athleteId='synthetic-r26';
 const config={athleteId,objective,raceName:'Synthetic '+objective,raceDate,raceGoals:[{objective,raceName:'Synthetic '+objective,priority:'A',raceDate,raceFormat:'continuous'}],planStartDate:'2027-01-04',weeksAvailable,weeklyHours,weeklyHoursSource:'coach',sessionsPerWeek,maxSessionsPerDay,maxDoubleDaysPerWeek,strengthSessionsPerWeek:0,ambition:'age_group',ambitionMeta:{saisie:'age_group',effective:'age_group',saisieLabel:'Age group',effectiveLabel:'Age group',downgraded:false,trainingLevel:'trained',trainingLevelSource:'manual',diagnosticNote:null},constraints:'',identifiedLimitersRaw:[metric],loadHistory:{recentWeeklyHours:weeklyHours*.8,chronicWeeklyHours:weeklyHours*.8,recentWeeksCount:6},crossTrainingMaintenance:{velo:false,natation:false},physiologicalTrace:{diagnostic:{limiters:ftp?[{...gap,priority:1}]:[]}}};
 return {athleteId,athlete,config,diagnostic:{athleteId,objectif:objective,sportFocus:'bike',limiter:{primaryLimiter:metric,insufficientData:!ftp,gapAnalysis:[gap]}},pageLimiterOrder:[],coachPayload:null};
}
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
function account(w,entry,c,stage){
 if(!entry?.quota||!entry?.floors)return {week:w.week,missingQuota:true};
 const q=entry.quota,f=entry.floors,all=w.days.flatMap(d=>d.slots),races=all.filter(s=>s.role==='race');
 const count=list=>Object.fromEntries(sports.map(k=>[k,list.filter(s=>s.sport===k).length]));
 const raw=count(all),train=count(all.filter(s=>s.role!=='race'));
 const outside=!!entry.layout?.officialRaceOutsideTrainingQuota;
 const outsideCounts=Object.fromEntries(sports.map(k=>[k,outside&&['brick','run'].includes(k)?Math.max(0,races.filter(s=>s.sport===k).length-q[k].max):0]));
 const adjusted=Object.fromEntries(sports.map(k=>[k,raw[k]-outsideCounts[k]]));
 const shift=outside?Math.min(q.brick.max,raw.brick):raw.brick;
 const range=Object.fromEntries(sports.map(k=>[k,k==='bike'?{min:Math.max(0,q.bike.min-shift),max:Math.max(0,q.bike.max-shift)}:q[k]]));
 range.total={min:Math.max(0,q.totalSessions.min-shift),max:Math.max(0,q.totalSessions.max-shift)};
 const observed={...adjusted,total:Object.values(adjusted).reduce((a,b)=>a+b,0)};
 const under=Object.keys(range).filter(k=>observed[k]<range[k].min),over=Object.keys(range).filter(k=>observed[k]>range[k].max);
 const days=w.days.map(d=>d.slots.length),double=days.filter(n=>n>1).length,rest=days.filter(n=>n===0).length;
 const caps=days.every(n=>n<=c.maxSessionsPerDay)&&double<=c.maxDoubleDaysPerWeek;
 const floors=[],unknownFloors=[],proxyFloors=[];
 if(Number.isFinite(f.minSwimPerWeek)&&raw.swim<f.minSwimPerWeek)floors.push('swim_count');
 if(Number.isFinite(f.minStrengthPerWeek)&&raw.strength<f.minStrengthPerWeek)floors.push('strength_count');
 if(rest<q.minFullRestDays)floors.push('rest_days');
 if(stage==='final'){
  const longRideMin=f.slLongRideMin??120,longRunMin=f.slLongRunMin??90;
  const ride=all.filter(s=>s.role!=='race'&&s.sport==='bike'),run=all.filter(s=>s.role!=='race'&&s.sport==='run'),brick=all.filter(s=>s.role!=='race'&&s.sport==='brick');
  if(f.longRideWeekly&&!ride.some(s=>Number.isFinite(s.durationMinutes)&&s.durationMinutes>=longRideMin)){
   const bikePart=brick.some(s=>s.components?.some(x=>x.sport==='bike'&&Number.isFinite(x.durationMinutes)&&x.durationMinutes>=longRideMin));
   const nativeProxy=brick.some(s=>Number.isFinite(s.durationMinutes)&&s.durationMinutes>=longRideMin+20);
   if(!f.dedicatedLongRide&&bikePart){}else if(!f.dedicatedLongRide&&nativeProxy){proxyFloors.push('long_ride_brick_total_only');unknownFloors.push('long_ride_component');}else if(ride.some(s=>s.durationMinutes===null)||!f.dedicatedLongRide&&brick.some(s=>s.components?.some(x=>x.sport==='bike'&&x.durationMinutes===null)))unknownFloors.push('long_ride_duration');else floors.push('long_ride');
  }
  if(f.longRunWeekly&&!run.some(s=>Number.isFinite(s.durationMinutes)&&s.durationMinutes>=longRunMin)){
   if(run.some(s=>s.durationMinutes===null))unknownFloors.push('long_run_duration');else floors.push('long_run');
  }
 }else{
  if(f.longRideWeekly&&!all.some(s=>s.role==='long'&&(s.sport==='bike'||s.sport==='brick'&&!f.dedicatedLongRide)))unknownFloors.push('long_ride_slot_unconfirmed');
  if(f.longRunWeekly&&!all.some(s=>s.role==='long'&&s.sport==='run'))unknownFloors.push('long_run_slot_unconfirmed');
 }
 return {week:w.week,weekType:entry.weekType,raw,train,adjusted,range,observed,under,over,floors,unknownFloors,proxyFloors,caps,days,double,rest,race:w.days.flatMap(d=>d.slots.filter(s=>s.role==='race').map(s=>[d.day,s.sport])),outside,shift};
}
function planAudit(plan,input){
 const c=input.config,p=plan._detSourceProposal,quota=compactQuota(plan.weeklyQuotas),weeks=compactProposal(p,'final'),audit=weeks.map(w=>account(w,quota[w.week],c,'final'));
 const targets=[],missing=[],structured=[],rows=[],raceDates=[];
 for(const w of weeks){
  let minutes=0,unknown=0;
  for(const [di,d] of w.days.entries())for(const [si,s] of d.slots.entries()){
   if(s.role==='race'){raceDates.push(new Date(Date.parse(c.planStartDate+'T00:00:00Z')+((w.week-1)*7+di)*86400000).toISOString().slice(0,10));continue;}
   if(s.sport!=='strength'){if(Number.isFinite(s.knownMinutes))minutes+=s.knownMinutes;if(s.durationMinutes===null)unknown++;}
   for(const comp of s.components){
    for(const t of comp.targets?.targets??[])targets.push({week:w.week,day:di,slot:si,sport:comp.sport,sourceId:comp.sourceId,...t});
    if(comp.targets?.status!=='resolved'||comp.targets?.missing?.length)missing.push({week:w.week,sport:comp.sport,sourceId:comp.sourceId,status:comp.targets?.status??null,missing:comp.targets?.missing??[]});
   }
  }
  const notes=plan.weeks.find(x=>x.weekNumber===w.week)?.coachNotes??'';
  rows.push({week:w.week,minutes,unknown,unknownReported:!unknown||/non certifi|préciser|inconnu/i.test(notes)});
 }
 function nodes(v,fn){if(!v||typeof v!=='object')return;fn(v);for(const x of Object.values(v))nodes(x,fn)}
 for(const w of plan.weeks)for(const s of w.sessions)nodes(s.detStructuredWorkout?.nodes,x=>{if(x.target)structured.push({week:w.weekNumber,sport:s.sport,domain:x.domain,target:x.target});});
 const abs=['watts','m_per_sec','sec_per_km','sec_per_100m'];
 const targetRows=targets.map(t=>({sport:t.sport,domain:t.domain,metric:t.metric,min:t.min,max:t.max,source:t.source,confidence:t.confidence}));
 const set=[...new Map(targetRows.map(t=>[JSON.stringify(t),t])).values()].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 const absBad=targets.filter(t=>abs.includes(t.metric)&&!(Number.isFinite(t.min)&&Number.isFinite(t.max)&&t.min>0&&t.max>=t.min));
 const gate=[];
 if(audit.some(x=>x.missingQuota||!x.caps||x.under.length||x.floors.length||x.unknownFloors.length))gate.push('quota_floor_or_availability_review');
 if(audit.some(x=>x.over?.length))gate.push('quota_range_review');
 if(rows.some(x=>x.unknown||x.minutes>c.weeklyHours*60))gate.push('volume_review');
 if(!eq(raceDates,[c.raceDate]))gate.push('date_review');
 const actualSports=new Set(weeks.flatMap(w=>w.days.flatMap(d=>d.slots.filter(s=>s.role!=='race').flatMap(s=>s.components.map(x=>x.sport)))));
 for(const k of ['swim','bike','run'])if(actualSports.has(k)&&!targets.some(t=>t.sport===k&&abs.includes(t.metric)))gate.push('absolute_reference_not_traced:'+k);
 if(absBad.length)gate.push('invalid_absolute_targets');
 return {quota,audit,rows,raceDates,targetSet:set,targets,missing,structured,absBad:absBad.length,gate,provenance:plan._provenance,limiterOrder:p.limiterOrder,fingerprint:p.planningInputFingerprint,finalValidationIssues:plan.finalValidationIssues,proposalChecks:p.checks};
}


async function runDet(root,id){
 const input=item(id),snapshot=JSON.stringify(input),result=await loadDet(root)(structuredClone(input));
 const row={id,state:result.ok?'plan':'refused',error:result.error??null,decision:result.decision??null,inputUnchanged:snapshot===JSON.stringify(input)};
 if(!result.ok)return row;
 const plan=result.value,a=planAudit(plan,input);
 const details=plan.weeks.flatMap(w=>w.sessions.map(s=>({week:w.weekNumber,sport:s.sport,details:s.details??'',title:s.title??''})));
 row.plan={targets:a.targets.filter(t=>t.sport==='bike'&&t.metric==='watts'),structured:a.structured.filter(t=>t.target.metric==='watts'),details,finalValidationIssues:a.finalValidationIssues,proposalChecks:a.proposalChecks,gate:a.gate,weeklyMinutes:a.rows,capsViolations:a.audit.filter(w=>!w.caps).length,quotaUnder:a.audit.filter(w=>w.under?.length).length,quotaOver:a.audit.filter(w=>w.over?.length).length,volumeOver:a.rows.filter(w=>w.minutes>input.config.weeklyHours*60).length,volumeUnknown:a.rows.filter(w=>w.unknown).length,volumeUnknownUnreported:a.rows.filter(w=>w.unknown&&!w.unknownReported).length,raceDates:a.raceDates,absBad:a.absBad,projectionHash:digest(JSON.stringify({targets:a.targets,structured:a.structured,minutes:a.rows,details,checks:a.finalValidationIssues}))};
 return row;
}
const zones=['Z1','Z2','Z3','Z4a','Z4b','Z5','Z6','Z7'];
function parseAnnotation(s){
 const m=s.match(/\(\s*(?:(<|>)\s*)?(\d+)(?:\s*-\s*(\d+))?\s*W\s*\)/i);
 if(!m)return null;
 return {lo:m[1]==='<'?0:Number(m[2]),hi:m[1]==='>'?null:Number(m[3]??m[2]),type:m[1]??(m[3]?'range':'single')};
}
function absDelta(z,a,b){
 if(!a||!b)return null;
 return z==='Z7'?Math.abs(a.lo-b.lo):a.hi===null||b.hi===null?null:Math.max(Math.abs(a.lo-b.lo),Math.abs(a.hi-b.hi));
}
function promptReview(prompt,t,grid){
 const anchored=t.meta.zoneSource.bike==='anchored';
 if(!anchored)return prompt+'\nRevue vélo : absence de grille ancrée à documenter; ne pas assimiler FTP et CP.';
 const content=prompt.replace(/ — %FTP \d+-\d+ · /g,' — vélo: zone de la grille active · ');
 return content+'\nVélo — les zones et %FTP ne sont pas interchangeables. '+(t.ftpW?'Les %FTP renvoient uniquement à la FTP renseignée; choisir la zone active pour une intention en zone, un %FTP séparé seulement si explicitement voulu.':'FTP absente : ne pas prescrire de %FTP ni de conversion FTP; une grille CP seule ne remplace pas FTP. Revue coach requise.')+' Les limites de la grille sont des références de programmation, non une mesure de LT1 ou MLSS.';
}
async function runIA(root){
 const src={};for(const [p,sha] of Object.entries(manifest)){
  const b=fs.readFileSync(path.resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[p]=b.toString();
 }
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-r26-'));
 const logger=console.log,info=console.info;console.log=console.info=(...args)=>console.error(...args);
 try{
 const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
 const traceOnly=new Set(['src/hooks/useAITrainingPlan.ts','src/pages/AITrainingPlanPage.tsx','src/components/AIPlanViewer.tsx','src/lib/plan/planDeliverySafety.ts','integrations/det/DetCoachPanel.tsx','supabase/functions/ai-training-plan/jsonPlanHandler.ts']);
 for(const [p,s] of Object.entries(src))if(!traceOnly.has(p)){
  const dest=path.join(tmp,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});
  const code=stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
   const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
   if(!target)throw Error('Unexpected nonlocal import '+spec);
   const targetMjs=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=path.relative(path.dirname(p),targetMjs);return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
  });fs.writeFileSync(dest,code);
 }
 const hook=src['src/hooks/useAITrainingPlan.ts'],handler=src['supabase/functions/ai-training-plan/jsonPlanHandler.ts'],viewer=src['src/components/AIPlanViewer.tsx'];
 assert.match(hook,/const tblBlock = formatTargetTableBlock\(targetTable\)/);
 assert.match(hook,/\$\{tblBlock\}\\n\\n\$\{quotasByChunkText\[i\]\}/);
 assert.match(hook,/_targetTable: targetTable/);
 assert.match(handler,/const valueChecked = applyValueCheck\(/);
 assert.match(viewer,/enrichWithAbsoluteValues\(session.details \?\? "", targetTable, session.sport as SportKind\)/);
 const load=p=>import(pathToFileURL(path.join(tmp,mjs(p))));
 const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:['2026-12-29T12:00:00Z']))}static now(){return RealDate.parse('2026-12-29T12:00:00Z')}};
 const {buildTargetTable,formatTargetTableBlock}=await load('src/lib/plan/targetTable.ts');
 const {anchoredBikeGrid}=await load('src/lib/zones/anchoredZoneGrid.ts');
 const {enrichWithAbsoluteValues}=await load('src/lib/plan/renderIntensities.ts');
 const {applyValueCheck}=await load('supabase/functions/ai-training-plan/valueCheck.ts');
 const rows=[];
 for(const [id,ftp,cp,status] of fixtures){
  const input=item(id),a=input.athlete,c=input.config;
  const snapshot=JSON.stringify(input);
  const props={ftp:a.ftp,vma:a.vma,css:a.css,fcMax:a.fcMax,paceThresholdSecPerKm:a.paceThresholdSecPerKm,vlamax:a.vlamax??null,vlamaxRun:a.vlamaxRun??null,vo2max:a.vo2max,weightKg:a.weightKg,tteMinBike:a.tte,fcRest:a.gridSnapshot.fc_repos??null,snapshot:a.gridSnapshot,objective:c.objective,ambition:c.ambitionMeta.effective,weeklyHours:c.weeklyHours,trainingLevel:c.ambitionMeta.trainingLevel,targetTimeMinutes:null};
  const t=buildTargetTable(props),tableBefore=JSON.stringify(t),grid=anchoredBikeGrid({...a.gridSnapshot,ftp:a.ftp,vo2max:a.vo2max,weight_kg:a.weightKg},{ambition:c.ambitionMeta.effective}),prompt=formatTargetTableBlock(t);
  const test=(details)=>{
   const session={title:'Synthetic vélo',details,sport:'bike',day:'mardi',durationMinutes:20};
   const v=applyValueCheck([{weeks:[{weekNumber:1,sessions:[session]}]}],t);
   const output=v.chunks[0].weeks[0].sessions[0].details,rendered=enrichWithAbsoluteValues(output,t,'bike');
   return {input:details,checked:output,rendered,annotation:parseAnnotation(rendered),unresolved:v.unresolvedTokens,repairs:v.repairs,trace:v.traces};
  };
  const perZone=zones.map(zone=>{
    const line=prompt.split('\n').find(x=>new RegExp('^  • '+zone+'\\s').test(x));
    const pct=line?.match(/%FTP (\d+)-(\d+)/);assert(pct,'missing prompt zone '+zone);
    const printed=[Number(pct[1]),Number(pct[2])];
    const expected=ftp?[Math.round(ftp*printed[0]/100),Math.round(ftp*printed[1]/100)]:null;
    const r=t.bikeZonesW[zone],table=r?{lo:r[0],hi:zone==='Z7'?null:r[1]}:null;
    const percent=expected?{lo:expected[0],hi:expected[1]}:null;
    const difference=absDelta(zone,table,percent);
    const disjoint=!!(table&&percent&&((table.hi!==null&&percent.lo>table.hi+1)||(percent.hi!==null&&percent.hi<table.lo-1)));
    const ref=grid?.source==='critical_confirmed'?grid.critical:null;
    return {zone,line,printed,expected,table,difference,aboveRendererTolerance:difference!==null&&difference>.04*ftp,disjoint,zoneOnly:test('20 min '+zone),zonePct:test('20 min '+zone+' ('+printed.join('-')+'% FTP)'),cpCrossing:ref!==null&&zone==='Z5'&&percent?{excess:Math.max(0,percent.hi-ref),entire:percent.lo>ref+1}:null};
  });
  const candidatePrompt=promptReview(prompt,t,grid);
  rows.push({id,ftp,cp,status,grid,table:t,prompt,candidatePrompt,perZone,inputUnchanged:JSON.stringify(input)===snapshot,tableUnchanged:JSON.stringify(t)===tableBefore,projectionNoPrintedBikeEquivalence:!candidatePrompt.split('\n').some(x=>/^  • Z\d/.test(x)&&/%FTP\s+\d+-\d+/.test(x)),projectedMissingFtp:!ftp&&candidatePrompt.includes('FTP absente'),projectedSeparation:candidatePrompt.includes('zones et %FTP ne sont pas interchangeables')});
 }
 return rows;
 }finally{console.log=logger;console.info=info;fs.rmSync(tmp,{recursive:true,force:true});}
}
function mergeReview(ia,det){
 const p=det.plan;
 const confirmed=ia.grid?.source==='critical_confirmed'?ia.grid.critical:null;
 const z2=ia.table.bikeZonesW.Z2?.[1]??null;
 const relevant=(p?.targets??[]).flatMap(t=>{
  const ref=t.domain==='moderate_lt1'?z2:['tempo','sub_threshold','mlss'].includes(t.domain)?confirmed:null;
  if(ref===null||!(t.max>ref+1))return [];
  return [{week:t.week,day:t.day,slot:t.slot,sourceId:t.sourceId,domain:t.domain,min:t.min,max:t.max,referenceW:ref,referenceKind:t.domain==='moderate_lt1'?'conventional_grid_Z2':'confirmed_CP_declared',excessW:t.max-ref,entire:t.min>ref+1,source:t.source,confidence:t.confidence}];
 });
 const details=(p?.details??[]).filter(s=>/\bCP\b|\bFTP\b|LT1|MLSS/i.test(s.details+' '+s.title));
 const nativeWarnings=(p?.finalValidationIssues??[]).filter(x=>/\bCP\b|puissance critique|\bFTP\b|LT1|MLSS/i.test(x.message));
 const proposalWarnings=(p?.proposalChecks??[]).filter(x=>/\bCP\b|puissance critique|\bFTP\b|LT1|MLSS/i.test(x.message??''));
 const promptConflicts=ia.perZone.filter(z=>z.difference!==null&&z.difference>1).map(z=>({zone:z.zone,deltaW:z.difference,table:z.table,fromPrompt:z.expected}));
 const reasons=[...!ia.ftp?['missing_ftp']:[],...promptConflicts.length?['printed_zone_percent_not_equivalent']:[],...relevant.length?['det_anchors_cross_programming_boundary']:[],...det.state==='refused'?['det_refused']:[]];
 return {id:ia.id,confirmedCP:confirmed,conventionalZ2Upper:z2,relevant,nativeWarnings,proposalWarnings,detailsMentionThreshold:details.length,promptConflicts,reasons,requiresCoachReview:reasons.length>0,neverAuthorizesPlan:true};
}
if(!isMainThread){
 try{parentPort.postMessage(await runDet(workerData.root,workerData.id));}catch(e){parentPort.postMessage({id:workerData.id,executionError:String(e.stack??e)});}
}else{
 const root=path.resolve(process.argv[2]??'.'),detRoot=path.resolve(process.argv[3]??'.');
 const ia=await runIA(root);
 const execute=id=>new Promise(resolve=>{let done=false;const w=new Worker(new URL(import.meta.url),{workerData:{root:detRoot,id}});const finish=x=>{if(done)return;done=true;clearTimeout(t);void w.terminate();resolve(x)};const t=setTimeout(()=>finish({id,executionError:'timeout 180s'}),180000);w.once('message',finish);w.once('error',e=>finish({id,executionError:String(e)}));});
 const rows=[];for(let i=0;i<fixtures.length;i+=4){rows.push(...await Promise.all(fixtures.slice(i,i+4).map(x=>execute(x[0]))));process.stderr.write('Completed '+rows.length+'/'+fixtures.length+'\n');}
 const review=ia.map(x=>mergeReview(x,rows.find(r=>r.id===x.id)));
 console.log(JSON.stringify({version:expected.version,ia,det:rows,review},null,2));if(rows.some(x=>x.executionError))process.exitCode=2;
}
