import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';
const manifest={
  "src/lib/aiBrief/aiBrief.ts": "a44f9fc00819df368aad59a651d47c2daf033f95",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "src/pages/BikeTrackDayPage.tsx": "eb5d27eca5f63f07fe510a326a4fd9a23dd269cc"
};
const root=resolve(process.argv[2]??'.'), src={};
for(const [p,sha] of Object.entries(manifest)){
 const b=readFileSync(resolve(root,p)); assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p); src[basename(p).replace(/\.tsx?$/,'')]=b.toString();
}
const L=(n,a,b=a)=>src[n].split('\n').slice(a-1,b).join('\n');
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b)};
const today='2026-12-29', tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z14-'));
const fp=c=>JSON.stringify([c.p12min,c.map5min,c.cp3min,c.testDate,c.setup]);
async function variant(candidate){
 const dir=join(tmp,candidate?'candidate':'native');mkdirSync(dir);
 const write=(n,s)=>writeFileSync(join(dir,n+'.mjs'),stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+basename(p).replace(/\.mjs$/,'')+'.mjs"'));
 for(const n of ['nolioV2Records','criticalEfforts','criticalMetrics','referenceSnapshot','anchoredZoneGrid','thresholdOrigin','vo2maxCoherence','thresholdPaceLevels','maderMetabolicModel','runningEconomyModel','testMeasurementReview','fieldHold'])write(n,src[n]);
 write('deriveTrainingZones',[L('deriveTrainingZones',152,156),L('deriveTrainingZones',165),L('deriveTrainingZones',175)].join('\n'));
 write('effectiveRefs',src.effectiveRefs.split('import { supabase }')[0]);
 let day=replace(src.daySnapshot,"mergeRunningTest(base.critical_metrics, incoming, new Date().toISOString().slice(0, 10))","mergeRunningTest(base.critical_metrics, incoming, '2026-12-29')");
 if(candidate){
 day=replace(day,'import { criticalEnvelope,','import { criticalForSessions, criticalEnvelope,');
 day=replace(day,'  if (Object.keys(critical).length) payload.critical_metrics = critical;',`  const oldCycling=parseStoredCriticalMetrics(base.critical_metrics).cycling;
  const incomingCycling=parseStoredCriticalMetrics(selected).cycling;
  if(incomingCycling && oldCycling && criticalForSessions({cycling:oldCycling},'cycling','2026-12-29').value &&
     !criticalForSessions({cycling:incomingCycling},'cycling','2026-12-29').value){
      critical.cycling=oldCycling;critical.cyclingCandidate=incomingCycling;
  } else if(incomingCycling)delete critical.cyclingCandidate;
  if (Object.keys(critical).length) payload.critical_metrics = critical;`);
 }
 write('daySnapshot',day);
 const cpcode=L('BikeTrackDayPage',217,235);
 let calc=cpcode;
 if(candidate){
 calc=replace(calc,'fitCriticalEfforts(cpEfforts, "cycling", testDate)','fitCriticalEfforts(cpEfforts, "cycling", today)');
 calc=replace(calc,'const ftpCp = cp > 0 ?', 'const ftpCp = cpFit && criticalForSessions({cycling:toStoredCritical(cpFit,cpEfforts,cpConfirmed,today)}, "cycling", today).value ?');
 }
 let payload=L('BikeTrackDayPage',294,296);
 if(candidate) payload=replace(replace(payload,'calc.ftpOrigin','calc.ftp ? calc.ftpOrigin : null'),'cpConfirmed, testDate','cpConfirmed, today');
 const num=L('BikeTrackDayPage',43,46);
 write('bike',`import {fitCriticalEfforts,type CriticalEffort} from "./criticalEfforts.mjs";
 import {toStoredCritical,criticalForSessions} from "./criticalMetrics.mjs";
 import {withThresholdOrigin,type ThresholdOrigin} from "./thresholdOrigin.mjs";
 import {THRESHOLD_TO_CRITICAL} from "./anchoredZoneGrid.mjs";
 ${num}
 export function day(c,today){let {p12min,map5min,cp3min,p20min,rampeLast,testDate,setup,cpConfirmed,approvalKey}=c;
 ${candidate?'cpConfirmed=cpConfirmed && approvalKey===JSON.stringify([p12min,map5min,cp3min,testDate,setup]);':''}
 ${calc}
 const calc={ftp,ftpOrigin,cpFit,cpEfforts,cp};
 return {athlete_id:"synthetic",date:testDate,source:"bike_track_day",map5min_w:map||null,${payload}};}
 `);
 // Exact field excerpts, not entire UI or generation.
 write('consumer',`import {readThresholdOrigin,isMeasuredOrigin,THRESHOLD_ORIGIN_OPTIONS,type ThresholdField} from "./thresholdOrigin.mjs";
 import {fieldTestDates} from "./daySnapshot.mjs";
 ${L('aiBrief',249,257)}
 const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
 const frDate=x=>x??null;
 export function consume(refs,snapshot){const activeSnap=snapshot;
 ${L('aiBrief',348,351)}
 ${L('aiBrief',354,358)}
 return {dashboard:{${L('dashboardAnalysis',115)}${L('dashboardAnalysis',130)}},plan:{${L('athleteDiagnosticInput',130)}${L('athleteDiagnosticInput',145)}},brief:out[0]};}
 `);
 return Object.assign({},...await Promise.all(['bike','daySnapshot','criticalMetrics','thresholdOrigin','anchoredZoneGrid','effectiveRefs','consumer'].map(n=>import(pathToFileURL(join(dir,n+'.mjs')).href))));
}
const c0={p12min:'275',map5min:'310',cp3min:'350',p20min:'',rampeLast:'',testDate:today,setup:'ht',cpConfirmed:true};
const make=(o={})=>({...c0,approvalKey:fp(c0),...o});
const close=(a,b)=>a===b||typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b));
function inspect(m,s,e){
 const refs=m.getEffectiveRefs({id:'synthetic',active_snapshot_id:s.id,refs:{}},[s]);
 const p=m.consume(refs,s),g=m.anchoredBikeGrid(s,{today}), stored=m.parseStoredCriticalMetrics(s.critical_metrics),session=m.criticalForSessions(stored,'cycling',today).value;
 const obs={ftp:refs.ftp,origin:m.readThresholdOrigin(s.field_sources,'ftp'),measured:m.isMeasuredOrigin(m.readThresholdOrigin(s.field_sources,'ftp')),grid:g?.critical??null,gridSource:g?.source??null,gridMeasured:g?.measured??false,cp:stored.cycling?.critical??null,status:stored.cycling?.status??null,session:session?.critical??null,brief:p.brief.value,briefDetail:p.brief.detail,briefSource:p.brief.source,dash:p.dashboard.ftp,plan:p.plan.ftp,tte:s.tte_observed_min??null,archived:!!s.field_sources?.tte_observed_min_record,candidate:s.critical_metrics?.cyclingCandidate?.critical??null};
 const checks={ftp:obs.ftp===e.ftp,origin:obs.origin===e.origin,dashboard:obs.dash===e.ftp,plan:obs.plan===e.ftp,brief:obs.brief===(e.ftp===null?null:e.ftp+' W'),briefCaution:e.ftp===null?obs.briefSource==='missing':(e.origin==='entered'?obs.briefDetail?.includes('à confirmer'):!obs.briefDetail?.includes('à confirmer')),grid:close(obs.grid,e.grid),gridSource:obs.gridSource===e.gridSource,gridMeasured:obs.gridMeasured===['critical_confirmed','threshold_test'].includes(e.gridSource),status:obs.status===e.status,session:close(obs.session,e.session),candidate:close(obs.candidate,e.candidate??null),tte:obs.tte===(e.tte??null),archived:obs.archived===(e.archived??false)};
 return {obs,checks};
}
function expected(ftp,origin,status=null,session=null,extra={}){
 return {ftp,origin,status,session,grid:session??(ftp===null?null:ftp*(1/.965)),gridSource:session?'critical_confirmed':ftp===null?null:origin==='entered'?'threshold_estimate':'threshold_test',...extra};
}
function run(m){
 const out={};
 const yes=expected(241,'cp_test','confirmed',250), no=expected(null,null,'estimate'), twenty=expected(266,'test_20min','estimate');
 const cases=[
 ['approved',make(),yes],['unapproved',make({cpConfirmed:false}),no],['two',make({map5min:''}),no],['review',make({map5min:'330'}),no],
 ['unapproved20',make({cpConfirmed:false,p20min:'280'}),twenty],['one20',make({map5min:'',cp3min:'',p20min:'280'}),expected(266,'test_20min')],
 ['approved20',make({p20min:'280'}),yes],['future',make({testDate:'2027-01-02',approvalKey:fp({...c0,testDate:'2027-01-02'})}),no],
 ['stale',make({testDate:'2026-11-14',approvalKey:fp({...c0,testDate:'2026-11-14'})}),no],
 ['ramp',make({p12min:'',map5min:'',cp3min:'',rampeLast:'320'}),expected(240,'entered')],
 ['edited_powers',make({p12min:'300',map5min:'335',cp3min:'375'}),no],['edited_date',make({testDate:'2026-12-28'}),no],['edited_setup',make({setup:'route'}),no]];
 for(const [name,c,e] of cases)out[name]=inspect(m,{id:'s',...m.day(c,today)},e);
 for(const [name,independent,approved] of [['keep_cp',false,false],['replace_cp',false,true],['keep_independent',true,false]]){
 const old={...c0,testDate:'2026-12-15'},previous=m.day({...old,approvalKey:fp(old)},today);
 let b={id:'s',...previous,tte_observed_min:40,field_sources:{...previous.field_sources,tte_observed_min:{refW:independent?250:241}}};
 if(independent)b={...b,ftp:250,critical_metrics:{},field_sources:{...b.field_sources,ftp:{source:'test_20min'}}};
 const n={...c0,p12min:'310',map5min:'345',cp3min:'385',cpConfirmed:approved};
 const incoming=m.day({...n,approvalKey:fp(n)},today);
 const e=approved?expected(275,'cp_test','confirmed',285,{archived:true}):independent?expected(250,'test_20min','estimate',null,{tte:40}):expected(241,'cp_test','confirmed',250,{tte:40,candidate:285});
 for(const mode of ['new','complete']){
 const s=mode==='new'?{id:'s',...m.completeDaySnapshot(incoming,b).payload}:{...b,...m.completeInPlace(incoming,b)};
 out[name+'_'+mode]=inspect(m,s,e);
 }
 }
 return out;
}
try{
 for(const method of ['setP12min','setMap5min','setCp3min','setTestDate','setSetup']) assert.match(src.BikeTrackDayPage,new RegExp('onChange=\\{\\(e\\) => '+method+'\\(e.target.value'));
 assert.equal((src.BikeTrackDayPage.match(/setCpConfirmed\(/g)||[]).length,1);
 const result={native:run(await variant(false)),candidate:run(await variant(true))};
 console.log(JSON.stringify(result,null,2));
}finally{rmSync(tmp,{recursive:true,force:true})}
