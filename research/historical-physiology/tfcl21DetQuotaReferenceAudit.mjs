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
const patches=[
 ['sessionsPerWeek:$e,maxSessionsPerDay:i.maxSessionsPerDay,bannedSports:je','sessionsPerWeek:$e,maxSessionsPerDay:i.maxSessionsPerDay,maxDoubleDaysPerWeek:i.maxDoubleDaysPerWeek,bannedSports:je'],
 ['return Number.isInteger(a.maxSessionsPerDay)&&a.maxSessionsPerDay>0','if(Number.isInteger(a.maxDoubleDaysPerWeek)&&a.maxDoubleDaysPerWeek>=0)u={...u,quota:{...u.quota,maxDoubleDaysPerWeek:a.maxDoubleDaysPerWeek}};return Number.isInteger(a.maxSessionsPerDay)&&a.maxSessionsPerDay>0'],
 ['d(k).slots.length<e.maxSessionsPerDay&&!d(k).isRest&&','d(k).slots.length<e.maxSessionsPerDay&&!d(k).isRest&&!(d(k).slots.length===1&&e.maxDoubleDaysPerWeek!==void 0&&l.filter(z=>z.slots.length>=2).length>=e.maxDoubleDaysPerWeek)&&'],
 ['p.isRest||f.length>=i.maxSessionsPerDay||f.some(_=>_.sport===m)','p.isRest||f.length>=i.maxSessionsPerDay||f.length===1&&i.maxDoubleDaysPerWeek!==void 0&&t.filter(z=>z.slots.length>=2).length>=i.maxDoubleDaysPerWeek||f.some(_=>_.sport===m)']
];
const ids=Array.from({length:10},(_,i)=>'H'+i);
const matrix=[
 ['Olympic',8,10,9,2,3,'FTP/kg'],['Olympic',8,10,9,2,3,'FTP/kg'],['Olympic',8,10,9,2,3,'FTP/kg'],['Olympic',8,10,9,2,3,'FTP/kg'],['Olympic',8,10,9,2,3,'FTP/kg'],
 ['Sprint',8,7,7,2,1,'FTP/kg'],['703',10,11,10,3,4,'FTP/kg'],['10K',8,6,5,1,0,'VO2max'],['Natation CSS',8,5,4,1,0,'CSS'],['Cyclisme FTP',8,6,4,1,0,'FTP']
];
function item(id){
 const [objective,weeksAvailable,weeklyHours,sessionsPerWeek,maxSessionsPerDay,maxDoubleDaysPerWeek,metric]=matrix[Number(id.slice(1))];
 const raceDate=new Date(Date.parse('2027-01-04T00:00:00Z')+(weeksAvailable*7-1)*86400000).toISOString().slice(0,10);
 const athlete={nom:'Synthetic R24',age:35,sex:'M',weightKg:70,vma:17,vo2max:52,paceThresholdSecPerKm:250,tte:40,fcMax:185,ftp:250,css:95,map5min:330,gridSnapshot:{ftp:250,vma:17,pace_threshold_sec_per_km:250,map5min_w:330,field_sources:{pace_threshold_sec_per_km:{source:'lab'}},critical_metrics:{running:{status:'confirmed',critical:14/3.6,reserve:200,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]},cycling:{status:'confirmed',critical:250,reserve:18000,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]}}}};
 if(id==='H1')athlete.css=105;
 if(id==='H2')athlete.ftp=athlete.gridSnapshot.ftp=225;
 if(id==='H3')athlete.gridSnapshot.critical_metrics.cycling.critical=220;
 if(id==='H4')delete athlete.css;
 const [value,target]=metric==='FTP/kg'?[athlete.ftp/70,4]:metric==='VO2max'?[52,58]:metric==='CSS'?[95,85]:[250,280];
 const gap={metric,value,target,status:'limiting',weightedImpact:10,prescriptionApplicable:true};
 const sportFocus=objective==='10K'?'run':objective==='Natation CSS'?'swim':objective==='Cyclisme FTP'?'bike':'triathlon';
 const athleteId='synthetic-r24';
 const config={athleteId,objective,raceName:'Synthetic '+objective,raceDate,raceGoals:[{objective,raceName:'Synthetic '+objective,priority:'A',raceDate,raceFormat:'continuous'}],planStartDate:'2027-01-04',weeksAvailable,weeklyHours,weeklyHoursSource:'coach',sessionsPerWeek,maxSessionsPerDay,maxDoubleDaysPerWeek,strengthSessionsPerWeek:0,ambition:'age_group',ambitionMeta:{saisie:'age_group',effective:'age_group',saisieLabel:'Age group',effectiveLabel:'Age group',downgraded:false,trainingLevel:'trained',trainingLevelSource:'manual',diagnosticNote:null},constraints:'',identifiedLimitersRaw:[metric],loadHistory:{recentWeeklyHours:weeklyHours*.8,chronicWeeklyHours:weeklyHours*.8,recentWeeksCount:6},crossTrainingMaintenance:{velo:false,natation:false},physiologicalTrace:{diagnostic:{limiters:[{...gap,priority:1}]}}};
 return {athleteId,athlete,config,diagnostic:{athleteId,objectif:objective,sportFocus,limiter:{primaryLimiter:metric,insufficientData:false,gapAnalysis:[gap]}},pageLimiterOrder:[],coachPayload:null};
}
const sports=['swim','bike','run','brick','strength'];
function compactQuota(map){
 return Object.fromEntries(Object.entries(map??{}).map(([id,e])=>[id,{quota:e.quota,floors:e.floors,weekType:e.weekType,phase:e.phase,volumeBudget:e.volumeBudget,layout:e.layout?{officialRaceOutsideTrainingQuota:e.layout.officialRaceOutsideTrainingQuota,targetsBySport:e.layout.targetsBySport,requiredEvents:e.layout.requiredEvents,days:e.layout.days.map(d=>({day:d.dayName,rest:d.isRest,slots:d.slots.map(s=>({sport:s.sport,role:s.isRaceEvent?'race':s.isLongSession?'long':s.isKeySession?'key':'support',minimumMinutes:s.minDurationMin??null,maximumMinutes:s.maxDurationMin??null}))}))}:null}]));
}
const compactSessions=s=>({sport:s.sport,role:s.role,durationMinutes:s.durationMinutes??null,knownMinutes:s.knownMinutes??null,components:(s.components??[]).map(c=>({sport:c.sport,durationMinutes:c.durationMinutes??null,sourceId:c.sourceId,sourceDomain:c.sourceDomain,targets:c.targets}))});
function compactProposal(object,stage){
 return object.weeks.map(w=>({week:w.week,weekType:w.weekType,phase:w.phase,days:w.days.map(d=>({day:d.day,rest:d.rest,slots:stage==='initial'?d.slots.map(s=>({sport:s.sport,role:s.role,minimumMinutes:s.minimumMinutes,maximumMinutes:s.maximumMinutes})):d.sessions.map(compactSessions)}))}));
}
function load(root,mode,trace){
 const archive=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz')),manifest=JSON.parse(fs.readFileSync(path.join(root,'public/__det/v1/manifest.json'),'utf8'));
 if(!eq(manifest,expected)||archive.length!==expected.bytes||digest(archive)!==expected.sha256)throw Error('wrong manifest or archive');
 const bytes=gunzipSync(archive);if(digest(bytes)!==expected.workerSha256)throw Error('wrong source');
 let code=bytes.toString('utf8');if(mode==='candidate')for(const [a,b] of patches){if(code.split(a).length!==2)throw Error('patch not unique');code=code.replace(a,()=>b);}
 const now=Date.parse('2026-12-29T12:00:00Z');
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 let reply;const self={postMessage:v=>{reply=v}};
 const context=vm.createContext({self,crypto:webcrypto,TextEncoder,TextDecoder,structuredClone,Date:FixedDate,performance,console:new Proxy({}, {get:()=>()=>{}}),setTimeout,clearTimeout,URL,Blob,AbortController,DOMException});
 if(trace){
   context.capture=(stage,object,checks)=>trace.push(copy(stage==='quota'?{stage,quota:compactQuota(object.weeklyQuotas)}:{stage,weeks:compactProposal(object,stage),checks:checks??null}));
   if(!code.trimEnd().endsWith('})();')||!code.includes('function pr(')||!code.includes('async function Rm(')||!code.includes('function rm('))throw Error('observer anchors missing');
   code=code.trimEnd().slice(0,-5)+`const r24pr=pr;pr=function(...a){const ret=r24pr(...a);globalThis.capture('quota',ret);return ret};const r24Rm=Rm;Rm=async function(...a){const ret=await r24Rm(...a);globalThis.capture('initial',ret);return ret};const r24rm=rm;rm=function(...a){const ret=r24rm(...a);globalThis.capture('final',a[0],ret);return ret};})();`;
 }
 vm.runInContext(code,context,{filename:'checked-det-worker.js'});
 return async data=>{reply=null;await self.onmessage({data});if(!reply)throw Error('no reply');return reply;};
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
async function run(root,id,mode){
 const input=item(id),snapshot=JSON.stringify(input),trace=[];
 const result=await load(root,mode,trace)({action:'generate',input:structuredClone(input)});
 let observerMatch=null;
 if(mode==='native'&&['H0','H7'].includes(id)){
  const plain=await load(root,'native',null)({action:'generate',input:structuredClone(input)});observerMatch=eq(result,plain);
 }
 const quotaCalls=trace.filter(x=>x.stage==='quota');
 const unique=[...new Map(quotaCalls.map(x=>[JSON.stringify(x.quota),x.quota])).values()];
 let latest=null;const observations=[];
 for(const t of trace){if(t.stage==='quota'){latest=t.quota;continue;}observations.push({stage:t.stage,quotaIndex:latest?unique.findIndex(q=>eq(q,latest)):null,checks:t.checks,weeks:t.weeks.map(w=>account(w,latest?.[w.week],input.config,t.stage))});}
 return {id,mode,state:result.ok?'plan':'refused',error:result.error??null,decision:result.decision??null,observerMatch,inputUnchanged:snapshot===JSON.stringify(input),config:{objective:input.config.objective,weeklyHours:input.config.weeklyHours,sessionsPerWeek:input.config.sessionsPerWeek,maxSessionsPerDay:input.config.maxSessionsPerDay,maxDoubleDaysPerWeek:input.config.maxDoubleDaysPerWeek,ftp:input.athlete.ftp,cp:input.athlete.gridSnapshot.critical_metrics.cycling.critical,css:input.athlete.css??null},quotaCalls:quotaCalls.length,uniqueQuotas:unique,observations,...result.ok?{plan:planAudit(result.value,input)}:{}};
}
if(!isMainThread){
 try{parentPort.postMessage(await run(workerData.root,workerData.id,workerData.mode));}catch(e){parentPort.postMessage({id:workerData.id,mode:workerData.mode,executionError:String(e.stack??e)});}
}else{
 const root=path.resolve(process.argv[2]??'.');
 const tasks=ids.flatMap(id=>['native','candidate'].map(mode=>({id,mode})));
 const execute=({id,mode})=>new Promise(resolve=>{let done=false;const w=new Worker(new URL(import.meta.url),{workerData:{root,id,mode}});const finish=x=>{if(done)return;done=true;clearTimeout(t);void w.terminate();resolve(x)};const t=setTimeout(()=>finish({id,mode,executionError:'timeout 180s'}),180000);w.once('message',finish);w.once('error',e=>finish({id,mode,executionError:String(e)}));});
 const rows=[];for(let i=0;i<tasks.length;i+=4){rows.push(...await Promise.all(tasks.slice(i,i+4).map(execute)));process.stderr.write('Completed '+rows.length+'/'+tasks.length+'\n');}
 console.log(JSON.stringify({version:expected.version,candidate:'modified copy, not authenticated stable; no export',rows},null,2));if(rows.some(x=>x.executionError))process.exitCode=2;
}
