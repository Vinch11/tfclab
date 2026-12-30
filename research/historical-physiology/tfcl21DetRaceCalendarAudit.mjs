// Research-only R23, exact stable worker + observational local replay, no external calls or delivery.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
const expected={"schema":1,"version":"det-ccd8cd85b659da80150ed70a469e4d4a01dfc7a097660e05a97d3db3dcfcb410","entry":"worker.js.gz","encoding":"gzip","bytes":804727,"sha256":"419ff8aca16368f84c1e3dd274eb20db08427faf6592a0b35e157c5e046f8025","workerSha256":"7a8f44c16e1a70e07571aac862771be206300d9d2b3b5b559758cb8f0733fbe1"};
const digest=x=>createHash('sha256').update(x).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b,tol=1e-6)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol;
const positive=t=>Number.isFinite(t.min)&&Number.isFinite(t.max)&&t.min>0&&t.max>=t.min;
function base(tri=false){
 const objective=tri?'Olympic':'10K',metric=tri?'FTP':'VO2max',val=tri?250:52;
 const athlete={nom:'Synthetic R23',age:35,sex:'M',weightKg:70,vma:17,vo2max:52,paceThresholdSecPerKm:250,tte:40,fcMax:185,ftp:250,css:95,map5min:330,gridSnapshot:{ftp:250,vma:17,pace_threshold_sec_per_km:250,map5min_w:330,field_sources:{pace_threshold_sec_per_km:{source:'lab'}},critical_metrics:{running:{status:'confirmed',critical:14/3.6,reserve:200,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]},cycling:{status:'confirmed',critical:250,reserve:18000,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]}}}};
 return {athleteId:'synthetic-r23',athlete,diagnostic:{athleteId:'synthetic-r23',objectif:objective,sportFocus:tri?'triathlon':'run',limiter:{primaryLimiter:metric,insufficientData:false,gapAnalysis:[{metric,value:val,target:tri?280:58,status:'limiting',weightedImpact:10,prescriptionApplicable:true}]}},config:{athleteId:'synthetic-r23',objective,raceName:'Synthetic '+objective,raceDate:'2027-02-14',raceGoals:[{objective,raceName:'Synthetic '+objective,priority:'A',raceDate:'2027-02-14',raceFormat:'continuous'}],planStartDate:'2027-01-04',weeksAvailable:6,weeklyHours:tri?9:6,weeklyHoursSource:'coach',sessionsPerWeek:tri?8:4,maxSessionsPerDay:tri?2:1,maxDoubleDaysPerWeek:tri?2:0,strengthSessionsPerWeek:0,ambition:'age_group',ambitionMeta:{saisie:'age_group',effective:'age_group',saisieLabel:'Age group',effectiveLabel:'Age group',downgraded:false,trainingLevel:'trained',trainingLevelSource:'manual',diagnosticNote:null},constraints:'',identifiedLimitersRaw:[metric],loadHistory:{recentWeeklyHours:tri?8:5,chronicWeeklyHours:tri?8:5,recentWeeksCount:6},crossTrainingMaintenance:{velo:false,natation:false}},pageLimiterOrder:[],coachPayload:null};
}
const ids=['C0','C1','C2','C3','C4','C5','C6','C7'];
function item(id){
 const input=base(true),a=input.athlete,c=input.config;
 const [sessions,day,doubles,saturday]=[[8,2,2,false],[8,2,2,true],[7,2,2,false],[6,2,1,false],[8,2,3,false],[8,2,3,true],[8,2,1,false],[6,1,0,false]][Number(id.slice(1))];
 c.sessionsPerWeek=sessions;c.maxSessionsPerDay=day;c.maxDoubleDaysPerWeek=doubles;
 if(saturday){c.raceDate=c.raceGoals[0].raceDate='2027-02-13';}
 const metric='FTP/kg', value=a.ftp/a.weightKg, target=4;const gap={metric,value,target,status:'limiting',weightedImpact:10,prescriptionApplicable:true};
 input.diagnostic.limiter.primaryLimiter=metric;input.diagnostic.limiter.gapAnalysis=[gap];c.identifiedLimitersRaw=[metric];c.physiologicalTrace={diagnostic:{limiters:[{...gap,priority:1}]}};
 return {id,input};
}
function calendar(w,stage){
 return {week:w.week,days:w.days.map(d=>({day:d.day,items:(stage==='initial'?d.slots:d.sessions).map(s=>({sport:s.sport,role:s.role}))}))};
}
function audit(w,c){
 const d=w.days.map(x=>x.items.length), noRace=w.days.map(x=>x.items.filter(s=>s.role!=='race').length);
 const double=x=>x.filter(n=>n>1).length;
 const good=x=>x.every(n=>n<=c.maxSessionsPerDay)&&double(x)<=c.maxDoubleDaysPerWeek;
 let move=null;
 if(!good(d))for(let i=0;i<d.length;i++)for(let j=0;j<d.length;j++){
  if(move||i===j||!w.days[i].items.some(s=>s.role!=='race')||d[j]!==0)continue;
  const x=[...d];x[i]--;x[j]++;if(good(x))move={from:w.days[i].day,to:w.days[j].day};
 }
 return {week:w.week,d,noRace,double:double(d),doubleNoRace:double(noRace),total:d.reduce((a,b)=>a+b,0),cap:7+Math.min(7,c.maxDoubleDaysPerWeek)*(c.maxSessionsPerDay-1),good:good(d),goodNoRace:good(noRace),move,race:w.days.flatMap(x=>x.items.filter(s=>s.role==='race').map(()=>x.day)),sports:w.days.map(x=>x.items.map(s=>s.role==='race'?'race':s.sport).join('+'))};
}
function loadWorker(root,trace=null){
 const archive=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz'));
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'public/__det/v1/manifest.json'),'utf8'));
 if(!eq(manifest,expected)||archive.length!==expected.bytes||digest(archive)!==expected.sha256)throw Error('wrong archive');
 const bytes=gunzipSync(archive);if(digest(bytes)!==expected.workerSha256)throw Error('wrong worker');
 const now=Date.parse('2026-12-29T12:00:00Z');
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 let reply;const self={postMessage:v=>{reply=v}};
 const context=vm.createContext({self,crypto:webcrypto,TextEncoder,TextDecoder,structuredClone,Date:FixedDate,performance,console:new Proxy({}, {get:()=>()=>{}}),setTimeout,clearTimeout,URL,Blob,AbortController,DOMException});
 let code=bytes.toString('utf8');
 if(trace){
   context.capture=(stage,object,config,checks)=>trace.push({stage,weeks:object.weeks.map(w=>calendar(w,stage)),checks:checks?JSON.parse(JSON.stringify(checks)):null,caps:config?{day:config.maxSessionsPerDay,double:config.maxDoubleDaysPerWeek}:null});
   if(!code.trimEnd().endsWith('})();')||!code.includes('async function Rm(')||!code.includes('function rm('))throw Error('instrumentation anchors absent');
   code=code.trimEnd().slice(0,-5)+`const r23Rm=Rm; Rm=async function(...args){const result=await r23Rm(...args);globalThis.capture("initial",result);return result};const r23rm=rm; rm=function(...args){const ret=r23rm(...args);globalThis.capture("final",args[0],args[1],ret);return ret};})();`;
 }
 vm.runInContext(code,context,{filename:'checked-det-worker.js'});
 return async data=>{reply=null;await self.onmessage({data});if(!reply)throw Error('no reply');return reply;};
}
function nodes(v,fn){if(!v||typeof v!=='object')return;fn(v);for(const x of Object.values(v))nodes(x,fn)}
const metrics=['watts','m_per_sec','sec_per_km','sec_per_100m'];
function summarize(plan,input){
 const p=plan._detSourceProposal,c=input.config, rows=[], race=[],targets=[],missing=[],cards=[],structured=[];
 let unknown=0,durationMismatch=0,above=0,dayOver=0,doubleOver=0,wrongSport=0,sessions=0,unknownNotReported=0;
 for(const w of p.weeks){
  let minutes=0,miss=0,doubles=0;const sports={};
  for(const [di,d] of w.days.entries()){
   const training=d.sessions.filter(s=>s.role!=='race');
   if(training.length>1)doubles++;if(training.length>c.maxSessionsPerDay)dayOver++;
   for(const [si,s] of d.sessions.entries()){
    if(s.role==='race'){race.push(new Date(Date.parse(c.planStartDate+'T00:00:00Z')+((w.week-1)*7+di)*86400000).toISOString().slice(0,10));continue;}
    sessions++; sports[s.sport]=(sports[s.sport]??0)+1;
    if(c.objective==='10K'&&s.sport!=='run')wrongSport++;
    if(s.sport!=='strength'){if(Number.isFinite(s.knownMinutes))minutes+=s.knownMinutes;else miss++;if(!Number.isFinite(s.durationMinutes))miss++;}
    const parsed=plan.weeks.find(x=>x.weekNumber===w.week)?.sessions.filter(x=>x.dayIndex===di&&!x.isRest)[si];
    if(Number.isFinite(s.durationMinutes)&&(!parsed||!near(parsed.durationMin,s.durationMinutes)))durationMismatch++;
    for(const comp of s.components??[]){
      cards.push([w.week,di,comp.sourceId,comp.sport,comp.durationMinutes]);
      for(const t of comp.targets?.targets??[])if(metrics.includes(t.metric))targets.push({sport:comp.sport,domain:t.domain,metric:t.metric,min:t.min,max:t.max,source:t.source,confidence:t.confidence});
      for(const m of comp.targets?.missing??[])missing.push([comp.sport,m]);
    }
   }
  }
  if(doubles>c.maxDoubleDaysPerWeek)doubleOver++;
  if(minutes>c.weeklyHours*60+1e-6)above++;
  if(miss&&!/non certifi|préciser|inconnu/i.test(plan.weeks.find(x=>x.weekNumber===w.week)?.coachNotes??''))unknownNotReported++;
  unknown+=miss;rows.push({week:w.week,minutes,unknown:miss,doubles,sports});
 }
 for(const w of plan.weeks)for(const s of w.sessions)nodes(s.detStructuredWorkout?.nodes,x=>{
   if(x.target&&metrics.includes(x.target.metric))structured.push({sport:s.sport,domain:x.domain,metric:x.target.metric,min:x.target.min,max:x.target.max});
 });
 const targetSet=[...new Map(targets.map(t=>[JSON.stringify(t),t])).values()].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 const checks={weeks:p.weeks.length===6&&plan.weeks.length===6&&p.weeks.every((w,i)=>w.week===i+1),race:eq(race,[c.raceDate]),hours:above===0&&unknownNotReported===0,days:dayOver===0&&doubleOver===0,minutes:durationMismatch===0,targets:targets.every(positive),provenance:plan._provenance?.engine==='det'&&plan._provenance.engineVersion===expected.version&&plan._provenance.prescriptionAllowed===false&&plan._provenance.sportingAttestation===false,modelOrExplicit:targets.every(t=>['model','measured','proxy'].includes(t.confidence)),sport:wrongSport===0};
 return {checks,rows,race,sessions,unknown,above,dayOver,doubleOver,durationMismatch,unknownNotReported,counts:{targets:targets.length,structured:structured.length},targetSet,missing:[...new Set(missing.map(x=>JSON.stringify(x)))],cardHash:digest(JSON.stringify(cards)),fingerprint:p.planningInputFingerprint,limiterOrder:p.limiterOrder,structured};
}
const secs=s=>{if(typeof s!=='string')return NaN;let [m,x]=s.split(':').map(Number);return m*60+x};
function matches(source,raw){
 const hi=raw.value_max??raw.value;
 if(source.metric==='watts')return raw.unit==='W'&&near(raw.value,source.min)&&near(hi,source.max);
 if(source.metric==='m_per_sec')return raw.unit==='/km'?near(secs(raw.value),1000/source.max,.50001)&&near(secs(hi),1000/source.min,.50001):raw.unit==='m/s'&&near(raw.value,source.min)&&near(hi,source.max);
 const swim=source.metric==='sec_per_100m',dist=swim?100:1000;
 return raw.unit===(swim?'/100m':'/km')?near(secs(raw.value),source.min,.50001)&&near(secs(hi),source.max,.50001):raw.unit==='m/s'&&near(raw.value,dist/source.max)&&near(hi,dist/source.min);
}

async function runCase(root,{id,input}){
 const c=input.config,trace=[],initial=JSON.stringify(input),send=loadWorker(root),instrumented=loadWorker(root,trace);
 const ans=await send({action:'generate',input:structuredClone(input)}),probe=await instrumented({action:'generate',input:structuredClone(input)});
 const checks=trace.map(t=>({stage:t.stage,weeks:t.weeks.map(w=>audit(w,c)),checks:t.checks,caps:t.caps}));
 const match=eq(ans,probe);
 const result={id,state:ans.ok?'plan':'refused',error:ans.error??null,decision:ans.decision??null,caps:{sessions:c.sessionsPerWeek,day:c.maxSessionsPerDay,double:c.maxDoubleDaysPerWeek,race:c.raceDate},match,inputUnchanged:initial===JSON.stringify(input),trace:checks};
 if(ans.ok){
  const plan=ans.value,p=summarize(plan,input),v=await send({action:'preview',plan,scope:{kind:'all'}});
  const raw=[];if(v.ok)for(const op of v.value.ops??[])nodes(op.source?.body??op.body,x=>{if(x.type==='raw'&&['W','/km','/100m','m/s'].includes(x.unit))raw.push(x)});
  result.plan={checks:p.checks,rows:p.rows,race:p.race,counts:p.counts,targetsBySport:Object.fromEntries(['bike','swim','run'].map(s=>[s,p.targetSet.filter(t=>t.sport===s)])),preview:v.ok?{complete:v.value.precheck?.complete,ops:v.value.ops?.length,refused:v.value.precheck?.refused,problems:v.value.precheck?.planProblems,rawTargets:raw.length,structuredMatched:p.structured.filter(t=>raw.some(r=>matches(t,r))).length}: {error:v.error}};
 }
 return result;
}
if(!isMainThread){
 try{parentPort.postMessage(await runCase(workerData.root,workerData.item));}catch(e){parentPort.postMessage({id:workerData.item.id,executionError:String(e.stack??e)});}
}else{
 const root=path.resolve(process.argv[2]??'.');
 const a=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz'));if(digest(a)!==expected.sha256)throw Error('wrong archive');
 const run=id=>new Promise(resolve=>{let done=false;const w=new Worker(new URL(import.meta.url),{workerData:{root,item:item(id)}});const finish=x=>{if(done)return;done=true;clearTimeout(t);void w.terminate();resolve(x)};const t=setTimeout(()=>finish({id,executionError:'timeout 150s'}),150000);w.once('message',finish);w.once('error',e=>finish({id,executionError:String(e)}));});
 const rows=[];for(let i=0;i<ids.length;i+=4){rows.push(...await Promise.all(ids.slice(i,i+4).map(run)));process.stderr.write('Completed '+rows.length+'/'+ids.length+'\n');}
 console.log(JSON.stringify({version:expected.version,rows},null,2));if(rows.some(x=>x.executionError))process.exitCode=2;
}
