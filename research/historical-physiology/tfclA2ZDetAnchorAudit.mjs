// R-A2Z-07: synthetic-only anchor and target execution of the actual checked-in DET worker.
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
const near=(a,b,tol=1e-9)=>Number.isFinite(a)&&Math.abs(a-b)<=tol;
const valid=t=>Number.isFinite(t.min)&&Number.isFinite(t.max)&&t.min>0&&t.max>=t.min;
function makeContext(root,expose=false){
 const archive=fs.readFileSync(path.join(root,'public/__det/v1/worker.js.gz'));
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'public/__det/v1/manifest.json'),'utf8'));
 if(!eq(manifest,expected)||archive.length!==expected.bytes||digest(archive)!==expected.sha256)throw Error('wrong archive');
 const bytes=gunzipSync(archive);if(digest(bytes)!==expected.workerSha256)throw Error('wrong worker');
 const now=Date.parse('2026-12-29T01:00:00Z');
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 let reply;const self={postMessage:v=>{reply=v}};
 const context=vm.createContext({self,crypto:webcrypto,TextEncoder,TextDecoder,structuredClone,Date:FixedDate,performance,console:new Proxy({}, {get:()=>()=>{}}),setTimeout,clearTimeout,URL,Blob,AbortController,DOMException});
 let code=bytes.toString('utf8');
 if(expose){if(!code.trimEnd().endsWith('})();'))throw Error('unexpected closure');code=code.trimEnd().slice(0,-5)+'globalThis.researchAudit={Rt,Km};})();';}
 vm.runInContext(code,context,{filename:'checked-det-worker.js'});
 return {context,send:async(data)=>{reply=null;await self.onmessage({data});if(!reply)throw Error('no reply');return reply}};
}
const cases=[{id:1,vma:17,pace:250},{id:2,vma:14,pace:250},{id:3,vma:null,pace:250},{id:4,vma:17,pace:300}];
function nodes(v,fn){if(!v||typeof v!=='object')return;fn(v);for(const x of Object.values(v))nodes(x,fn)}
function sec(v){if(typeof v!=='string')return NaN;const [m,s]=v.split(':').map(Number);return m*60+s;}
function rawSeconds(t){return t.unit==='/km'? [sec(t.value),sec(t.value_max??t.value)]:t.unit==='m/s'?[1000/(t.value_max??t.value),1000/t.value]:null;}
async function runCase(root,c){
 const {send}=makeContext(root);const input=base();input.athlete.vma=c.vma;input.athlete.paceThresholdSecPerKm=c.pace;if(c.vma===null)delete input.athlete.vma;
 const initial=JSON.stringify(input);const ans=await send({action:'generate',input:structuredClone(input)});
 const good=c.vma!==null&&c.vma/3.6>1.03*1000/c.pace;
 if(!ans.ok)return {id:c.id,state:'refused',error:ans.error,decision:ans.decision??null,primary:!good};
 const plan=ans.value,p=plan._detSourceProposal;const targets=[],missing=[];
 for(const w of p.weeks)for(const d of w.days)for(const s of d.sessions)for(const x of s.components??[]){
 targets.push(...(x.targets?.targets??[]));missing.push(...(x.targets?.missing??[]));}
 const vo=targets.filter(t=>t.domain==='vo2max'),other=targets.filter(t=>t.domain!=='vo2max');
 const voOk=vo.every(t=>t.metric==='m_per_sec'&&valid(t)&&near(t.min,+(1.03*1000/c.pace).toFixed(3))&&near(t.max,c.vma/3.6));
 const provenance=targets.every(t=>t.source==='athlete_reference_with_doctrine_model'&&t.confidence==='model');
 const otherOk=other.every(t=>t.metric==='sec_per_km'&&valid(t));
 const structured=[];for(const w of plan.weeks)for(const s of w.sessions)nodes(s.detStructuredWorkout?.nodes,x=>{if(x.domain==='vo2max'&&x.target)structured.push(x.target)});
 const pre=await send({action:'preview',plan,scope:{kind:'all'}});
 const converted=[];let preview=null;
 if(pre.ok){for(const op of pre.value.ops??[])nodes(op.source?.body??op.body,x=>{if(x.type==='raw'&&['/km','m/s'].includes(x.unit))converted.push(x)});
 const rangeMatches=good?converted.filter(t=>{const r=rawSeconds(t);return r&&near(r[0],1000/(c.vma/3.6),t.unit==='/km'?.5:1e-9)&&near(r[1],1000/(+(1.03*1000/c.pace).toFixed(3)),t.unit==='/km'?.5:1e-9)}).length:0;
 preview={complete:pre.value.precheck?.complete,ops:pre.value.ops?.length,refused:pre.value.precheck?.refused,problems:pre.value.precheck?.planProblems,rawPaceTargets:converted.length,vo2RangeMatches:rangeMatches,format:plan._nolioV2TargetFormat??null};}
 else preview={error:pre.error};
 const observedMissing=missing.includes('run_vvo2_speed_mps_validated_above_vo2_floor');
 const noUnsafePreview=good?preview.vo2RangeMatches===structured.length&&structured.length===vo.length:structured.length===0&&(!preview.complete||observedMissing);
 return {id:c.id,state:'plan',good,counts:{targets:targets.length,vo2:vo.length,other:other.length,missing:missing.length,structuredVo2:structured.length},vo2Example:vo[0]??null,missing:[...new Set(missing)],checks:{voOk,provenance,otherOk,noUnsafePreview},preview,primary:good?vo.length>0&&voOk&&provenance&&otherOk&&preview.complete===true&&noUnsafePreview:vo.length===0&&observedMissing&&provenance&&otherOk&&noUnsafePreview,inputUnchanged:initial===JSON.stringify(input)};
}
const desc=(sport,domain)=>({sport,prescription:{physiologicalIntent:{domainIds:[domain]},individualization:{}}});
const bike={bikeFtpWatts:250,bikePmaWatts:330,anchorReferenceKinds:{bikeFtpWatts:'field_measurement',bikePmaWatts:'field_measurement'}};
const run={runThresholdPaceSecPerKm:250,runVvo2SpeedMps:17/3.6,anchorReferenceKinds:{runThresholdPaceSecPerKm:'app_reference',runVvo2SpeedMps:'app_reference'}};
const swim={swimDomainPacesSecPer100m:{mlss:90}};
const direct=[
 ['bike_ok','bike','vo2max',bike,[262.5,330],'model'],['bike_missing','bike','vo2max',{...bike,bikePmaWatts:undefined},null],['bike_low','bike','vo2max',{...bike,bikePmaWatts:250},null],
 ['run_ref','run','vo2max',run,[4.12,17/3.6],'app'],['run_unknown','run','vo2max',{...run,anchorReferenceKinds:undefined},[4.12,17/3.6],'unknown'],
 ['swim_est','swim','mlss',{...swim,swimDomainPaceKinds:{mlss:'explicit_estimate'}},[90,90],'model'],['swim_field','swim','mlss',{...swim,swimDomainPaceKinds:{mlss:'field_measurement'}},[90,90],'measured'],['swim_unknown','swim','mlss',swim,[90,90],'unknown'],
 ['css_yes','swim','mlss',{cssSecPer100m:95,coachConfirmsCssAsMlssProxy:true},[95,95],'proxy'],['css_no','swim','mlss',{cssSecPer100m:95},null]];
const maps=[
 ['watts','watts',210,260,true,'bike',{type:'raw',value:210,value_max:260,unit:'W'}],
 ['speed','m_per_sec',4,5,true,'run',{type:'raw',value:'3:20',value_max:'4:10',unit:'/km'}],
 ['run_pace','sec_per_km',250,300,true,'run',{type:'raw',value:'4:10',value_max:'5:00',unit:'/km'}],
 ['swim_pace','sec_per_100m',90,100,true,'swim',{type:'raw',value:'1:30',value_max:'1:40',unit:'/100m'}],
 ['run_legacy','sec_per_km',250,300,false,'run',{type:'raw',value:1000/300,value_max:4,unit:'m/s'}],
 ['swim_legacy','sec_per_100m',90,100,false,'swim',{type:'raw',value:1,value_max:100/90,unit:'m/s'}],
 ['point','sec_per_100m',90,90,true,'swim',{type:'raw',value:'1:30',unit:'/100m'}],
 ['inverted','watts',260,210,true,'bike',null],['nonfinite','watts',Infinity,260,true,'bike',null],['zero_w','watts',0,260,true,'bike',null],['negative_w','watts',-10,260,true,'bike',null],['zero_speed','m_per_sec',0,5,false,'run',null],['negative_speed','m_per_sec',-1,5,false,'run',null],['zero_pace','sec_per_km',0,250,true,'run',null],['empty','watts',null,null,true,'bike',null]];
function directRun(root){
 const {context}=makeContext(root,true);const {Rt,Km}=context.researchAudit;
 const individual=direct.map(([id,sport,domain,input,range,source])=>{
 const native=Rt(desc(sport,domain),input),t=native.targets[0];const baseOk=range?native.status==='resolved'&&native.targets.length===1&&valid(t)&&near(t.min,range[0])&&near(t.max,range[1]):native.status==='unresolved'&&native.targets.length===0&&native.missing.length>0;
 const prov=!range||source==='app'?(!range||t?.source==='athlete_reference_with_doctrine_model'&&t?.confidence==='model'):source==='unknown'?t?.confidence!=='measured'&&!String(t?.source).includes('measurement'):t?.confidence===source;
 const needsProvenance=native.status==='resolved'&&(
  (sport==='run'&&['runThresholdPaceSecPerKm','runVvo2SpeedMps'].some(k=>!['field_measurement','app_reference','explicit_estimate'].includes(input.anchorReferenceKinds?.[k])))||
  (sport==='bike'&&['bikeFtpWatts','bikePmaWatts'].some(k=>!['field_measurement','app_reference','explicit_estimate'].includes(input.anchorReferenceKinds?.[k])))||
  (sport==='swim'&&Number.isFinite(input.swimDomainPacesSecPer100m?.[domain])&&!['field_measurement','explicit_estimate'].includes(input.swimDomainPaceKinds?.[domain])));
 const checked=needsProvenance?{status:'review_required',reason:'anchor_provenance_unknown'}:native;
 return {id,baseOk,provenance:prov,native:{status:native.status,missing:native.missing,targets:native.targets},pass:baseOk&&prov,precheck:checked.status,candidatePass:baseOk&&(source==='unknown'?checked.status==='review_required':prov&&checked.status===native.status)};
 });
 const mapping=maps.map(([id,metric,min,max,paceTargets,sport,oracle])=>{
 const t={metric,min,max},notes=[],native=Km(t,notes,{paceTargets,sport});
 const matches=(a,b)=>a&&typeof a==='object'&&Object.keys(b).length===Object.keys(a).length&&Object.entries(b).every(([k,v])=>typeof v==='number'?near(a[k],v):a[k]===v);
 const pass=oracle?matches(native,oracle):typeof native==='string';
 // Restrict only physical intensity anchors in this matrix (not generic RPE/open range).
 const candidate=!valid(t)?'physical_target_review_required':Km(t,[],{paceTargets,sport});
 const candidatePass=oracle?matches(candidate,oracle):typeof candidate==='string';
 return {id,native,oracle,pass,candidate,candidatePass};
 });
 return {individual,mapping};
}
if(!isMainThread){
 try{parentPort.postMessage(await runCase(workerData.root,workerData.item));}catch(e){parentPort.postMessage({id:workerData.item.id,executionError:String(e.message??e)});}
}else{
 const root=path.resolve(process.argv[2]??'.');
 const direct=directRun(root);
 const run=item=>new Promise(resolve=>{let done=false;const w=new Worker(new URL(import.meta.url),{workerData:{root,item}});const finish=v=>{if(done)return;done=true;clearTimeout(t);void w.terminate();resolve(v)};const t=setTimeout(()=>finish({id:item.id,executionError:'timeout 180s'}),180000);w.once('message',finish);w.once('error',e=>finish({id:item.id,executionError:String(e)}));});
 const rows=await Promise.all(cases.map(run));const counts={nativePlanCases:rows.filter(x=>x.state==='plan'||x.state==='refused').length,planPrimary:rows.filter(x=>x.primary).length,individualPass:direct.individual.filter(x=>x.pass).length,individualCases:direct.individual.length,individualCandidate:direct.individual.filter(x=>x.candidatePass).length,mappingPass:direct.mapping.filter(x=>x.pass).length,mappingCases:direct.mapping.length,mappingCandidate:direct.mapping.filter(x=>x.candidatePass).length};
 console.log(JSON.stringify({version:expected.version,counts,rows,...direct},null,2));if(rows.some(x=>x.executionError))process.exitCode=2;
}
