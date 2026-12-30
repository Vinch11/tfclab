// Research-only R22, exact stable worker, no external calls or delivery.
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
 const athlete={nom:'Synthetic R22',age:35,sex:'M',weightKg:70,vma:17,vo2max:52,paceThresholdSecPerKm:250,tte:40,fcMax:185,ftp:250,css:95,map5min:330,gridSnapshot:{ftp:250,vma:17,pace_threshold_sec_per_km:250,map5min_w:330,field_sources:{pace_threshold_sec_per_km:{source:'lab'}},critical_metrics:{running:{status:'confirmed',critical:14/3.6,reserve:200,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]},cycling:{status:'confirmed',critical:250,reserve:18000,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]}}}};
 return {athleteId:'synthetic-r22',athlete,diagnostic:{athleteId:'synthetic-r22',objectif:objective,sportFocus:tri?'triathlon':'run',limiter:{primaryLimiter:metric,insufficientData:false,gapAnalysis:[{metric,value:val,target:tri?280:58,status:'limiting',weightedImpact:10,prescriptionApplicable:true}]}},config:{athleteId:'synthetic-r22',objective,raceName:'Synthetic '+objective,raceDate:'2027-02-14',raceGoals:[{objective,raceName:'Synthetic '+objective,priority:'A',raceDate:'2027-02-14',raceFormat:'continuous'}],planStartDate:'2027-01-04',weeksAvailable:6,weeklyHours:tri?9:6,weeklyHoursSource:'coach',sessionsPerWeek:tri?8:4,maxSessionsPerDay:tri?2:1,maxDoubleDaysPerWeek:tri?2:0,strengthSessionsPerWeek:0,ambition:'age_group',ambitionMeta:{saisie:'age_group',effective:'age_group',saisieLabel:'Age group',effectiveLabel:'Age group',downgraded:false,trainingLevel:'trained',trainingLevelSource:'manual',diagnosticNote:null},constraints:'',identifiedLimitersRaw:[metric],loadHistory:{recentWeeklyHours:tri?8:5,chronicWeeklyHours:tri?8:5,recentWeeksCount:6},crossTrainingMaintenance:{velo:false,natation:false}},pageLimiterOrder:[],coachPayload:null};
}
const ids=process.argv.includes('--ftpkg-addendum')?['S0','S1','S2','S3']:['R0','R1','R2','R3','R4','R5','R6','T0','T1','T2','T3','T4','T5'];
function item(id){
 const input=base(!id.startsWith('R')),a=input.athlete,c=input.config,g=a.gridSnapshot;
 switch(id){
 case 'R1':g.critical_metrics.running.critical=12.5/3.6;break;
 case 'R2':a.paceThresholdSecPerKm=g.pace_threshold_sec_per_km=275;break;
 case 'R3':a.vma=g.vma=16;break;
 case 'R4':delete a.paceThresholdSecPerKm;g.pace_threshold_sec_per_km=null;break;
 case 'R5':c.weeklyHours=4;break;
 case 'T1':a.ftp=g.ftp=225;break;
 case 'T2':g.critical_metrics.cycling.critical=220;break;
 case 'T3':a.css=105;break;
 case 'T4':delete a.ftp;g.ftp=null;break;
 case 'T5':c.weeklyHours=7;break;
 case 'S1':a.ftp=g.ftp=225;break;
 case 'S2':g.critical_metrics.cycling.critical=220;break;
 case 'S3':a.css=105;break;
 }
 if(id.startsWith('S')){const metric='FTP/kg', value=a.ftp/a.weightKg, target=4;const gap={metric,value,target,status:'limiting',weightedImpact:10,prescriptionApplicable:true};input.diagnostic.limiter.primaryLimiter=metric;input.diagnostic.limiter.gapAnalysis=[gap];c.identifiedLimitersRaw=[metric];c.physiologicalTrace={diagnostic:{limiters:[{...gap,priority:1}]}};}
 return {id,input};
}
function loadWorker(root){
 const archive=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz'));
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'public/__det/v1/manifest.json'),'utf8'));
 if(!eq(manifest,expected)||archive.length!==expected.bytes||digest(archive)!==expected.sha256)throw Error('wrong archive');
 const bytes=gunzipSync(archive);if(digest(bytes)!==expected.workerSha256)throw Error('wrong worker');
 const now=Date.parse('2026-12-29T12:00:00Z');
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 let reply;const self={postMessage:v=>{reply=v}};
 const context=vm.createContext({self,crypto:webcrypto,TextEncoder,TextDecoder,structuredClone,Date:FixedDate,performance,console:new Proxy({}, {get:()=>()=>{}}),setTimeout,clearTimeout,URL,Blob,AbortController,DOMException});
 vm.runInContext(bytes.toString('utf8'),context,{filename:'checked-det-worker.js'});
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
 const send=loadWorker(root),initial=JSON.stringify(input),ans=await send({action:'generate',input:structuredClone(input)});
 const ref={athlete:input.athlete,hours:input.config.weeklyHours};
 if(!ans.ok)return {id,state:'refused',error:ans.error,decision:ans.decision??null,inputUnchanged:initial===JSON.stringify(input),ref};
 const plan=ans.value,p=summarize(plan,input),v=await send({action:'preview',plan,scope:{kind:'all'}});
 let preview;
 if(v.ok){
  const raw=[];for(const op of v.value.ops??[])nodes(op.source?.body??op.body,x=>{if(x.type==='raw'&&['W','/km','/100m','m/s'].includes(x.unit))raw.push(x)});
  preview={complete:v.value.precheck?.complete,ops:v.value.ops?.length,refused:v.value.precheck?.refused,problems:v.value.precheck?.planProblems,rawTargets:raw.length,structuredMatched:p.structured.filter(t=>raw.some(r=>matches(t,r))).length,planSha256:v.value.planSha256,opsSha256:v.value.opsSha256};
 }else preview={error:v.error};
 const vo=p.targetSet.filter(t=>t.sport==='run'&&t.domain==='vo2max'),a=input.athlete;
 const voArithmetic=vo.length&&Number.isFinite(a.paceThresholdSecPerKm)?vo.every(t=>t.metric==='m_per_sec'&&near(t.min,+(1.03*1000/a.paceThresholdSecPerKm).toFixed(3))&&near(t.max,a.vma/3.6)):null;
 // Incomplete target matching is a lower bound, no claim of per-occurrence export identity.
 delete p.structured;
 return {id,state:'plan',...p,voArithmetic,preview,inputUnchanged:initial===JSON.stringify(input),ref};
}
function compare(rows){
 const out=[];
 for(const row of rows){
  const b=rows.find(x=>x.id===row.id[0]+'0'),control=['R0','R6','T0','S0'].includes(row.id);
  if(!b||!row.ref||!b.ref){out.push({id:row.id,status:'unavailable'});continue;}
  const changed=!eq(row.ref,b.ref);
  const review=changed?'review_required':row.state==='plan'?'preview_only':'native_refusal';
  const comp={id:row.id,changed,review,expectedReview:control?!changed:changed,baseState:b.state,state:row.state,archivePreviewComplete:b.preview?.complete??null};
  if(row.state==='plan'&&b.state==='plan'){
   comp.fingerprintChanged=row.fingerprint!==b.fingerprint;comp.cardsChanged=row.cardHash!==b.cardHash;
   comp.targetsChanged=!eq(row.targetSet,b.targetSet);
   comp.targetsBySport=Object.fromEntries(['run','bike','swim'].map(s=>[s,!eq(row.targetSet.filter(t=>t.sport===s),b.targetSet.filter(t=>t.sport===s))]));
   comp.previewOpsChanged=row.preview?.opsSha256!==b.preview?.opsSha256;
   comp.weekMinutes= row.rows.map(w=>w.minutes);
   if(['T1','S1'].includes(row.id)){
    const a=row.targetSet.filter(t=>t.sport==='bike'&&!['vo2max','neuromuscular'].includes(t.domain));
    const pairs=a.filter(t=>b.targetSet.some(v=>v.sport==='bike'&&v.domain===t.domain&&v.metric===t.metric));
    comp.ftpPairMatches=[pairs.filter(t=>b.targetSet.some(v=>v.sport==='bike'&&v.domain===t.domain&&v.metric==='watts'&&near(t.min,v.min*225/250,.11)&&near(t.max,v.max*225/250,.11))).length,pairs.length];
   }
  }
  out.push(comp);
 }
 return out;
}
if(!isMainThread){
 try{parentPort.postMessage(await runCase(workerData.root,workerData.item));}catch(e){parentPort.postMessage({id:workerData.item.id,executionError:String(e.message??e)});}
}else{
 const root=path.resolve(process.argv[2]??'.');
 // Fail fast before entering any worker if archive mismatches.
 const a=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz'));if(digest(a)!==expected.sha256)throw Error('wrong archive');
 const run=id=>new Promise(resolve=>{let done=false;const w=new Worker(new URL(import.meta.url),{workerData:{root,item:item(id)}});const finish=x=>{if(done)return;done=true;clearTimeout(t);void w.terminate();resolve(x)};const t=setTimeout(()=>finish({id,executionError:'timeout 75s'}),75000);w.once('message',finish);w.once('error',e=>finish({id,executionError:String(e)}));});
 const rows=[];for(let i=0;i<ids.length;i+=4){rows.push(...await Promise.all(ids.slice(i,i+4).map(run))); process.stderr.write('Completed '+rows.length+'/'+ids.length+'\n');}
 console.log(JSON.stringify({version:expected.version,rows,comparisons:compare(rows)},null,2));
 if(rows.some(x=>x.executionError))process.exitCode=2;
}
