/** R28, synthetic research only. No UI, model, persistence or delivery. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "src/lib/plan/qa/checks.ts": "f4fd7b4eeb514df4bf3f4abfca603df667f6e229",
  "src/lib/plan/qa/finalValidation.ts": "c575561d65ddde8f5bbf4b21e24645f703f9e68c",
  "src/lib/plan/mergePlanChunks.ts": "d55cd70a501781ee79733bc3a9cd066be10be8e5",
  "src/lib/plan/trailMarkers.ts": "073bbf2f0ecfb1d4db10c1f1f36e86b1920f26df",
  "src/lib/plan/phaseNormalization.ts": "3cc3720d7727054900492d09df53c12928fa8e75",
  "src/lib/workoutLibrary.ts": "5d8a4d6e3cd70317a97bc8dcddb180aa0820533c",
  "src/lib/plan/jsonPlanToParsedPlan.ts": "4aec5be96263ba62cc83e81015f823cb7c0ce981",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/lib/plan/prepareGenerationContracts.ts": "8fb5a60c93fa2e04902948548d1cd0937cde4cb4",
  "src/engines/plan/planWindowRegen.ts": "8b795caee76302f1a04766aa10c9fe94b5dd4401",
  "src/lib/plan/completePlanValidation.ts": "a7605c29a052e407fedefb53ad4093e3cd0caf96",
  "src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce"
};
const root=path.resolve(process.argv[2]??'.'), src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=n=>src[Object.keys(src).find(p=>path.basename(p).replace(/\.tsx?$/,'')===n)];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z28-'));
function between(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
function write(n,ts){fs.writeFileSync(path.join(tmp,n+'.mjs'),stripTypeScriptTypes(ts,{mode:'transform'}));}
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
const nativeConsole={...console};
try{
 // Data from exact base array. Enrichment/imports not executed; fixtures use four existing IDs.
 write('library',between(S('workoutLibrary'),'export const WorkoutLibrary:', '\n];')+'\n];');
 write('phases',between(S('phaseNormalization'),'export type PlanPhase =','export function canonicalWeekPhase('));
 write('trail',S('trailMarkers'));
 write('b5',`import { WorkoutLibrary } from './library.mjs';
 import { ficheAllowedPhases } from './phases.mjs';
 import { isTrailCatalogId } from './trail.mjs';
 const getCatalogAttribution=()=>new Map(); // no catalogue generation: diagnostic attribution only
 `+between(S('checks'),'export function checkB5(', 'export function checkB6('));
 write('sport',`import {TRAIL_DETAILS_CRITICAL_RX,isTrailCatalogId} from './trail.mjs';\n`+S('mergePlanChunks').slice(S('mergePlanChunks').indexOf('export function validateSportObjective(')));
 write('json',S('jsonPlanToParsedPlan'));
 write('merge',S('planWindowRegen').slice(S('planWindowRegen').indexOf('export function mergeWindowIntoPlan(')));
 write('coverage',S('completePlanValidation'));
 write('repair',between(S('finalValidation'),'const STRUCTURALLY_REVALIDATED_REPAIR_CODES','export function computeFinalValidationIssues('));
 const {WorkoutLibrary}=await get('library'), {checkB5,checkB5ToValidationIssues}=await get('b5'), {validateSportObjective}=await get('sport');
 const {jsonPlanToParsedPlan}=await get('json'),{mergeWindowIntoPlan}=await get('merge'),{completePlanCoverageIssues}=await get('coverage'),{windowRepairIssues}=await get('repair');
 const hook=S('useAITrainingPlan'), view=S('AIPlanViewer'), page=S('AITrainingPlanPage'), prep=S('prepareGenerationContracts');
 const windowed=hook.slice(hook.indexOf('const generatePlanWindowed = useCallback'),hook.indexOf('const reset =',hook.indexOf('const generatePlanWindowed = useCallback')));
 const final=S('finalValidation').slice(S('finalValidation').indexOf('export function computeFinalValidationIssues('));
 assert.match(prep,/allowedCatalogIds = \[\.\.\.union\]/);
 assert.match(prep,/allCatalogEntries\.forEach\(e => union\.add\(e\.id\)\)/);
 assert.match(hook,/lastAllowedCatalogIdsRef\.current = preparation\.allowedCatalogIds/);
 assert.match(hook,/const b5 = checkB5\(merged, lastAllowedCatalogIdsRef\.current, planConfig\.objective\)/);
 assert.match(hook,/const issues = validateSportObjective\(merged, planConfig\.objective\)/);
 assert.match(hook,/parsed\.catalogIdIssues = catIssues/);
 assert.match(hook,/parsed\.sportObjectiveIssues = issues/);
 const dedupLine=hook.match(/const dedupedFinalIssues = \(parsed\.finalValidationIssues \?\? \[\]\)\s*\.filter\(issue => issue\.rule !== "catalog_id_no_safe_neighbor"\);/)?.[0];assert(dedupLine);
 const dedup=Function('parsed',dedupLine+'return dedupedFinalIssues;');
 assert.match(windowed,/unresolvedRepairs\.push\(\.\.\.windowRepairIssues\(windowPlan\.finalValidationIssues, from, to\)\)/);
 assert.match(windowed,/mergeWindowIntoPlan\(assembled, windowPlan, from, to\)/);
 assert.match(windowed,/computeFinalValidationIssues\(assembled, \[\],/);
 assert(!/\bcheckB5\(|validateSportObjective\(/.test(final));
 assert(!/setCatalogIdIssues\(|setSportObjectiveIssues\(|lastAllowedCatalogIdsRef\.current\s*=/.test(windowed));
 assert.match(windowed,/setWeeklyQuotaIssues\(assembled\.weeklyQuotaIssues \?\? \[\]\)/);
 assert.match(view,/plan\.catalogIdIssues && plan\.catalogIdIssues\.length > 0/);
 assert.match(view,/plan\.sportObjectiveIssues && plan\.sportObjectiveIssues\.length > 0/);
 assert.match(page,/const currentPlanForChecks = parsedPlan as unknown as MergedPlan/);
 assert.match(page,/checkB5\(currentPlanForChecks,\s*lastAllowedCatalogIdsRef\.current\.length \? lastAllowedCatalogIdsRef\.current : undefined, objective\)/);
 assert.match(page,/catalogIdIssues: checkB5ToValidationIssues\(checkB5\(current, lastAllowedCatalogIdsRef\.current\.length \? lastAllowedCatalogIdsRef\.current : undefined, objective\)\)/);
 const A='A_RUN_Z2_EASY',B='B_RUN_THRESHOLD',C='D_RUN_REGEN',D='C_RUN_STRIDES';
 for(const id of [A,B,C,D])assert(WorkoutLibrary.some(w=>w.id===id),id);
 const make=(id)=>({catalogId:id,custom:false,details:'30 min Z2'});
 const custom=(id,trail=false)=>({catalogId:id,custom:true,details:trail?'30 min Z2 + sentier technique':'30 min Z2'});
 function fixture(id){
  const specs=[[make(A),make(A)],[make(B),make(B)],[make(C),make(C)]], lists=[[A],[B],[C]];
  let objective='Marathon';
  if(id==='B')lists.forEach((_,i)=>lists[i]=[A,B,C]);
  if(id==='C')specs[1][0]=make(C);
  if(id==='D')specs[1][1]=make(D);
  if(id==='E')specs[0][1]=make(B);
  if(id==='F')specs[2][0]=make(A);
  if(id==='G')lists[1]=undefined;
  if(id==='H')lists[2]=[];
  if(id==='I')specs[1][0]=custom(D,true);
  if(id==='J'||id==='K'){specs.forEach(w=>w[0]=custom(null,true));if(id==='K')objective='Trail';}
  if(id==='L'){specs[0][0]=make(A.toLowerCase());specs[1][0]=custom(D);specs[2][1]=custom(null);}
  return {specs,lists,objective};
 }
 const toMerged=(s,i)=>({weekNumber:i+1,theme:'synthetic',phase:'base',sessions:[{weekNumber:i+1,weekTheme:'synthetic',phase:'base',dayName:'Mardi',dayIndex:1,sport:'run',title:'Occurence synthétique',isRest:false,isKeySession:false,durationMin:30,zones:['Z2'],...s}]});
 const toPlan=specs=>({title:'Synthetic only',phases:[],totalWeeks:specs.length,weeks:specs.map(toMerged)});
 const b5=(p,ids,obj)=>checkB5ToValidationIssues(checkB5(p,ids,obj));
 const weeksOf=issues=>issues.map(i=>Number(/^S(\d+)\b/.exec(i.message)?.[1])).sort((a,b)=>a-b);
 const sportWeeks=issues=>issues.map(i=>i.weekNumber).sort((a,b)=>a-b);
 const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const scored=(pred,oracle)=>{
  const truth=oracle.filter(x=>x.state==='outside').map(x=>x.week);
  const known=oracle.filter(x=>x.state==='inside'||x.state==='outside').map(x=>x.week);
  return {tp:pred.filter(w=>truth.includes(w)).length,fp:pred.filter(w=>known.includes(w)&&!truth.includes(w)).length,fn:truth.filter(w=>!pred.includes(w)).length,unverifiedFlagged:pred.filter(w=>oracle.some(x=>x.week===w&&x.state==='unknown')).length,exemptFlagged:pred.filter(w=>oracle.some(x=>x.week===w&&x.state==='exempt')).length};
 };
 const results=[];
 // Native B5 console diagnostics only, no personal data. Keep stdout machine-readable.
 console.warn=()=>{};console.log=()=>{};console.error=()=>{};console.groupCollapsed=()=>{};console.groupEnd=()=>{};
 for(const id of 'ABCDEFGHIJKL'){
  const {specs,lists,objective}=fixture(id);
  const source=JSON.stringify({specs,lists,objective});
  const local=[], expected=[], expectedSport=[], repairCarry=[];
  for(let k=0;k<3;k++){
   const merged=toPlan(specs[k]), parsed=jsonPlanToParsedPlan(merged);
   const catCheck=checkB5(merged,lists[k],objective),cat=checkB5ToValidationIssues(catCheck), sport=validateSportObjective(merged,objective);
   // Independent membership oracle; no catalogue lookup beyond declared per-window list.
   specs[k].forEach((s,i)=>{
    const week=2*k+i+1;
    const state=s.custom||!s.catalogId?'exempt':!lists[k]?.length?'unknown':lists[k].some(x=>x.toUpperCase()===s.catalogId.toUpperCase())?'inside':'outside';
    expected.push({week,state,id:s.catalogId});
    if(objective!=='Trail'&&s.custom&&s.details.includes('sentier technique'))expectedSport.push(week);
   });
   if(cat.length)parsed.catalogIdIssues=cat;
   if(sport.length)parsed.sportObjectiveIssues=sport;
   // Conditional synthetic duplicate trace representing the same finding; only testing native removal/transport.
   parsed.finalValidationIssues=cat.map(c=>({...c,rule:'catalog_id_no_safe_neighbor'}));
   if(cat.length)parsed.finalValidationIssues=dedup(parsed);
   repairCarry.push(...windowRepairIssues(parsed.finalValidationIssues,2*k+1,2*k+2));
   // Transport-only sentinel, not a validated quota violation.
   parsed.weeklyQuotaIssues=[{weekNumber:2,code:'synthetic_transport_marker',severity:'warning',reason:'marker '+(k+1)}];
   local.push({parsed,cat,sport,check:{pass:catCheck.pass,level:catCheck.level,skipped:catCheck.details.some(d=>d.includes('observabilité manquante'))}});
  }
  const inputWindows=JSON.stringify(local);
  let assembled={...local[0].parsed,totalWeeks:6,weeks:local[0].parsed.weeks.map(w=>({...w}))};
  for(let k=1;k<3;k++)assembled=mergeWindowIntoPlan(assembled,local[k].parsed,2*k+1,2*k+2);
  assert.equal(completePlanCoverageIssues(assembled,6).length,0,id);
  const before=JSON.stringify(assembled);
  const localB5=local.flatMap((l,k)=>weeksOf(l.cat).map(w=>w+2*k));
  const localSport=local.flatMap((l,k)=>sportWeeks(l.sport).map(w=>w+2*k));
  const displayed=weeksOf(assembled.catalogIdIssues??[]), displayedSport=sportWeeks(assembled.sportObjectiveIssues??[]);
  const lastHook=weeksOf(local[2].cat), lastHookSport=sportWeeks(local[2].sport);
  const saved=weeksOf(b5(assembled,lists[2]?.length?lists[2]:undefined,objective));
  const union=weeksOf(b5(assembled,[...new Set(lists.flatMap(x=>x??[]))],objective));
  // Candidate: keep exact captured allowlist and scope; re-evaluate the delivered copy by global week.
  // Empty list is unverified, not a pass. Native B5 applies independently within each captured scope.
  const scopes=lists.map((allowed,k)=>({from:2*k+1,to:2*k+2,allowed:allowed?structuredClone(allowed):null}));
  const projectedB5=[], unknown=[],projectedSport=[];
  for(const scope of scopes){
   const scoped={...assembled,weeks:assembled.weeks.filter(w=>w.weekNumber>=scope.from&&w.weekNumber<=scope.to)};
   if(scope.allowed?.length)projectedB5.push(...b5(scoped,scope.allowed,objective));
   else for(const w of scoped.weeks)for(const s of w.sessions)if(s.catalogId&&!s.custom)unknown.push(w.weekNumber);
   projectedSport.push(...validateSportObjective(scoped,objective));
  }
  const projected=weeksOf(projectedB5), sportProjected=sportWeeks(projectedSport);
  const truth=expected.filter(x=>x.state==='outside').map(x=>x.week), unknownTruth=expected.filter(x=>x.state==='unknown').map(x=>x.week);
  const candidate={archive:structuredClone(assembled),scopes,issues:projectedB5,sportIssues:projectedSport,unknownWeeks:unknown,reviewRequired:!!(projected.length||unknown.length||sportProjected.length),prescriptionAllowed:false};
  const candidateSuccess=eq(projected,truth)&&eq(unknown,unknownTruth)&&eq(sportProjected,expectedSport)&&eq(JSON.stringify(candidate.archive),before)&&eq(JSON.stringify(assembled),before);
  const invariants=eq(JSON.stringify(local),inputWindows)&&eq(JSON.stringify({specs,lists,objective}),source)&&assembled.weeks.every((w,i)=>w.weekNumber===i+1&&w.sessions[0].weekNumber===i+1&&w.sessions[0].durationMin===30&&w.sessions[0].catalogId===specs[Math.floor(i/2)][i%2].catalogId&&w.sessions[0].details===specs[Math.floor(i/2)][i%2].details&&w.sessions[0].custom===specs[Math.floor(i/2)][i%2].custom);
  const quotaMarkerWeeks=assembled.weeklyQuotaIssues.map(q=>q.weekNumber);
  assert(candidateSuccess,id);assert(invariants,id);assert(eq(quotaMarkerWeeks,[2,4,6]),id);
  results.push({id,objective,expected,expectedSport,localB5,localSport,localChecks:local.map(x=>x.check),displayed,displayedSport,lastHookLocalWeeks:lastHook,lastHookSportLocalWeeks:lastHookSport,saved,union,projected,unknown,sportProjected,repairCarryCount:repairCarry.length,quotaMarkerWeeks,candidateReview:candidate.reviewRequired,candidateSuccess,invariants,scores:{local:scored(localB5,expected),display:scored(displayed,expected),save:scored(saved,expected),union:scored(union,expected),candidate:scored(projected,expected)}});
 }
 const sum=(key)=>Object.fromEntries(['tp','fp','fn','unverifiedFlagged','exemptFlagged'].map(k=>[k,results.reduce((a,r)=>a+r.scores[key][k],0)]));
 const aggregate={cases:results.length,occurrences:results.flatMap(r=>r.expected).length,states:Object.fromEntries(['inside','outside','unknown','exempt'].map(k=>[k,results.flatMap(r=>r.expected).filter(r=>r.state===k).length])),scores:Object.fromEntries(['local','display','save','union','candidate'].map(k=>[k,sum(k)])),sport:{expected:results.flatMap(r=>r.expectedSport).length,local:results.flatMap(r=>r.localSport).length,displayed:results.flatMap(r=>r.displayedSport).length,projected:results.flatMap(r=>r.sportProjected).length},candidateReviews:results.filter(r=>r.candidateReview).length};
 nativeConsole.log(JSON.stringify({version:'R28',sourceBlobs:Object.keys(manifest).length,baseCatalogCount:WorkoutLibrary.length,aggregate,results},null,2));
}finally{Object.assign(console,nativeConsole);fs.rmSync(tmp,{recursive:true,force:true});}
