/** R-A2Z-04: isolated native recovery consumer audit, Node 24, no network/DB. */
const manifest={
  "src/engines/plan/wbalPostProcessor.ts": "27c64d99c921bfaf82be6bf2f5f57a23580cb800",
  "src/lib/aiPlanWorkoutEnricher.ts": "a5c5ac2122f06f65a36c69c9f365f0d2a2ec4322",
  "src/lib/v2/criticalPowerModel.ts": "51338634dbb8e51b7d2510111f6c8c72ea94e77d",
  "src/types/workoutLibrary.ts": "6436817b2221eeef293df0908eb1ee4a9b00efda",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/lib/aiPlanParser.ts": "2814a21e4c7671929be1f580f80cf85e8317eff8",
  "src/lib/wbalLibraryRecalc.ts": "c799a323d79468f29c1329ff98781f510386484c",
  "src/lib/tlimVolumeCalibration.ts": "e5d0ec74ff0b6d35bdcc5194c46a1174235b4d01",
  "integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "src/hooks/usePlanAdaptation.ts": "c2b9308bc634ca95480a278f0bd8cac3d6748e03",
  "src/engines/plan/computePlan.ts": "b71b33f96b4c6d99ed092b0bdf9b0ca3ad291473"
};

import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]??'.'),src={};
for(const [p,sha] of Object.entries(manifest)){
 const b=readFileSync(resolve(root,p));
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[p]=b.toString('utf8');
}
const paths={cp:'src/lib/v2/criticalPowerModel.ts',post:'src/engines/plan/wbalPostProcessor.ts',lib:'src/lib/wbalLibraryRecalc.ts',fiche:'src/lib/aiPlanWorkoutEnricher.ts',tlim:'src/lib/tlimVolumeCalibration.ts'};
const L=(p,a,b=a)=>src[p].split('\n').slice(a-1,b).join('\n');
function replace(s,old,next){assert.equal(s.split(old).length,2,'non-unique adaptation: '+old);return s.replace(old,next);}
const temp=mkdtempSync(join(tmpdir(),'tfcl-a2z-wbal-'));
function write(dir,name,ts){
 const js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,path)=>{
  const map={'@/lib/v2/criticalPowerModel':'cp','@/lib/wbalLibraryRecalc':'lib','@/lib/tlimVolumeCalibration':'tlim'};
  if(map[path])return 'from "./'+map[path]+'.mjs"';assert.match(path,/^\.\/\w+\.mjs$/,'unexpected import '+path);return match;});
 writeFileSync(join(dir,name+'.mjs'),js);
}
// Candidate gate only for the deliberately frozen one-block review scope.
// A denial preserves the existing rest, not an endorsement of the dose.
const gating = [
 'import {analyzeCriticalPower,effectiveWprime,prescribeIntervalRecovery} from "./cp.mjs";',
 'export function review(a,b){',
 'const r=analyzeCriticalPower({pmax_5s:a.pmax5s,p30s_w:a.p30s,p60s_w:a.p60s,map5min_w:a.map5min,ftp:a.ftp,weight_kg:a.weightKg});',
 'if(!r)return {allow:false};',
 'if(![r.cp,r.effectiveCP,r.wprime,r.wprimeKJ,r.r2].every(Number.isFinite)||r.cpBounded||r.dataQuality!=="good"||effectiveWprime(r.wprime)!==r.wprime)return {allow:false,reason:"qualité CP/W prime à vérifier"};',
 'if(b.intensityRef==="FTP"&&!(Number.isFinite(a.ftp)&&a.ftp>0))return {allow:false,reason:"FTP absente ou invalide"};',
 'const p=Math.round((b.intensityRef==="FTP"?a.ftp:r.effectiveCP)*b.intensity/100);',
 'if(p<=r.effectiveCP)return {allow:false};',
 'const rx=prescribeIntervalRecovery(r.effectiveCP,r.wprime,p,b.durationSec,0);',
 'if(!Number.isFinite(rx.optimalRecoverySec)||rx.optimalRecoverySec<=0||rx.maxReps<b.reps||!Number.isFinite(rx.maxReps)||(p-r.effectiveCP)*b.durationSec>=r.wprime)return {allow:false,reason:"dose incompatible avec simulation"};',
 'return {allow:true};}'
].join('\n');
const candidatePost=[
 'import * as native from "./post.mjs";import {review} from "./gate.mjs";',
 'export const detectInterval=native.detectInterval;',
 'export function applyWbalRecoveryRecalc(plan,athlete){',
 'const sessions=plan.weeks.flatMap(w=>w.sessions);assertScope(sessions.length===1);const s=sessions[0];',
 'const no={scanned:0,rewritten:0,skipped:0,blocksDetected:0,blocksRewritten:0,blocksSkipped:0};',
 'if(s.isRest||!native.isCyclingSession(s)||s.details.includes("W\'bal revue")||s.details.includes("W\'bal recalc"))return no;',
 'const blocks=native.detectAllIntervals(s.details);assertScope(blocks.length<=1);const b=blocks[0];if(!b)return no;',
 'const g=review(athlete,{reps:b.reps,durationSec:b.durationSec,intensity:b.pctIntensity,intensityRef:b.intensityRef});',
 'if(!g.allow){if(g.reason)s.details+=" *[W\'bal revue : repos initial non validé, "+g.reason+"]*";return no;}',
 'return native.applyWbalRecoveryRecalc(plan,athlete);}',
 'function assertScope(ok){if(!ok)throw new Error("isolat mono-bloc uniquement");}'
].join('\n');
const candidateLib=[
 'import * as native from "./lib.mjs";import {review} from "./gate.mjs";',
 'export function recalcWorkoutRest(w,a){',
 'if(!w.wbalProfile||w.wbalProfile.autoRecalcRest===false)return native.recalcWorkoutRest(w,a);',
 'if(w.wbalProfile.blocks.length!==1)throw new Error("isolat mono-bloc uniquement");',
 'const bike=["bike","cyclisme"];const g=bike.includes(w.sport)&&bike.includes(w.wbalProfile.sport)?review(a,w.wbalProfile.blocks[0]):{allow:false};',
 'if(g.allow)return native.recalcWorkoutRest(w,a);',
 'const r=native.recalcWorkoutRest({...w,wbalProfile:{...w.wbalProfile,autoRecalcRest:false}},a);return {...r,workout:w,dataQualityWarning:g.reason?"W\'bal revue : repos initial non validé, "+g.reason:undefined};}'
].join('\n');
async function produce(candidate){
 const dir=join(temp,candidate?'candidate':'native');mkdirSync(dir);
 write(dir,'cp',src[paths.cp]);write(dir,'tlim',src[paths.tlim]);write(dir,'lib',src[paths.lib]);
 let post=src[paths.post],fiche='import { recalcWorkoutRest } from "./lib.mjs";\nimport {calibrateBillat3030RangeFromTlim,formatBillat3030RangeSummary} from "./tlim.mjs";\n'+L(paths.fiche,123,184);
 if(candidate){
  post=replace(post,L(paths.post,131,142),'function formatRestSec(sec:number):string {return sec%60===0?String(sec/60)+"min":String(sec)+"s";}');
  fiche=replace(fiche,'from "./lib.mjs"','from "./candidateLib.mjs"');
  fiche=replace(fiche,L(paths.fiche,146,148),'          b.recalcRestSec % 60 === 0 ? String(b.recalcRestSec/60)+"min" : String(b.recalcRestSec)+"s";');
  fiche=replace(fiche,'      .join(" → ");','      .join(" → ");\n    if(recalced.dataQualityWarning)wbalSummary+=" — "+recalced.dataQualityWarning;');
  write(dir,'gate',gating);write(dir,'candidatePost',candidatePost);write(dir,'candidateLib',candidateLib);
 }
 write(dir,'post',post);write(dir,'fiche',fiche);
 return Promise.all(['cp',candidate?'candidatePost':'post',candidate?'candidateLib':'lib','fiche'].map(name=>import(pathToFileURL(join(dir,name+'.mjs')).href)));
}
const block=(reps,durationSec,intensity,defaultRestSec,intensityRef='FTP')=>({reps,durationSec,intensity,defaultRestSec,intensityRef,recoveryStrategy:'passive'});
const b1=block(4,60,120,120),b6=block(4,60,130,120);
const scenarios=[
 {b:b1},{b:block(4,30,130,60)},{b:block(4,180,115,180)},
 {b:block(3,240,160,180)},{b:block(12,180,130,180)},
 {b:b6,ftp:225},{b:b6,ftp:280},{b:b6,wp:4000},{b:b6,wp:9000},{b:b6,wp:40000},
 {b:b6,ftp:null},{b:block(4,60,115,120,'CP'),ftp:null},
 {b:b1,change:{p30s:null,p60s:null}},{b:b1,change:{p30s:Infinity}},
 {b:block(4,60,90,120)},{b:b1,sport:'run'},{b:block(2,180,130,180)},{b:b1,change:{p30s:null}}
];
function make(s){
 const w=s.wp??20000,ftp=s.ftp===undefined?240:s.ftp,sport=s.sport??'bike';
 const athlete={pmax5s:1000,p30s:250+w/30,p60s:250+w/60,map5min:250+w/300,ftp,weightKg:75,...s.change},b=s.b;
 const detail=b.reps+'×'+b.durationSec+'s @ '+b.intensity+'%'+b.intensityRef+', R='+b.defaultRestSec+'s';
 const session={weekNumber:1,weekTheme:'test',phase:'base',dayName:'Lundi',dayIndex:0,sport,title:'Synthèse test',details:detail,isRest:false,durationMin:60};
 const plan={weeks:[{weekNumber:1,sessions:[session]}]};
 const workout={id:'SYNTHETIC_AUDIT',cat:'A',sport,objectif:'synthetic',necessite:'test',when:'test',avoid:'test',metricKey:'power',sportKey:sport,variants:{},structure:[],durationMin:[60,60],wbalProfile:{sport,blocks:[b]}};
 return {athlete,plan,workout,session,detail};
}
function oracle(cp,s,ath){
 const b=s.b,fit=cp.analyzeCriticalPower({pmax_5s:ath.pmax5s,p30s_w:ath.p30s,p60s_w:ath.p60s,map5min_w:ath.map5min,ftp:ath.ftp,weight_kg:ath.weightKg});
 const base={fit:fit&&{cp:fit.cp,effectiveCP:fit.effectiveCP,wprime:fit.wprime,r2:fit.r2,quality:fit.dataQuality,bounded:fit.cpBounded},allow:false,review:false,rest:b.defaultRestSec,why:'',rx:null};
 if(fit){
  const power=Math.round((b.intensityRef==='FTP'?(ath.ftp??fit.effectiveCP):fit.effectiveCP)*b.intensity/100),w=cp.effectiveWprime(fit.wprime);
  if(Number.isFinite(power)&&Number.isFinite(w)&&Number.isFinite(fit.effectiveCP)&&power>fit.effectiveCP){
   const rx=cp.prescribeIntervalRecovery(fit.effectiveCP,w,power,b.durationSec,0);
   base.rx={power,cost:(power-fit.effectiveCP)*b.durationSec,wprime:w,optimal:rx.optimalRecoverySec,maxReps:rx.maxReps};
  }
 }
 const deny=(why,review=false)=>({...base,why,review});
 if(s.sport==='run')return deny('sport');
 if(!fit)return deny('absent');
 if(![fit.cp,fit.effectiveCP,fit.wprime,fit.wprimeKJ,fit.r2].every(Number.isFinite))return deny('non_fini',true);
 if(fit.cpBounded||fit.dataQuality!=='good'||fit.wprime!==cp.effectiveWprime(fit.wprime))return deny('qualite',true);
 if(b.intensityRef==='FTP'&&!(Number.isFinite(ath.ftp)&&ath.ftp>0))return deny('ancre',true);
 if(!base.rx)return deny('sub_CP');
 if(!Number.isFinite(base.rx.optimal)||base.rx.optimal<=0||!Number.isFinite(base.rx.maxReps)||base.rx.cost>=base.rx.wprime||base.rx.maxReps<b.reps)return deny('dose',true);
 return {...base,allow:true,rest:base.rx.optimal,why:'admissible_logiciel'};
}
function fmtSeconds(text){const m=/récup (\d+)(min|s)\b/.exec(text??'');return m?Number(m[1])*(m[2]==='min'?60:1):null;}
function summarize(rows){
 const bySurface={IA:{total:0,checks:[0,0,0,0],recalcs:0,refusedRecalcs:0,doseContradictions:0,shortened:0},bibliotheque:{total:0,checks:[0,0,0,0],recalcs:0,refusedRecalcs:0,doseContradictions:0,shortened:0}};
 for(const row of rows)for(const [name,v] of Object.entries(row.surfaces)){
  const o=bySurface[name];v.checks.forEach((value,i)=>{o.checks[i]+=Number(value);o.total+=Number(value);});
  o.recalcs+=Number(v.mutation);o.refusedRecalcs+=Number(v.mutation&&!row.expected.allow);
  o.doseContradictions+=Number(v.mutation&&row.expected.rx!==null&&row.expected.rx.maxReps<row.reps);
  o.shortened+=Number(v.mutation&&v.restTyped<row.initialRest);
 }
 return {bySurface,total:Object.values(bySurface).reduce((a,b)=>a+b.total,0),denominator:144};
}
try{
 const variants={native:await produce(false),candidate:await produce(true)},res={native:[],candidate:[]};
 for(let n=0;n<scenarios.length;n++){
  const s=scenarios[n],b=s.b,expected=oracle(variants.native[0],s,make(s).athlete);
  for(const [kind,[cp,post,lib,fiche]] of Object.entries(variants)){
   const {athlete,plan,workout,session}=make(s);
   const stats=post.applyWbalRecoveryRecalc(plan,athlete),details=session.details,after=post.detectInterval(details),again=post.applyWbalRecoveryRecalc(plan,athlete);
   const actual=stats.rewritten>0,rest=after?.originalRestSec??null;
   const dose=!!after&&after.reps===b.reps&&after.durationSec===b.durationSec&&after.pctIntensity===b.intensity&&after.intensityRef===b.intensityRef;
   const checkReview=(mutation,msg)=>!expected.review||(!mutation&&/revue|vérifier/i.test(msg)&&!/perso W'bal|W'bal recalc:/.test(msg));
   const row={case:n+1,reps:b.reps,initialRest:b.defaultRestSec,expected,surfaces:{
    IA:{mutation:actual,restTyped:rest,stats,details,checks:[actual===expected.allow,rest===expected.rest,checkReview(actual,details),dose&&session.details===details&&again.rewritten===0]}
   }};
   const frozen=JSON.stringify(workout),r=lib.recalcWorkoutRest(workout,athlete),out=fiche.toFiche(workout,athlete),x=r.blocks[0],summary=out.wbalSummary;
   row.surfaces.bibliotheque={mutation:x.wasRecalculated,restTyped:x.recalcRestSec,restShown:fmtSeconds(summary),maxReps:x.maxReps,warning:r.dataQualityWarning,summary,
    checks:[x.wasRecalculated===expected.allow,x.recalcRestSec===expected.rest&&fmtSeconds(summary)===expected.rest,checkReview(x.wasRecalculated,summary??''),x.reps===b.reps&&x.durationSec===b.durationSec&&x.intensity===b.intensity&&x.intensityRef===b.intensityRef&&frozen===JSON.stringify(workout)]};
   res[kind].push(row);
  }
 }
 const summary=Object.fromEntries(Object.entries(res).map(([k,v])=>[k,summarize(v)]));
 console.log(JSON.stringify({version:'R-A2Z-04',summary,cases:res},(_k,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v,2));
 if(summary.candidate.total!==144)process.exitCode=1;
}finally{rmSync(temp,{recursive:true,force:true});}
