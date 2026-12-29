import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const manifest={
  "src/components/SnapshotEditor.tsx": "e15e6e85598cdd22ac1892103c22f4d898a333c9",
  "src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "src/lib/aiBrief/aiBrief.ts": "a44f9fc00819df368aad59a651d47c2daf033f95",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/reportKit/sportDiagramData.ts": "fe663da9e24af49d9a3b03a1e18a4dbe5a474ea0",
  "src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/pages/AiBriefPage.tsx": "1ddfe9ab9b2fde501817e535e102376015958784",
  "src/pages/CriticalMetricsPage.tsx": "d86a252b2fb95bde395aa53122bd6f29c0939fa0"
};
const root=resolve(process.argv[2]??'.'),src={};for(const [p,sha] of Object.entries(manifest)){const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[basename(p).replace(/\.tsx?$/,'')]=b.toString();}
const L=(n,a,b=a)=>src[n].split('\n').slice(a-1,b).join('\n');
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b)};
const today='2026-12-29',tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z15-'));
const write=(n,s)=>writeFileSync(join(tmp,n+'.mjs'),stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+basename(p).replace(/\.mjs$/,'')+'.mjs"'));
for(const n of ['nolioV2Records','criticalEfforts','criticalMetrics','referenceSnapshot','anchoredZoneGrid','thresholdOrigin','vo2maxCoherence','thresholdPaceLevels','maderMetabolicModel','runningEconomyModel','testMeasurementReview','fieldHold','daySnapshot','zoneGridConfig'])write(n,src[n]);
write('deriveTrainingZones',[L('deriveTrainingZones',152,156),L('deriveTrainingZones',165),L('deriveTrainingZones',175)].join('\n'));
write('effectiveRefs',src.effectiveRefs.split('import { supabase }')[0]);
const fixedGrid=replace(src.anchoredZoneGrid,'Number.isFinite(age) && age <= CRITICAL_POLICY.maxAgeDays','Number.isFinite(age) && age >= 0 && age <= CRITICAL_POLICY.maxAgeDays');write('candidateGrid',fixedGrid);
const map=src.SnapshotManager.match(/onSave=\{\(sport, value\) => setFormData\(prev => \{ let m = criticalEnvelope\(prev\.critical_metrics\);[^\n]*?return \{ \.\.\.prev, critical_metrics: Object\.keys\(m\)\.length \? JSON\.stringify\(m\) : "" \}; \}\)\}/);
assert.ok(map);const editBody=map[0].split('prev => { ')[1].split(' })}')[0]; // native callback body, not executed React
assert.match(src.SnapshotEditor,/ftp: numOrNull\(ftp\) != null \? Math.round\(numOrNull\(ftp\)!\) : null/);
assert.match(src.SnapshotEditor,/withThresholdOrigin\(withThresholdOrigin\(snapshot.field_sources, "ftp", ftpOrigin\), "pace_threshold_sec_per_km", paceOrigin\)/);
assert.match(src.CriticalMetricsPage,/await updateSnapshot\(snap.id, \{ critical_metrics: next as never \}\)/);
assert.match(src.AITrainingPlanPage,/buildPlanAthleteDataFromDiagnostic\(diagnostic\)/);
assert.match(src.AiBriefPage,/refs: getEffectiveRefs\(athlete, athleteSnapshots\)/);
assert.match(src.planConfigBuilder,/ftp: raw.ftp,/);
write('consumer',`import {criticalEnvelope,parseStoredCriticalMetrics,mergeRunningTest} from './criticalMetrics.mjs';
import {fieldHoldBounds} from './fieldHold.mjs';
import {readThresholdOrigin,isMeasuredOrigin,originDisplaySource,THRESHOLD_ORIGIN_OPTIONS,type ThresholdField} from './thresholdOrigin.mjs';
import {fieldTestDates} from './daySnapshot.mjs';
import {computeFtpKg} from './effectiveRefs.mjs';
import {ZONE_GRID_MODE} from './zoneGridConfig.mjs';
import {ANCHOR_SOURCE_LABELS} from './anchoredZoneGrid.mjs';
${L('aiBrief',249,257)}
${L('aiBrief',388,404)}
const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
const frDate=x=>x??null;
export function review(snap,sport,review){const metrics=parseStoredCriticalMetrics(snap.critical_metrics); ${L('CriticalMetricsPage',73,75)} return {...snap,critical_metrics:next};}
export function edit(prev,sport,value){${editBody}}
export function consumer(effectiveRefs,snapshot,tests,today){const athlete={id:'synthetic'},isRunningOnly=false,sportFocus='bike',refs=effectiveRefs,activeSnap=snapshot,athleteTests=tests;
const dashboard={${L('dashboardAnalysis',105).replace('new Date().toISOString().slice(0,10)','today')}${L('dashboardAnalysis',115)}${L('dashboardAnalysis',130)}};
const compass={${L('dashboardAnalysis',182)}${L('dashboardAnalysis',187)}};
const plan={${L('athleteDiagnosticInput',120).replace('new Date().toISOString().slice(0,10)','today')}${L('athleteDiagnosticInput',130)}${L('athleteDiagnosticInput',145)}};
${L('aiBrief',348,351)}
${L('aiBrief',354,358)}
const data={ftp:plan.ftp};const gridSnap=snapshot;
${L('AITrainingPlanPage',1237,1241)}
return {dashboard,compass,plan,brief:out[0],gridSnapshot:data.gridSnapshot};}
export function targets(consumer,gridFn,watts,today){
 const input={ftp:consumer.plan.ftp,snapshot:consumer.gridSnapshot};
 ${L('targetTable',109)}
 const vma=null,fcMax=null,bikeZonesW={},anchored={bike:false};
 if((input.gridMode??ZONE_GRID_MODE)==='anchored'){
 ${L('targetTable',211,212)}
 ${L('targetTable',213)}
 ${L('targetTable',214).replace('anchoredBikeGrid(snap, opts)','gridFn(snap, {...opts,today})')}
 ${L('targetTable',216).replace('bikeGridWatts(bikeGrid)','watts(bikeGrid)')}
 }
 ${L('targetTable',229)}
 return {ftp,bikeZonesW,anchored,sstW};
}
export function briefGrid(grid){return zoneTable(grid,'bike');}
`);
const modules=Object.assign({},...await Promise.all(['criticalMetrics','criticalEfforts','thresholdOrigin','anchoredZoneGrid','effectiveRefs','consumer','daySnapshot'].map(n=>import(pathToFileURL(join(tmp,n+'.mjs')).href))));
const cg=await import(pathToFileURL(join(tmp,'candidateGrid.mjs')).href);
const M=modules;const cp=(slope,date='2026-12-15',approved=true)=>{let efforts=[720,300,180].map(t=>({id:'s'+t,sport:'cycling',measurement:'power',durationSec:t,value:slope+18000/t,date,session:'synthetic',conditions:'home-trainer',source:'manual',confirmed:approved}));let fit=M.fitCriticalEfforts(efforts,'cycling',date);assert.equal(fit.status,approved?'eligible':'estimate');return M.toStoredCritical(fit,efforts,approved,date)};
const snapshot=(date='2026-12-15',power=241)=>({id:'s',athlete_id:'synthetic',date,source:'bike_track_day',weight_kg:70,ftp:power,field_sources:{ftp:{source:'cp_test'},tte_observed_min:{refW:power}},tte_observed_min:40,tte_mode:'OBSERVED',critical_metrics:{cycling:cp(250,date)}});
const independent=()=>({...snapshot('2026-12-15',250),critical_metrics:{},field_sources:{ftp:{source:'test_20min'},tte_observed_min:{refW:250}}});
const replaceCp=(s,m)=>({...s,...M.edit({critical_metrics:JSON.stringify(s.critical_metrics)},'cycling',m)});
const review=(s,verdict)=>M.review(s,'cycling',{verdict,text:'synthetic',date:today});
const held=ref=>[{athlete_id:'synthetic',type:'tfcl-continuous-hold-v1',sport:'bike',date:'2026-12-20',raw:{protocol:'tfcl-continuous-hold-v1',sport:'bike',day:'2026-12-20',referenceDate:'2026-12-15',reference:ref,intensity:ref,minutes:25,exhausted:false,conditions:'home-trainer',comparable:true}}];
const current=()=>snapshot();
function select(s,profile,candidate){
 const original=M.getEffectiveRefs({id:'synthetic',active_snapshot_id:'s',refs:profile},[s]);
 const active=M.criticalForSessions(M.parseStoredCriticalMetrics(s.critical_metrics),'cycling',today).value;
 const origin=M.readThresholdOrigin(s.field_sources,'ftp');
 const expected=active?Math.round(active.critical/M.THRESHOLD_TO_CRITICAL.bike):null;
 const date=M.testDateOf(s,'ftp');
 let issue=null;
 if(origin==='cp_test'){
   if(!active) issue='CP non admissible';
   else if(date!==active.latestEffortDate)issue='Date FTP/CP incompatible';
   else if(s.ftp!==expected) issue='FTP/CP incompatible';
 }
 let refs=original,view=s,holdIssue=null;
 if(candidate){
   if(issue){view={...s,ftp:null};refs={...original,ftp:null,sources:{...original.sources,ftp:'none'}};}
   const ref=s.field_sources?.tte_observed_min?.refW, now=refs.ftp;
   if(s.tte_observed_min!=null&&(!now||(Number.isFinite(ref)&&ref>0?Math.abs(ref-now)/now>0.05:origin==='cp_test'))){
     holdIssue='Tenue à documenter au repère retenu';view={...view,tte_observed_min:null};
   }
   refs={...refs,snapshotUsed:view};
 }
 return {refs,view,active,issue:candidate?issue:null,proposal:candidate&&issue?expected:null,holdIssue};
}
const close=(a,b)=>a===b||typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b));
const A=(s,ftp=241,cpSession=250,grid=cpSession??(ftp==null?null:ftp/.965),tte=ftp==null?null:40,more={})=>({s,ftp,cpSession,grid,tte,hold:ftp==null?null:25,profile:{},...more});
const B=(s,session=null,proposal=null,more={})=>A(s,null,session,null,null,{issue:true,proposal,...more});
const I=(s,session=null,grid=session??250/.965,tte=40,more={})=>A(s,250,session,grid,tte,more);
const tests=[
 ['recent',A(current())],['age42',A(snapshot('2026-11-17'))],['age43',B(snapshot('2026-11-16'))],['future',B(snapshot('2027-01-02'))],
 ['reject',B(review(current(),'reject'))],['reserve',A(review(current(),'reserve'))],
 ['replace285',B(replaceCp(current(),cp(285,'2026-12-28')),285,275)],['replaceEstimate',B(replaceCp(current(),cp(285,'2026-12-28',false)))],['delete',B(replaceCp(current(),null))],
 ['editFTP',B({...current(),ftp:275},250,241)],
 ['campaignDate',A({...current(),date:'2026-12-28',field_sources:{...current().field_sources,ftp:{source:'cp_test',testDate:'2026-12-15'}}})],
 ['sameCPNewDate',B(replaceCp(current(),cp(250,'2026-12-28')),250,241)],['rejectProfile',B(review(current(),'reject'),null,null,{profile:{ftp:260}})],
 ['independent',I(independent())],['independentReject',I(review(replaceCp(independent(),cp(250)),'reject'))],['independentFuture',I(replaceCp(independent(),cp(285,'2027-01-02')))],['independentConflict',I(replaceCp(independent(),cp(285,'2026-12-28')),285,285,40,{alert:true})],
 ['holdMismatch',A({...current(),field_sources:{...current().field_sources,tte_observed_min:{refW:210}}},241,250,250,null,{holdIssue:true})],
 ['holdUnknown',A({...current(),field_sources:{ftp:{source:'cp_test'}}},241,250,250,null,{holdIssue:true})],
 ['independentHoldMismatch',I({...independent(),field_sources:{...independent().field_sources,tte_observed_min:{refW:210}}},null,250/.965,null,{holdIssue:true})],
 ['ambiguousDate',B({...current(),date:'2026-12-28'},250,241)]
];
function run(candidate){
 const result={};
 for(const [name,e] of tests){
 const orig=JSON.stringify(e.s);const {refs,view,active,issue,proposal,holdIssue}=select(e.s,e.profile,candidate);
 const gridFn=(s,o)=>candidate&&issue?null:(candidate?cg:M).anchoredBikeGrid(s,o);
 const c=M.consumer(refs,view,held(e.s.field_sources.ftp.source==='test_20min'?250:241),today);const grid=gridFn(view,{today}),bt=M.briefGrid(grid);
 const target=M.targets(c,gridFn,M.bikeGridWatts,today);
 const obs={ftp:refs.ftp,source:refs.sources.ftp,compass:c.compass,diagnostic:c.dashboard.ftp,plan:c.plan.ftp,transport:c.gridSnapshot?.ftp,brief:c.brief.value,briefSource:c.brief.source,briefDetail:c.brief.detail,grid:grid?.critical??null,gridSource:grid?.source??null,briefGrid:bt?.title??null,briefMeasured:bt?.measured??false,alert:!!grid?.alerts?.some(x=>x.includes("s'écarte")),zoneCount:Object.keys(target.bikeZonesW).length,sst:target.sstW,cpSession:active?.critical??null,holdDash:c.dashboard.fieldHold?.low??null,holdPlan:c.plan.fieldHold?.low??null,tteDash:c.dashboard.tteObservedMin??null,ttePlan:c.plan.tteObservedMin??null,issue,proposal,holdIssue,rawUnchanged:orig===JSON.stringify(e.s)};
 const expectSource=e.grid==null?null:e.cpSession!==null?'critical_confirmed':'threshold_test';
 const sst=e.ftp==null?null:[Math.round(.88*e.ftp),Math.round(.94*e.ftp)];
 const checks={ftp:obs.ftp===e.ftp,provenance:obs.source===(e.ftp==null?'none':'snapshot'),compass:obs.compass.ftp===e.ftp&&obs.compass.ftpSource===(e.ftp==null?null:'observed'),diagnostic:obs.diagnostic===e.ftp,plan:obs.plan===e.ftp,transport:obs.transport===e.ftp,brief:obs.brief===(e.ftp==null?null:e.ftp+' W')&&obs.briefSource===(e.ftp==null?'missing':'tfcl'),grid:close(obs.grid,e.grid)&&obs.gridSource===expectSource,briefGrid:obs.briefGrid===(e.grid==null?null:'Vélo — seuil critique '+Math.round(e.grid)+' W')&&obs.briefMeasured===(e.grid!=null),watts:e.grid==null?obs.zoneCount===0:obs.zoneCount>0,sst:JSON.stringify(obs.sst)===JSON.stringify(sst),cpSession:close(obs.cpSession,e.cpSession),holdDash:obs.holdDash===e.hold,holdPlan:obs.holdPlan===e.hold,tteDash:obs.tteDash===e.tte,ttePlan:obs.ttePlan===e.tte,alert:!e.alert||obs.alert,unchanged:obs.rawUnchanged};
 const reviewChecks={issue:Boolean(issue)===Boolean(e.issue),proposal:(proposal??null)===(e.proposal??null),holdIssue:!e.holdIssue||Boolean(holdIssue)};
 result[name]={obs,checks,...(candidate?{reviewChecks}:{})};
 }return result;
}
try{console.log(JSON.stringify({native:run(false),candidate:run(true)},null,2));}finally{rmSync(tmp,{recursive:true,force:true});}
