/** R-A2Z-08 isolated synthetic IA post-response calendar, no calls, no production. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import {createHash} from 'node:crypto'; import {stripTypeScriptTypes} from 'node:module'; import assert from 'node:assert/strict';
const manifest={
  "src/lib/plan/planSchema.ts": "a4d6153f00f351479bc49cadabb98bdbcdb30a10",
  "src/lib/plan/planReconciler.ts": "d4d365ad543e26ab1258a9985ae2f953b5dfd01d",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "src/engines/plan/planValidator.ts": "bc5f31f6c43b9654536bd812ef14f32c823e9e53",
  "src/lib/plan/mergePlanChunks.ts": "d55cd70a501781ee79733bc3a9cd066be10be8e5",
  "src/lib/plan/raceCalendarValidation.ts": "8c06e74f4025a4f5dc2cbfde6a31e6991c06d7cb",
  "src/lib/plan/jsonPlanToParsedPlan.ts": "4aec5be96263ba62cc83e81015f823cb7c0ce981",
  "src/lib/plan/trailMarkers.ts": "073bbf2f0ecfb1d4db10c1f1f36e86b1920f26df",
  "src/lib/plan/planAdvisoryPolicy.ts": "b1a0c45dc4cd0aa851785e19db6b6645a2dfe17f",
  "src/lib/plan/planDeliverySafety.ts": "82d15d90c1f602f620db410c0f9d127607503121",
  "src/lib/plan/completePlanValidation.ts": "a7605c29a052e407fedefb53ad4093e3cd0caf96",
  "src/lib/plan/ironmanPaceConsistency.ts": "bd70428f55ab47dd5e9e6c74c51581b766c9150e",
  "src/lib/plan/coachVolumeValidation.ts": "d9cc4677b8aa52333c127922d163454d62c884fd",
  "src/lib/plan/planText.ts": "4fe711ee014deba5176c971d90e394f541f8a6ac",
  "src/lib/plan/specificPaceQuotas.ts": "e422ac3c3b2f09b73995777c073616d657883a51",
  "supabase/functions/_shared/raceDayIdentity.ts": "31c90d003b852033038fcdd6b025eb6e8085e2d2",
  "supabase/functions/_shared/raceCalendarProtection.ts": "a494254e7f6f5ea9fcaf59de7589f15c1bdae943",
  "src/lib/zones/tfclDoctrine.ts": "88d10a70bd0157fa07360241092135a9d43a814c",
  "src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "src/lib/plan/qa/finalValidation.ts": "c575561d65ddde8f5bbf4b21e24645f703f9e68c",
  "src/lib/plan/constraintRules.ts": "12fdc6f491f1ba0b3d2d976a70c7a1a9177ff7b6"
};
const root=path.resolve(process.argv[2]??'.'),zodRoot=process.argv[3]??path.join(root,'node_modules/zod'),src={};
for(const [p,hash] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),hash,p);src[path.basename(p,'.ts')]=b.toString();}
assert.equal(JSON.parse(fs.readFileSync(path.join(zodRoot,'package.json'))).version,'3.25.76');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z08-'));fs.mkdirSync(path.join(tmp,'node_modules'));fs.symlinkSync(path.resolve(zodRoot),path.join(tmp,'node_modules/zod'),'dir');
const files=['planSchema','trailMarkers','raceDayIdentity','repairSportingEquivalence','raceCalendarProtection','mergePlanChunks','jsonPlanToParsedPlan','completePlanValidation','planAdvisoryPolicy','coachVolumeValidation','raceCalendarValidation','specificPaceQuotas','planDeliverySafety','normalizeObjectiveKey','ironmanPaceConsistency','tfclDoctrine','planText','constraintRules'];
function write(name,ts){let js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/(\bfrom\s+)(['"])([^'"]+)\2/g,(m,p,q,k)=>{if(k==='zod')return m;const b=path.basename(k).replace(/\.(?:mjs|ts)$/,'');assert([...files,'planValidator','workoutLibrary','repairCatalogMetadata','sonner','reconciler'].includes(b),'unmapped import '+k);return p+'"./'+b+'.mjs"';});fs.writeFileSync(path.join(tmp,name+'.mjs'),js);}
function between(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
for(const f of files)write(f,src[f]);
write('planValidator',between(src.planValidator,'export function parseSessionDurationMin(', '\n/**\n * GRAND SPRINT P0, Sprint 5'));
write('workoutLibrary','export const WorkoutLibrary=[];'); // custom-only; no catalogId in any successful case
write('repairCatalogMetadata','export function buildRepairWorkoutMetadata(){throw Error("catalogue outside frozen scope")}');
write('sonner','export const calls=[];export const toast={warning:(message,opts)=>calls.push({message,opts})};');
const rec=src.planReconciler;
write('reconciler',`import {isRaceDaySession,isRaceEventTitle} from './raceDayIdentity.mjs';import {strictRaceDate,datedRaceGoals,raceProtectionForDay,RACE_DAYS} from './raceCalendarProtection.mjs';import {normalizeObjectiveKey} from './normalizeObjectiveKey.mjs';import {WEEK_DAYS} from './constraintRules.mjs';import {raceSessionDemanding} from './raceCalendarValidation.mjs';import {cleanPlanText} from './planText.mjs';import {normalizeIronmanPaceText} from './ironmanPaceConsistency.mjs';
function findReplacement(){throw Error("catalogue replacement outside frozen scope")}; function ficheFor(){throw Error("catalogue outside frozen scope")}; function assignFiche(){throw Error("catalogue outside frozen scope")}; function normSport(s){return s}
`+between(rec,'const RACE_DAY_SPEC:', 'const LCW_STAGES:')+between(rec,'function makeRaceSession(', 'function ensureRaceDaySession(')+between(rec,'export function ensureIntermediateRaceDays(', '// ── API publique')+rec.slice(rec.indexOf('export function protectRaceCalendarSessions(')));
const get=f=>import(pathToFileURL(path.join(tmp,f+'.mjs')).href);
const {zPlanChunk}=await get('planSchema'),{mergePlanChunks,validateSportObjective}=await get('mergePlanChunks'),{jsonPlanToParsedPlan}=await get('jsonPlanToParsedPlan'),{protectRaceCalendarSessions}=await get('reconciler'),{enforceRaceProtectionCaps,validateRaceCalendar}=await get('raceCalendarValidation'),{validateCoachLoadIssues,repairCoachLoadCeilings}=await get('coachVolumeValidation'),{assertPlanDeliverySafe,planDeliveryIssues}=await get('planDeliverySafety'),{completePlanCoverageIssues}=await get('completePlanValidation'),{isRaceDaySession}=await get('raceDayIdentity'),{calls}=await get('sonner');
const days=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
const a=(date='2027-01-17')=>({objective:'10K',raceName:'SYNTHETIC A',raceDate:date,priority:'A',raceFormat:'continuous'});
const b=(date)=>({objective:'5K',raceName:'SYNTHETIC B',raceDate:date,priority:'B',raceFormat:'continuous'});
const sess=(day,sport,title,mins,details='')=>({day,sport,title,details,durationMin:mins,custom:true,catalogId:null,isKeySession:false,zones:sport==='rest'?[]:['Z2']});
const event=(day,name='SYNTHETIC A',sport='run',mins=50)=>sess(day,sport,'COURSE : '+name,mins,'Événement synthétique');
const rest=day=>sess(day,'rest','Repos',0),train=(day,mins)=>sess(day,'run','Endurance facile',mins);
const week=(n,items)=>({weekNumber:n,phase:n===2?'taper':'base',theme:'Synthétique',sessions:[...items,...days.filter(d=>!items.some(s=>s.day===d)).map(rest)]});
function caseData(id){
 let goals=[a()],s1=[],s2=[event('dimanche')],start='2027-01-04';
 switch(id){
 case 2:s2=[event('dimanche','SYNTHETIC A','bike')];break;
 case 3:s2=[event('dimanche','SYNTHETIC X')];break;
 case 4:goals=[b('2027-01-16'),a()];s2=[event('samedi','SYNTHETIC B'),event('dimanche')];break;
 case 5:goals=[b('2027-01-10'),a()];s1=[event('dimanche','SYNTHETIC B')];break;
 case 6:s2=[];break;
 case 7:s2.push(event('dimanche'));break;
 case 8:s2=[event('samedi')];break;
 case 9:s1=[event('dimanche','SYNTHETIC X'),train('lundi',110),train('mercredi',110)];break;
 case 10:goals=[a('2027-01-24')];s2=[];break;
 case 11:goals=[a('2027-02-30')];s2=[];break;
 case 12:start='2027-01-05';goals=[a('2027-01-11')];s2=[event('lundi')];break;
 case 13:s2=[event('dimanche','SYNTHETIC A','rest',0)];break;
 case 14:s2.push(train('dimanche',30));break;
 }
 return {id,chunks:[{title:'Synthetic only',weeks:[week(1,s1)]},{weeks:[week(2,s2)]}],config:{planStartDate:start,objective:'10K',raceDate:goals.at(-1).raceDate,raceGoals:goals},quotas:{1:{weekType:'load',volumeBudget:{globalWeek:1,maxMinutes:200,referenceSource:'coach',weeklyIncreasePctMax:.1}}}};
}
const ms=86400000;
function dateOrNull(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t:null;}
function independentReview(p,c){
 const codes=[],events=[],start=dateOrNull(c.planStartDate);assert(start!==null);
 const monday=start-((new Date(start).getUTCDay()+6)%7)*ms;
 for(const w of p.weeks)for(const s of w.sessions)if(isRaceDaySession(s))events.push({date:new Date(monday+((w.weekNumber-1)*7+s.dayIndex)*ms).toISOString().slice(0,10),s,w:w.weekNumber});
 const goals=c.raceGoals,matched=new Set();
 for(const g of goals){
   const t=dateOrNull(g.raceDate);
   if(t===null){codes.push('invalid_declared_date');continue;}
   if(t<start||t>=monday+p.totalWeeks*7*ms){codes.push('outside_horizon');continue;}
   const same=events.filter(e=>e.date===g.raceDate);
   if(same.length!==1){codes.push('event_cardinality');continue;}
   const e=same[0],s=e.s;matched.add(e);
   if(s.sport!=='run'||s.isRest||!s.custom||s.catalogId!==null||!(Number.isFinite(s.durationMin)&&s.durationMin>0))codes.push('event_sport_or_structure');
   if(!(s.title+' '+s.details).toLowerCase().includes(g.raceName.toLowerCase()))codes.push('event_identity');
   const priority=/\bCOURSE\s+([ABC])\b/i.exec(s.title)?.[1];if(priority&&priority.toUpperCase()!==g.priority)codes.push('event_priority');
   if(p.weeks.find(w=>w.weekNumber===e.w).sessions.some(x=>x!==s&&x.dayIndex===s.dayIndex&&!x.isRest&&x.sport!=='rest'))codes.push('additional_training');
 }
 if(events.some(e=>!matched.has(e)))codes.push('unmatched_event');
 return {codes,events:events.map(({date,s})=>({date,title:s.title,sport:s.sport,rest:s.isRest,mins:s.durationMin}))};
}
function analyze(p,c,quotas){
  const before=JSON.stringify(p),read=independentReview(p,c),native=validateRaceCalendar(p,c),load=validateCoachLoadIssues(p,quotas),deliver=planDeliveryIssues(p,c);
  calls.length=0;const asserted=assertPlanDeliverySafe(p,c);
  assert.deepEqual(deliver,asserted);assert.equal(before,JSON.stringify(p),'read-only mutations');
  const candidate={state:read.codes.length?'review_required':'preview_only',reasons:[...read.codes],nativeWarningsRetained:deliver.length,prescriptionAllowed:false};
  return {...read,candidate,native:native.map(x=>({rule:x.rule,severity:x.severity})),load:load.map(x=>({rule:x.rule,severity:x.severity})),delivery:deliver.map(x=>({rule:x.rule,severity:x.severity})),toast:calls.length,structure:completePlanCoverageIssues(p,2).length,ordered:p.weeks.every(w=>w.sessions.every((s,i)=>i===0||w.sessions[i-1].dayIndex<=s.dayIndex)),sportIssues:validateSportObjective(p,c.objective).length};
}
function toPlan(chunks,quotas){const merged=mergePlanChunks(chunks,2);merged.weeklyQuotas=structuredClone(quotas);return merged;}
const rows=[];
try{
 for(let i=1;i<=14;i++){const d=caseData(i),before=JSON.stringify(d),chunks=d.chunks.map(c=>zPlanChunk.parse(c));assert(chunks.flatMap(c=>c.weeks).flatMap(w=>w.sessions).every(s=>s.custom&&s.catalogId===null));
  const raw=analyze(jsonPlanToParsedPlan(toPlan(structuredClone(chunks),d.quotas)),d.config,d.quotas);
  const logs=[];protectRaceCalendarSessions(chunks,d.config,logs);
  const merged=toPlan(chunks,d.quotas),loadRepairs=repairCoachLoadCeilings(merged,d.quotas),trims=enforceRaceProtectionCaps(merged,d.config);
  const end=analyze(jsonPlanToParsedPlan(merged),d.config,d.quotas);
  const identityShouldFail=[2,3,4,9,10,11,12,13].includes(i);
  rows.push({id:i,raw,end,logs,loadRepairs,trims,inputUnchanged:before===JSON.stringify(d),expectedReview:identityShouldFail,prototypePass:(end.candidate.state==='review_required')===identityShouldFail&&!end.candidate.prescriptionAllowed,nativeAlert:end.native.length+end.load.length>0,identityOnlyAlert:end.native.some(x=>x.rule==='race_calendar_wrong_day'||x.rule==='race_calendar_invalid_date'||x.rule==='race_calendar_extra_training')});
 }
 const negative=[];
 for(const id of ['negative_duration','duplicate_week','missing_week']){const d=caseData(1);if(id==='negative_duration')d.chunks[1].weeks[0].sessions[0].durationMin=-1;if(id==='duplicate_week')d.chunks[1].weeks[0].weekNumber=1;if(id==='missing_week')d.chunks.pop();let seen='accepted';try{mergePlanChunks(d.chunks.map(c=>zPlanChunk.parse(c)),2);}catch(e){seen=e.code??e.name;}negative.push({id,seen,pass:seen!=='accepted'});}
 const counterfactual=(()=>{const d=caseData(9);const p=jsonPlanToParsedPlan(toPlan(d.chunks.map(c=>zPlanChunk.parse(c)),d.quotas));const q=structuredClone(p);q.weeks[0].sessions=q.weeks[0].sessions.filter(s=>!isRaceDaySession(s));return {id:9,declaredBudget:200,nonEventTrainingMinutes:q.weeks[0].sessions.filter(s=>!s.isRest).reduce((n,s)=>n+s.durationMin,0),nativeFull:validateCoachLoadIssues(p,d.quotas).map(x=>x.rule),diagnosticCopyWithoutUndeclaredEvent:validateCoachLoadIssues(q,d.quotas).map(x=>({rule:x.rule,severity:x.severity}))};})();
 const summary={cases:rows.length,correct:rows.filter(r=>!r.end.codes.length).length,conflicts:rows.filter(r=>r.end.codes.length).length,conflictsWithAnyNativeAlert:rows.filter(r=>r.end.codes.length&&r.nativeAlert).length,conflictsWithIdentityAlert:rows.filter(r=>r.end.codes.length&&r.identityOnlyAlert).length,cleanWithNativeAlert:rows.filter(r=>!r.end.codes.length&&r.nativeAlert).length,prototype:rows.filter(r=>r.prototypePass).length,structure:negative.filter(r=>r.pass).length,ordered:rows.filter(r=>r.end.ordered&&!r.end.structure).length,unchanged:rows.filter(r=>r.inputUnchanged).length};
 console.log(JSON.stringify({version:'R-A2Z-08',summary,rows,negative,counterfactual},null,2));
 if(summary.prototype!==14||summary.structure!==3)process.exitCode=2;
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
