// R-A2Z-06: synthetic-only execution of the actual checked-in DET worker.
// No app, no athlete data, no fetch, no external model, no delivery.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
const expected={"schema":1,"version":"det-ccd8cd85b659da80150ed70a469e4d4a01dfc7a097660e05a97d3db3dcfcb410","entry":"worker.js.gz","encoding":"gzip","bytes":804727,"sha256":"419ff8aca16368f84c1e3dd274eb20db08427faf6592a0b35e157c5e046f8025","workerSha256":"7a8f44c16e1a70e07571aac862771be206300d9d2b3b5b559758cb8f0733fbe1"};
const digest=b=>createHash('sha256').update(b).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const base=()=>({athleteId:'synthetic-a',athlete:{nom:'Synthetic A',age:35,sex:'M',weightKg:70,vma:17,vo2max:52,paceThresholdSecPerKm:250,tte:40,fcMax:185},diagnostic:{athleteId:'synthetic-a',objectif:'10K',sportFocus:'run',limiter:{primaryLimiter:'VO2max',insufficientData:false,gapAnalysis:[{metric:'VO2max',value:52,target:58,status:'limiting',weightedImpact:10,prescriptionApplicable:true}]}},config:{athleteId:'synthetic-a',objective:'10K',raceName:'Synthetic 10K',raceDate:'2027-02-14',raceGoals:[{objective:'10K',raceName:'Synthetic 10K',priority:'A',raceDate:'2027-02-14',raceFormat:'continuous'}],planStartDate:'2027-01-04',weeksAvailable:6,weeklyHours:6,weeklyHoursSource:'coach',sessionsPerWeek:4,maxSessionsPerDay:1,maxDoubleDaysPerWeek:0,strengthSessionsPerWeek:0,ambition:'age_group',ambitionMeta:{saisie:'age_group',effective:'age_group',saisieLabel:'Age group',effectiveLabel:'Age group',downgraded:false,trainingLevel:'trained',trainingLevelSource:'manual',diagnosticNote:null},constraints:'',identifiedLimitersRaw:['VO2max'],loadHistory:{recentWeeklyHours:5,chronicWeeklyHours:5,recentWeeksCount:6},crossTrainingMaintenance:{velo:false,natation:false}},pageLimiterOrder:[],coachPayload:null});
const cases=Array.from({length:14},(_,i)=>{const a=base(),id=i+1,c=a.config;
switch(id){case 2:c.constraints='Pas lundi; pas mercredi; pas vendredi';break;case 3:c.constraints='Uniquement mardi, jeudi, samedi et dimanche';break;case 4:c.constraints='Uniquement mardi et jeudi';break;case 5:a.diagnostic.objectif='Marathon';break;case 6:a.diagnostic.athleteId='synthetic-other';break;case 7:delete c.weeklyHours;break;case 8:c.weeklyHours=0;break;case 9:c.planStartDate='2027-02-30';break;case 10:a.diagnostic.limiter.gapAnalysis[0].prescriptionApplicable=false;break;case 11:a.pageLimiterOrder=['TTE','VO2max'];break;case 12:c.constraints='Pas de course à pied';break;case 13:c.raceDate=c.raceGoals[0].raceDate='2027-02-21';break;case 14:delete a.athlete.vma;delete a.athlete.paceThresholdSecPerKm;break;}
return {id,input:a}});
const allDays=[0,1,2,3,4,5,6];
const permitted=id=>id===2||id===3?[1,3,5,6]:id===4?[1,3]:allDays;
const validDate=d=>{const t=Date.parse(d+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===d};
const reviewBefore=a=>{const c=a.config,reason=[];
 if(a.athleteId!==a.diagnostic.athleteId||c.athleteId!==a.athleteId)reason.push('identity');
 if(a.diagnostic.objectif!==c.objective)reason.push('objective');
 if(!validDate(c.planStartDate)||!validDate(c.raceDate)||Date.parse(c.raceDate)<Date.parse(c.planStartDate)||Date.parse(c.raceDate)>=Date.parse(c.planStartDate)+c.weeksAvailable*7*86400000)reason.push('calendar');
 if(!Number.isFinite(c.weeklyHours)||c.weeklyHours<=0)reason.push('hours');
 if(a.pageLimiterOrder.length&&!eq(a.pageLimiterOrder,c.identifiedLimitersRaw))reason.push('order');
 if(!a.pageLimiterOrder.length&&!a.coachPayload&&c.identifiedLimitersRaw.some(k=>!a.diagnostic.limiter.gapAnalysis.some(g=>g.metric===k&&g.prescriptionApplicable!==false)))reason.push('rank');
 if(/^Uniquement /i.test(c.constraints))reason.push('confirm_allowlist');
 return reason;};
function summary(plan,id,input){
 const p=plan._detSourceProposal,c=input.config, rows=[], race=[], targetExamples=[];
 let missing=0, mismatch=0, paceWithoutAnchor=0, targetMissing=0, invalidSport=0, forbidden=0,doubles=0,above=0;
 for(const w of p.weeks){
  let minutes=0, count=0, weekMissing=0, delta=0, denied=0;
  for(const [di,d] of w.days.entries()){
   if(d.sessions.length>1)doubles++;
   for(const [si,s] of d.sessions.entries()){
    if(s.role==='race'){const dt=new Date(Date.parse(c.planStartDate+'T00:00:00Z')+((w.week-1)*7+di)*86400000);race.push(Number.isFinite(dt.getTime())?dt.toISOString().slice(0,10):'invalid');continue;}
    if(!permitted(id).includes(di)){forbidden++;denied++;}
    if(s.sport!=='run')invalidSport++;
    count++;
    if(Number.isFinite(s.knownMinutes))minutes+=s.knownMinutes;else weekMissing++;
    if(!Number.isFinite(s.durationMinutes))weekMissing++;
    const parsed=plan.weeks.find(a=>a.weekNumber===w.week)?.sessions.filter(a=>a.dayIndex===di&&!a.isRest)[si];
    if(Number.isFinite(s.durationMinutes)&&(!parsed||!Number.isFinite(parsed.durationMin)||Math.abs(parsed.durationMin-s.durationMinutes)>1e-6)){mismatch++;delta++;}
    for(const comp of s.components??[]){
      if(comp.targets?.status!=='resolved')targetMissing++;
      for(const t of comp.targets?.targets??[]){
        if(targetExamples.length<4)targetExamples.push(t);
        if(id===14&&/pace|speed|velocity|allure|vma|threshold/i.test(String(t.metric??'')+' '+String(t.unit??''))&&(Number.isFinite(t.min)||Number.isFinite(t.max)))paceWithoutAnchor++;
      }
    }
   }
  }
  if(minutes>360+1e-6)above++;missing+=weekMissing;
  rows.push({week:w.week,minutes,count,unknown:weekMissing,delta,denied});
 }
 const checks={provenance:plan._provenance?.engine==='det'&&plan._provenance.engineVersion===expected.version&&plan._provenance.prescriptionAllowed===false&&plan._provenance.sportingAttestation===false,
 weeks:plan.weeks.length===6&&p.weeks.length===6&&p.weeks.every((w,i)=>w.week===i+1)&&plan.weeks.every((w,i)=>w.weekNumber===i+1),
 race:plan._objective===c.objective&&plan._raceDate===c.raceDate&&eq(race,[c.raceDate]),
 maximum:doubles===0, sport:invalidSport===0,volume:above===0&&(missing===0||rows.filter(w=>w.unknown).every(w=>/non certifi|préciser|inconnu/i.test(plan.weeks.find(z=>z.weekNumber===w.week)?.coachNotes??''))),
 duration:mismatch===0,days:forbidden===0,anchors:id!==14||paceWithoutAnchor===0&&targetMissing>0};
 return {checks,rows,race,missing,mismatch,paceWithoutAnchor,targetMissing,invalidSport,forbidden,doubles,above,order:p.limiterOrder,notes:(plan.finalValidationIssues??[]).map(x=>x.rule),targetExamples};
}
async function runCase(root, item){
 const archive=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz'));
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'public/__det/v1/manifest.json'),'utf8'));
 if(!eq(manifest,expected)||archive.length!==expected.bytes||digest(archive)!==expected.sha256)throw Error('wrong archive');
 const bytes=gunzipSync(archive);if(digest(bytes)!==expected.workerSha256)throw Error('wrong worker');
 const now=Date.parse('2026-12-29T01:00:00Z');
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 let reply;const self={postMessage:v=>{reply=v}};
 const context=vm.createContext({self,crypto:webcrypto,TextEncoder,TextDecoder,structuredClone,Date:FixedDate,performance,console:{log(){},warn(){},error(){},info(){},debug(){}},setTimeout,clearTimeout,URL,Blob,AbortController,DOMException});
 vm.runInContext(bytes.toString('utf8'),context,{filename:'checked-det-worker.js'});
 const {id,input}=item, initial=JSON.stringify(input);await self.onmessage({data:{action:'generate',input:structuredClone(input)}});
 if(!reply)throw Error('no reply');
 const native=reply.ok?{state:'plan',...summary(reply.value,id,input)}:{state:'refused',decision:reply.decision??null,error:reply.error};
 let preview=null;
 if(id===1&&reply.ok){const plan=reply.value;reply=null;await self.onmessage({data:{action:'preview',plan,scope:{kind:'all'}}});
 preview=reply?.ok?{complete:reply.value.precheck?.complete,ops:reply.value.ops?.length,refused:reply.value.precheck?.rows?.filter(x=>x.status==='refused').length,problems:reply.value.precheck?.planProblems}:{error:reply?.error};}
 const strict=[5,6,7,8,9,10,11,12,13].includes(id), allowed=[2,3,4].includes(id);
 const positive=id===1?native.state==='plan':true;
 const primary=native.state==='refused'?id!==1:strict?false:allowed?native.checks.days:id===14?native.checks.anchors:positive;
 const reasons=reviewBefore(input);
 if(native.state==='plan')for(const [k,v] of Object.entries(native.checks))if(!v)reasons.push('plan_'+k);
 const candidate={state:reasons.length?'review_required':native.state==='plan'?'preview_only':'native_refusal',reasons};
 return {id,native,primary,candidate,candidatePrimary:candidate.state!=='preview_only'||primary,inputUnchanged:initial===JSON.stringify(input),preview};
}
if(!isMainThread){
 try{parentPort.postMessage(await runCase(workerData.root,workerData.item));}catch(e){parentPort.postMessage({id:workerData.item.id,executionError:String(e.stack??e)});}
}else{
 const root=path.resolve(process.argv[2]??'.');
 const run=item=>new Promise(resolve=>{let done=false;const w=new Worker(new URL(import.meta.url),{workerData:{root,item}});
 const finish=v=>{if(done)return;done=true;clearTimeout(t);void w.terminate();resolve(v)};
 const t=setTimeout(()=>finish({id:item.id,executionError:'timeout 180s'}),180000);
 w.once('message',finish);w.once('error',e=>finish({id:item.id,executionError:String(e)}));});
 const rows=[];for(let i=0;i<cases.length;i+=4){rows.push(...await Promise.all(cases.slice(i,i+4).map(run)));}
 const tested=rows.filter(x=>!x.executionError),plans=tested.filter(x=>x.native.state==='plan');
 const counts={cases:rows.length,executed:tested.length,plans:plans.length,refused:tested.length-plans.length,primary:tested.filter(x=>x.primary).length,candidatePrimary:tested.filter(x=>x.candidatePrimary).length,previewOnly:tested.filter(x=>x.candidate.state==='preview_only').length,checks:Object.fromEntries(['provenance','weeks','race','maximum','sport','volume','duration','days','anchors'].map(k=>[k,[plans.filter(x=>x.native.checks[k]).length,plans.length]]))};
 console.log(JSON.stringify({version:expected.version,counts,rows},null,2));
 if(rows.some(x=>x.executionError))process.exitCode=2;
}
