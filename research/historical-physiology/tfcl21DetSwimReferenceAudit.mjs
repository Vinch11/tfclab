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

const cases=['S0','S1','S2','S3','S4','S5','T0','T1'];
const values={recovery:120,moderate_lt1:110,mlss:100,tempo:105,vo2max:90,neuromuscular:80};
const refs=(kind='field_measurement')=>Object.fromEntries(Object.entries(values).map(([domain,value])=>[domain,{value,kind}]));
function fixture(id){
 const input=item(id.startsWith('T')?'H6':'H8');
 if(['S1','T1','S4','S5'].includes(id))input.swimDomainPaces=refs();
 if(id==='S2')input.swimDomainPaces=refs('explicit_estimate');
 if(id==='S3')input.swimDomainPaces={mlss:{value:100,kind:'field_measurement'}};
 if(id==='S4')input.swimDomainPaces.recovery.value=-120;
 if(id==='S5')input.swimDomainPaces.recovery.kind='unknown';
 if(id==='T2'){
  input.config.weeksAvailable=12;input.config.weeklyHours=12;
  input.config.raceDate=input.config.raceGoals[0].raceDate='2027-03-28';
  input.config.loadHistory.recentWeeklyHours=input.config.loadHistory.chronicWeeklyHours=9.6;
  input.swimDomainPaces=Object.fromEntries(Object.entries(values).map(([domain,value])=>[domain,{value:value+5,kind:'field_measurement'}]));
 }
 return input;
}
const patch=['balancedMetrics:s},uf());return _s(u,a)}','balancedMetrics:s,swimDomainPaces:e.swimDomainPaces},uf());return _s(u,a)}'];
function load(root,mode,trace){
 const archive=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz')),manifest=JSON.parse(fs.readFileSync(path.join(root,'public/__det/v1/manifest.json'),'utf8'));
 if(!eq(manifest,expected)||archive.length!==expected.bytes||digest(archive)!==expected.sha256)throw Error('wrong manifest or archive');
 const bytes=gunzipSync(archive);if(digest(bytes)!==expected.workerSha256)throw Error('wrong source');
 let code=bytes.toString('utf8');if(mode==='candidate'||mode==='mixed'){if(code.split(patch[0]).length!==2)throw Error('patch not unique');code=code.replace(...patch);}
 if(mode==='mixed'){const a='J&&k.push(...zi.filter(';if(code.split(a).length!==2)throw Error('mixed patch not unique');code=code.replace(a,'(J||n.completeSessions)&&k.push(...zi.filter(');}
 const now=Date.parse('2026-12-29T12:00:00Z');
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 let reply;const self={postMessage:v=>{reply=v}};
 const context=vm.createContext({self,crypto:webcrypto,TextEncoder,TextDecoder,structuredClone,Date:FixedDate,performance,console:new Proxy({}, {get:()=>()=>{}}),setTimeout,clearTimeout,URL,Blob,AbortController,DOMException});
 if(trace){context.capture=v=>trace.push(copy(v));
 if(!code.trimEnd().endsWith('})();')||!code.includes('function Pm(')||!code.includes('function Rt(')||!code.includes('function ge('))throw Error('observer anchors missing');
 code=code.trimEnd().slice(0,-5)+`const r25Pm=Pm;Pm=function(...a){globalThis.capture({swimDomainPaces:a[2]?.swimDomainPaces??null});return r25Pm(...a)};globalThis.r25card=id=>{const c=ge(id);return c?{id:c.id,domains:c.prescription.physiologicalIntent.domainIds,policy:c.prescription.individualization.swimCssPolicy}:null};globalThis.r25resolve=(id,input)=>Rt(ge(id),input);})();`;}
 vm.runInContext(code,context,{filename:'checked-det-worker.js'});
 return {card:id=>copy(context.r25card(id)),resolve:(id,input)=>copy(context.r25resolve(id,input)),generate:async input=>{reply=null;await self.onmessage({data:{action:'generate',input}});if(!reply)throw Error('no reply');return reply;}};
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

const qualifier='qualitative_timeboxed_no_pace_conversion';
const measureKind='field_measurement';
function targetErrors(targets,ref,card){
 const errors=[];
 for(const t of targets){
  const c=card(t.sourceId);
  const x=ref?.[t.domain];
  if(c?.policy===qualifier)errors.push('qualitative_target');
  if(!c?.domains.includes(t.domain))errors.push('foreign_domain');
  if(t.metric!=='sec_per_100m'||!x||t.min!==x.value||t.max!==x.value||!(t.min>0)||t.source!=='direct_athlete_pace'||t.confidence!==(x.kind==='explicit_estimate'?'model':'measured'))errors.push('target_contract');
 }
 return errors;
}
async function run(root,id,mode){
 const input=fixture(id),snapshot=JSON.stringify(input),trace=[];
 const loader=load(root,mode,trace);
 const result=await loader.generate(structuredClone(input));
 const row={id,mode,state:result.ok?'plan':'refused',error:result.error??null,decision:result.decision??null,inputUnchanged:snapshot===JSON.stringify(input),trace,expectedRefs:input.swimDomainPaces??null};
 if(!result.ok)return row;
 const plan=result.value,a=planAudit(plan,input);
 const cs=plan._detSourceProposal.weeks.flatMap(w=>w.days.flatMap(d=>d.sessions.filter(s=>s.role!=='race').flatMap(s=>s.components.filter(c=>c.sport==='swim').map(c=>({id:c.sourceId,duration:c.durationMinutes,targets:c.targets})))));
 const byId=Object.fromEntries([...new Set(cs.map(x=>x.id))].map(id=>[id,loader.card(id)]));
 const targets=a.targets.filter(t=>t.sport==='swim');
 const swimStructured=a.structured.filter(t=>t.target.metric==='sec_per_100m');
 const targetKey=t=>JSON.stringify([t.domain,t.metric,t.min,t.max,t.source,t.confidence]);
 const targetKeys=new Set(targets.map(targetKey));
 const nodeKeys=new Set(swimStructured.map(x=>targetKey({domain:x.domain,...x.target})));
 const errors=targetErrors(targets,input.swimDomainPaces,id=>byId[id]);
 if(swimStructured.some(x=>!targetKeys.has(targetKey({domain:x.domain,...x.target}))))errors.push('structured_target_without_source');
 const missingRestitution=targets.filter(t=>!nodeKeys.has(targetKey(t))).length;
 row.plan={swimCount:cs.length,qualitative:cs.filter(c=>byId[c.id]?.policy===qualifier).length,sourceIds:Object.keys(byId).sort(),cardMeta:byId,swimTargets:targets.length,uniqueSwimTargets:[...targetKeys].sort(),swimStructured:swimStructured.length,missingRestitution,errors,swimMissing:cs.filter(c=>c.targets.status!=='resolved').length,swimUnknown:cs.filter(c=>c.duration===null).length,nonSwimTargets:a.targets.filter(t=>t.sport!=='swim').length,capsViolations:a.audit.filter(w=>!w.caps).length,quotaUnder:a.audit.filter(w=>w.under?.length).length,quotaOver:a.audit.filter(w=>w.over?.length).length,volumeOver:a.rows.filter(w=>w.minutes>input.config.weeklyHours*60).length,volumeUnknown:a.rows.filter(w=>w.unknown).length,volumeUnknownUnreported:a.rows.filter(w=>w.unknown&&!w.unknownReported).length,raceDates:a.raceDates,weeklyMinutes:a.rows.map(w=>w.minutes),phase:plan._detSourceProposal.weeks.map(w=>w.phase),calendar:plan._detSourceProposal.weeks.map(w=>w.days.map(d=>d.sessions.map(s=>[s.sport,s.role]))),finalIssues:a.finalValidationIssues,proposalChecks:a.proposalChecks,projectionHash:digest(JSON.stringify({targets:a.targets,structured:a.structured,minutes:a.rows,checks:a.finalValidationIssues,cal:plan._detSourceProposal.weeks.map(w=>w.days.map(d=>d.sessions.map(s=>[s.sport,s.role,s.durationMinutes,s.components.map(c=>c.sourceId)])))}))};
 return row;
}
function direct(root){
 const l=load(root,'native',[]);
 const ids=['001','007','009','010','011','215'].map(x=>'V3P_SWIM_'+x);
 const kinds=Object.fromEntries(Object.keys(values).map(k=>[k,measureKind]));
 const estimated=Object.fromEntries(Object.keys(values).map(k=>[k,'explicit_estimate']));
 const specimens=[
  ['none',{cssSecPer100m:95}],
  ['measure',{swimDomainPacesSecPer100m:values,swimDomainPaceKinds:kinds}],
  ['estimate',{swimDomainPacesSecPer100m:values,swimDomainPaceKinds:estimated}],
  ['partial',{swimDomainPacesSecPer100m:{mlss:100},swimDomainPaceKinds:{mlss:measureKind}}],
  ['proxy',{cssSecPer100m:95,coachConfirmsCssAsMlssProxy:true}],
  ['invalid',{swimDomainPacesSecPer100m:{recovery:-120},swimDomainPaceKinds:{recovery:measureKind}}],
  ['noKind',{swimDomainPacesSecPer100m:values}]
 ];
 return ids.flatMap(id=>specimens.map(([name,input])=>{
  const card=l.card(id);if(!card)return {id,name,error:'card unavailable'};
  const r=l.resolve(id,input),errors=[];
  const expectedDomains=card.policy===qualifier?[]:card.domains.filter(d=>d!==null);
  const expectedMissing=[];
  for(const domain of expectedDomains){
   const value=input.swimDomainPacesSecPer100m?.[domain],kind=input.swimDomainPaceKinds?.[domain],valid=Number.isFinite(value)&&value>0;
   const proxy=!valid&&domain==='mlss'&&input.coachConfirmsCssAsMlssProxy===true;
   const t=r.targets.filter(t=>t.domain===domain);
   if(!valid&&!proxy){expectedMissing.push('swim_domain_pace_sec_per_100m.'+domain);if(t.length)errors.push('missing_target_created');continue;}
   if(t.length!==1){errors.push('target_count');continue;}
   const q=t[0],wanted=valid?value:95;
   if(q.metric!=='sec_per_100m'||q.min!==wanted||q.max!==wanted||q.source!==(proxy?'coach_approved_css_proxy':'direct_athlete_pace')||q.confidence!==(proxy?'proxy':kind==='explicit_estimate'?'model':'measured'))errors.push('target_value_source');
   if(valid&&!kind&&q.confidence==='measured')errors.push('unattested_measurement');
  }
  if(r.targets.some(t=>!expectedDomains.includes(t.domain)||!(t.min>0)))errors.push('foreign_or_invalid');
  if(!eq([...r.missing].sort(),expectedMissing.sort())||r.status!==(expectedMissing.length?'unresolved':'resolved'))errors.push('missing_status');
  return {id,name,card,result:r,errors};
 }));
}
if(!isMainThread){
 try{parentPort.postMessage(await run(workerData.root,workerData.id,workerData.mode));}catch(e){parentPort.postMessage({id:workerData.id,mode:workerData.mode,executionError:String(e.stack??e)});}
}else{
 const root=path.resolve(process.argv[2]??'.');
 const mixedAudit=process.argv.includes('--mixed-audit');
 const directRows=mixedAudit?[]:direct(root);
 const tasks=mixedAudit?[...['S0','T0','S1','T1'].map(id=>({id,mode:'mixed'})),...['native','candidate','mixed'].map(mode=>({id:'T2',mode}))]:cases.flatMap(id=>['native','candidate'].map(mode=>({id,mode})));
 const execute=({id,mode})=>new Promise(resolve=>{let done=false;const w=new Worker(new URL(import.meta.url),{workerData:{root,id,mode}});const finish=x=>{if(done)return;done=true;clearTimeout(t);void w.terminate();resolve(x)};const t=setTimeout(()=>finish({id,mode,executionError:'timeout 180s'}),180000);w.once('message',finish);w.once('error',e=>finish({id,mode,executionError:String(e)}));});
 const rows=[];for(let i=0;i<tasks.length;i+=4){rows.push(...await Promise.all(tasks.slice(i,i+4).map(execute)));process.stderr.write('Completed '+rows.length+'/'+tasks.length+'\n');}
 console.log(JSON.stringify({version:expected.version,candidate:mixedAudit?'two substitutions, mixed catalogue, modified copy only':'one-option transport, modified copy only',directRows,rows},null,2));if(rows.some(x=>x.executionError))process.exitCode=2;
}
