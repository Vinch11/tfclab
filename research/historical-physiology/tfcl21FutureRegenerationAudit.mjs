/** R29 — synthetic product audit; no model, database, runtime UI, delivery. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
 'src/pages/AITrainingPlanPage.tsx':'c00bc5da6d99aaec2aa47bccf885a36d739e3290',
 'src/hooks/useAITrainingPlan.ts':'c00f2cddbc6185f5844c9f31d57f0488aba107ce',
 'src/components/AIPlanViewer.tsx':'4de46e2be4ae7ef1b0d67edc5d9189c665fbf050',
 'src/lib/aiPlanParser.ts':'2814a21e4c7671929be1f580f80cf85e8317eff8',
 'src/lib/plan/restoreStructuredPlan.ts':'b026335acb418a986871e0d8760c2b1af579e8d1',
 'src/engines/plan/planWindowRegen.ts':'8b795caee76302f1a04766aa10c9fe94b5dd4401'
};
const root=path.resolve(process.argv[2]??'.'), src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=n=>src[Object.keys(src).find(p=>path.basename(p).replace(/\.tsx?$/,'')===n)];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z29-'));
function between(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
function write(n,ts){fs.writeFileSync(path.join(tmp,n+'.mjs'),stripTypeScriptTypes(ts,{mode:'transform'}));}
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
try{
  const page=S('AITrainingPlanPage'),hook=S('useAITrainingPlan'),view=S('AIPlanViewer');
  assert.match(page,/onRegenerateFutureWeeks=\{handleRegenerateFutureWeeks\}/);
  assert.match(view,/onClick=\{\(\) => onRegenerateFutureWeeks\(\)\}/);
  assert.match(view,/run: \(extra\) => onRegenerateFutureWeeks\(extra \|\| undefined\)/);
  assert.match(hook,/const \[response, setResponse\] = useState\(""\)/);
  assert.match(page,/setPlanOverride\(restoredPlan\)/);
  write('parser',S('aiPlanParser')+'\nexport {parseWeekHeader};');
  write('restore',S('restoreStructuredPlan'));
  write('merge',S('planWindowRegen').slice(S('planWindowRegen').indexOf('export function mergeWindowIntoPlan(')));
  const suffix=between(page,'      const rawFuture = parseAIPlan(fullText);','    } catch (err: any) {');
  const selector=between(page,'    if (planOverride && !isLoading) return planOverride;','    try {\n      const rawPlan = parseAIPlan(response);');
  write('native',`import {parseAIPlan,sanitizeTrailFromTriathlonPlan} from './parser.mjs';
  export function handler({fullText,pastWeeks,response,futureStartWeek,totalWeeks,currentWeekNumber,objective,setResponse,toast}) {
  ${suffix}
  }
  export function selected({planOverride,jsonParsedPlan,response,objective,isLoading=false,sportObjectiveIssues=[],postProcessKeyRef={current:null}}) {
  ${selector}
  // exact native parse/sanitize boundary; React postprocessing deliberately not executed.
  const rawPlan=parseAIPlan(response);
  const {plan}=sanitizeTrailFromTriathlonPlan(rawPlan,objective);
  return plan.weeks.length ? plan:null;
  }`);
  const {parseAIPlan,parseWeekHeader,sanitizeTrailFromTriathlonPlan}=await get('parser');
  const {restoreStructuredPlan}=await get('restore'),{mergeWindowIntoPlan}=await get('merge'),{handler,selected}=await get('native');
  const md=(weeks,count,prefix)=> '# Plan TFCL — Audit CAP\n'+weeks.map(w=>'\n### Semaine '+w+' — '+prefix+' '+w+'\n| Jour | Sport | Séance | Détails |\n| --- | --- | --- | --- |\n'+['Lundi','Mercredi','Samedi'].slice(0,count).map((d,i)=>'| '+d+' | CAP | '+prefix+'-S'+w+'-'+(i+1)+' | 30 min Z2 |').join('\n')).join('\n');
  const original=md([1,2,3,4,5,6],3,'OLD'), objective='10k', futureStartWeek=4,totalWeeks=6,currentWeekNumber=3;
  const legacy=parseAIPlan(original);
  const structured=structuredClone(legacy);
  for(const w of structured.weeks) for(const s of w.sessions) Object.assign(s,{durationMin:30,catalogId:'SYNTHETIC-'+s.title,zones:['Z2']});
  structured.weeklyQuotas=Object.fromEntries(structured.weeks.map(w=>[w.weekNumber,{syntheticMarker:w.weekNumber}]));
  structured.weeklyQuotaIssues=[{weekNumber:2,message:'past synthetic marker'},{weekNumber:5,message:'old future marker'}];
  const scenarios=[
    {name:'global_same',weeks:[4,5,6],count:3,valid:true},
    {name:'global_reduced',weeks:[4,5,6],count:2,valid:true},
    {name:'local',weeks:[1,2,3],count:3,valid:false},
    {name:'missing_last',weeks:[4,5],count:3,valid:false},
    {name:'missing_middle',weeks:[4,6],count:3,valid:false}
  ];
  const past=p=>p.weeks.filter(w=>w.weekNumber<=3);
  const future=p=>p.weeks.filter(w=>w.weekNumber>=4);
  const titles=weeks=>weeks.map(w=>[w.weekNumber,w.sessions.filter(s=>!s.isRest).map(s=>s.title)]);
  const coverage=p=>p.totalWeeks===6&&eq(p.weeks.map(w=>w.weekNumber),[1,2,3,4,5,6]);
  const expectFuture=sc=>titles(future(parseAIPlan(md(sc.weeks,sc.count,'NEW'))));
  function candidate(base,fullText){
    const headers=fullText.split('\n').map(l=>parseWeekHeader(l.trim())).filter(Boolean).map(w=>w.weekNumber);
    if(!eq(headers,[4,5,6])) return {status:'refused',plan:base};
    const parsed=sanitizeTrailFromTriathlonPlan(parseAIPlan(fullText),objective).plan;
    const window=parsed.weeks.filter(w=>w.weekNumber>=4);
    if(!eq(window.map(w=>w.weekNumber),[4,5,6])||window.some(w=>w.sessions.some(s=>/Semaine (manquante|non générée)/.test(s.title))))return {status:'refused',plan:base};
    // Parsed Markdown has no attested scopes. Remove stale scope quotas; retain intact past.
    const merged=mergeWindowIntoPlan(base,{...parsed,weeks:window,weeklyQuotas:{},weeklyQuotaIssues:[]},4,6);
    const {catalogIdIssues,sportObjectiveIssues,finalValidationIssues,...plan}=merged;
    // Historical aggregate alert lists are NOT current post-merge results.
    return {status:'review_required',plan,unverifiedWeeks:[4,5,6],needsCompleteValidation:true,
      historicalAlerts:{catalogIdIssues,sportObjectiveIssues,finalValidationIssues}};
  }
  const cases=[];
  for(const state of ['json','override','markdown']) for(const sc of scenarios){
    const base=state==='markdown'?structuredClone(legacy):state==='override'?restoreStructuredPlan(JSON.parse(JSON.stringify(structured))):structuredClone(structured);
    const input=md(sc.weeks,sc.count,'NEW'),messages=[];
    const ui={planOverride:state==='override'?base:null,jsonParsedPlan:state==='json'?base:null,response:original,objective};
    assert(eq(selected(ui),base));
    handler({fullText:input,pastWeeks:past(base),response:ui.response,futureStartWeek,totalWeeks,currentWeekNumber,objective,
      setResponse:v=>ui.response=v,toast:{success:v=>messages.push(['success',v]),error:v=>messages.push(['error',v])}});
    const actual=selected(ui),success=messages.some(m=>m[0]==='success');
    const exactPast=eq(past(actual),past(base)),correctFuture=sc.valid&&eq(titles(future(actual)),expectFuture(sc));
    const nativePass=sc.valid?success&&exactPast&&correctFuture&&coverage(actual):!success&&eq(actual,base);
    const c=candidate(base,input);
    const candidatePass=sc.valid?c.status==='review_required'&&eq(past(c.plan),past(base))&&eq(titles(future(c.plan)),expectFuture(sc))&&coverage(c.plan)&&c.needsCompleteValidation&&eq(c.unverifiedWeeks,[4,5,6])&&eq(Object.keys(c.plan.weeklyQuotas??{}),state==='markdown'?[]:['1','2','3']):c.status==='refused'&&eq(c.plan,base);
    const restored=restoreStructuredPlan(JSON.parse(JSON.stringify(c.plan)));
    cases.push({state,scenario:sc.name,admissible:sc.valid,success,exactPast,correctFuture,unchanged:eq(actual,base),coverage:coverage(actual),nativePass,candidatePass,roundTrip:eq(restored,c.plan),actualFuture:titles(future(actual)),candidateStatus:c.status});
  }
  const count=f=>cases.filter(f).length;
  const aggregate={cases:cases.length,admissible:count(c=>c.admissible),nativeCorrect:count(c=>c.nativePass),nativeValidCorrect:count(c=>c.admissible&&c.nativePass),nativeFalseSuccess:count(c=>c.success&&!c.nativePass),nativeInvalidConfirmed:count(c=>!c.admissible&&c.success),nativePastChanged:count(c=>!c.exactPast),nativeUnchangedAfterValid:count(c=>c.admissible&&c.unchanged),candidateCorrect:count(c=>c.candidatePass),candidateAcceptedForReview:count(c=>c.candidateStatus==='review_required'),candidateRefused:count(c=>c.candidateStatus==='refused'),roundTrip:count(c=>c.roundTrip)};
  assert.equal(aggregate.cases,15);assert.equal(aggregate.candidateCorrect,15);assert.equal(aggregate.roundTrip,15);
  console.log(JSON.stringify({version:'R29',sourceBlobs:Object.keys(manifest).length,aggregate,cases},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
