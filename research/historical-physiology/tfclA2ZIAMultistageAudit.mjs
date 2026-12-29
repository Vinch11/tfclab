/** R-A2Z-11, synthetic local research only. No handler, network or remote writes. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "src/lib/plan/raceCalendarValidation.ts": "8c06e74f4025a4f5dc2cbfde6a31e6991c06d7cb",
  "src/engines/plan/computePlan.ts": "b71b33f96b4c6d99ed092b0bdf9b0ca3ad291473",
  "supabase/functions/_shared/raceCalendarProtection.ts": "a494254e7f6f5ea9fcaf59de7589f15c1bdae943",
  "supabase/functions/_shared/raceDayIdentity.ts": "31c90d003b852033038fcdd6b025eb6e8085e2d2",
  "supabase/functions/_shared/nolioPrescription.ts": "17e8e865daf16b1d7bf66bb45f025e066f97f941",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "supabase/functions/_shared/planExportSafety.ts": "80151e132f5ad8730931a98f4833d6b2d4d338f2",
  "src/lib/plan/planDeliverySafety.ts": "82d15d90c1f602f620db410c0f9d127607503121",
  "supabase/functions/nolio-send-plan/index.ts": "c07f9dc28148f49f45d88b4656d16b659ff45a9a",
  "src/engines/plan/planValidator.ts": "bc5f31f6c43b9654536bd812ef14f32c823e9e53",
  "src/lib/v2/triathlonZones.ts": "6b896c907566285f7a7bcf20e397b8aed6cfa37e",
  "src/lib/plan/nolioSessionStructure.ts": "79af0c4991d87bdf24a54726a1833f7844cd2e9d",
  "src/lib/plan/planText.ts": "4fe711ee014deba5176c971d90e394f541f8a6ac",
  "supabase/functions/_shared/planDiagnosticPrivacy.ts": "06449feb8c0a477e6634f7115c7e35ca0b730d60",
  "src/lib/plan/specificPaceQuotas.ts": "e422ac3c3b2f09b73995777c073616d657883a51",
  "src/lib/plan/coachVolumeValidation.ts": "d9cc4677b8aa52333c127922d163454d62c884fd",
  "src/components/NolioSessionButton.tsx": "3de244ab125b20e77e5470fb248b7c747f1b27dd",
  "src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "src/lib/plan/planReconciler.ts": "d4d365ad543e26ab1258a9985ae2f953b5dfd01d",
  "supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "src/lib/plan/resolveDurationRanges.ts": "f4f9514495cd4a7983e8e5093b9aed81559b97fb",
  "src/lib/plan/racePaceText.ts": "51f2fdfc0a5cf887998262e687b8fe93de153cdd",
  "src/lib/plan/slFloorAudit.ts": "d3e123a94d98ff283f57c23b2908f6c932e29ab4",
  "supabase/functions/_shared/sessionQuotaAccounting.ts": "0cc7834c57ffe4afb3d21c0be9bf5bc4fb6fe6c6",
  "src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "src/lib/plan/planAdvisoryPolicy.ts": "b1a0c45dc4cd0aa851785e19db6b6645a2dfe17f",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1"
}
;
const root=path.resolve(process.argv[2]??'.'), src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=n=>src[Object.keys(src).find(p=>p.endsWith('/'+n+'.ts')||p.endsWith('/'+n+'.tsx'))];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z11-'));
function between(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
const full=['raceDayIdentity','repairSportingEquivalence','raceCalendarProtection','specificPaceQuotas','planDiagnosticPrivacy','slFloorAudit','sessionQuotaAccounting','planAdvisoryPolicy','coachVolumeValidation','raceCalendarValidation','planDeliverySafety','planExportSafety','racePowerCap','raceBikePower','triathlonZones','raceAnalysis','deriveRaceTargets','ambitionLevel','nolioPrescription','resolveDurationRanges','nolioSessionStructure','planText','racePaceText'];
const modules=[...full,'planValidator','workoutLibrary','repairCatalogMetadata','sonner','anchor','reconciler','compiler'];
function write(n,ts){let js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/(\b(?:from|import)\s+)(['"])([^'"]+)\2/g,(m,p,q,k)=>{const b=path.basename(k).replace(/\.(ts|mjs)$/,'');assert(modules.includes(b),'unmapped import '+k);return p+'"./'+b+'.mjs"'});fs.writeFileSync(path.join(tmp,n+'.mjs'),js);}
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
try{
 for(const n of full)write(n,S(n));
 const v=S('planValidator');
 write('planValidator',"import {isRaceDaySession} from './raceDayIdentity.mjs';\n"+between(v,'export function parseSessionDurationMin(', '\n/**')+'\n'+between(v,'export function weekHasRaceDay(', '\n/**'));
 write('workoutLibrary','export const WorkoutLibrary=[];'); // custom-only cases, no catalogue access
 write('repairCatalogMetadata','export function buildRepairWorkoutMetadata(){throw Error("catalogue outside frozen scope")}');
 write('sonner','export const calls=[];export const toast={warning:(message,opts)=>calls.push({message,opts})};');
 const c=S('computePlan');
 write('anchor',`import {deriveTriathlonZones} from './triathlonZones.mjs'; import {deriveRaceTargets,formatSecPerKm} from './deriveRaceTargets.mjs'; import {normalizeAmbitionLevel} from './ambitionLevel.mjs'; import {isRaceDaySession} from './raceDayIdentity.mjs'; import {weekHasRaceDay} from './planValidator.mjs'; const console={warn(){}};\n`+between(c,'const JS_TO_PLAN_DAY:', '\n\n\n/**\n * Déduplication jour J')+'\nexport {anchorRaceDays};');
 const rec=S('planReconciler');
 write('reconciler',"import {isRaceDaySession} from './raceDayIdentity.mjs';\n"+between(rec,'const RACE_DAY_SPEC:', '// ── API publique')+'\nexport {ensureRaceDaySession};');
 const exp=S('index'); // only nolio-send-plan/index.ts in manifest
 write('compiler',"import { firstDurationSeconds, parsePrescription, prescriptionPartsFromText, splitSportParts } from './nolioPrescription.mjs';\n"+between(exp,'type WbalIntensityRef =','async function refreshToken('));
 const {validateRaceCalendar}=await get('raceCalendarValidation');
 const {planExportSafetyProblems}=await get('planExportSafety');
 const {assertPlanDeliverySafe}=await get('planDeliverySafety');
 const {calls}=await get('sonner');
 const {datedRaceGoals,raceProtectionForDay}=await get('raceCalendarProtection');
 const {isRaceDaySession}=await get('raceDayIdentity');
 const {anchorRaceDays}=await get('anchor');
 const {ensureRaceDaySession}=await get('reconciler');
 const {prepareCurrentSession,normalizeStructuredWorkoutForNolio,canonicalizeStructuredShape,mapSport,addDaysYMD,summarizeStructuredWorkout}=await get('compiler');
 const {nolioStructureForSession}=await get('nolioSessionStructure');
 const {resolveRacePacesForExport}=await get('racePaceText');
 const {cleanPlanText}=await get('planText');
 const start='2027-01-04', days=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
 const goal={objective:'703',raceFormat:'lcw_3day',raceDate:'2027-01-17',raceName:'Epreuve fictive LCW',priority:'A'};
 const tri={...goal,raceFormat:'continuous',raceName:'Epreuve fictive tri'};
 const config=(g=goal)=>({planStartDate:start,objective:g.objective,raceDate:g.raceDate,raceFormat:g.raceFormat,raceGoals:[g],weeksAvailable:2,ambition:'age_group',ambitionMeta:{effective:'age_group'}});
 const blank=()=>({title:'Essai synthétique',totalWeeks:2,weeks:[1,2].map(weekNumber=>({weekNumber,theme:'Test',phase:'race',sessions:[]}))});
 const ev=(dayIndex,sport,stage,weekNumber=2)=>({weekNumber,dayIndex,dayName:days[dayIndex],sport,title:'🏁 COURSE OBJECTIF — '+(stage?'Epreuve fictive LCW · Étape '+stage:'Epreuve fictive tri'),details:'Evénement déclaré '+addDaysYMD(start,(weekNumber-1)*7+dayIndex),isRest:false,custom:true,zones:[],catalogId:null});
 const expected=(g)=>g.raceFormat==='lcw_3day'?[{date:addDaysYMD(g.raceDate,-2),sport:19},{date:addDaysYMD(g.raceDate,-1),sport:14},{date:g.raceDate,sport:2}]:[{date:g.raceDate,sport:'brick'}];
 const sport=(s)=>s.sport==='brick'?'brick':mapSport(s.sport,s.title,s.catalogId);
 const occurrences=(p,anchor)=>p.weeks.flatMap(w=>w.sessions.filter(s=>!s.isRest&&isRaceDaySession(s)).map(s=>({date:addDaysYMD(anchor,(w.weekNumber-1)*7+s.dayIndex),sport:sport(s),title:s.title})));
 function review(p,g,anchor){const actual=occurrences(p,anchor),want=expected(g),problems=[];
  for(const w of want)if(actual.filter(a=>a.date===w.date&&a.sport===w.sport).length!==1)problems.push('missing_or_duplicate:'+w.date+':'+w.sport);
  for(const a of actual)if(!want.some(w=>a.date===w.date&&a.sport===w.sport))problems.push('unexpected:'+a.date+':'+a.sport);
  for(const w of p.weeks)for(const s of w.sessions)if(!s.isRest&&!isRaceDaySession(s)&&want.some(e=>e.date===addDaysYMD(anchor,(w.weekNumber-1)*7+s.dayIndex)))problems.push('extra_training:'+s.dayName);
  return {state:problems.length?'review_required':'preview_only',problems,prescriptionAllowed:false};}
 const calendar=[];
 for(let id=1;id<=8;id++){
  const p=blank(),g=id===8?tri:goal,anchor=id===7?addDaysYMD(start,7):start;
  let a=id===8?[ev(6,'brick',0)]:[ev(4,'swim',1),ev(5,'bike',2),ev(6,'run',3)];
  if(id===2)a=[];if(id===3)a.splice(1,1);if(id===4){a[0].sport='bike';a[1].sport='swim';}
  if(id===5)a.push({...a[1]});if(id===6)a.push({...ev(4,'bike',0),title:'Endurance vélo',details:'20 min Z1',durationMin:20});
  p.weeks[1].sessions=a;const before=JSON.stringify(p),cfg={...config(g),planStartDate:anchor};
  const nativeClient=validateRaceCalendar(p,cfg).map(x=>x.rule), server=planExportSafetyProblems(p,cfg);
  const old=calls.length,delivery=assertPlanDeliverySafe(p,cfg).map(x=>x.rule),candidate=review(p,g,anchor);
  assert.equal(JSON.stringify(p),before);assert.equal(candidate.state,id===1||id===8?'preview_only':'review_required');
  calendar.push({id,nativeClient,delivery,toast:calls.length-old,server,candidate,datedGoals:datedRaceGoals(cfg).length,protectedStageDays:[4,5,6].map(d=>raceProtectionForDay(cfg,2,days[d])?.stage??null)});
 }
 const refs={ftp:250,vma:16,css:100,fcMax:180},athlete={...refs,weightKg:70,tte:50,paceThresholdSecPerKm:270};
 const lcw=blank(), cfg=config(), lcwBefore=JSON.stringify(lcw);anchorRaceDays(lcw,cfg,athlete);
 const mixed=blank(),goalB={...goal,raceDate:'2027-01-10',priority:'B'},mixedCfg={...config(tri),raceGoals:[goalB,tri]};anchorRaceDays(mixed,mixedCfg,athlete);
 const nativeStages=occurrences(lcw,start),mixedStages=occurrences(mixed,start);
 function fallback(isLCW){const chunks=[blank()];const counters={},logs=[];ensureRaceDaySession(chunks,counters,logs,'703',isLCW,2,0);
  return chunks[0].weeks[1].sessions.map(s=>({...s,weekNumber:2,dayIndex:days.findIndex(d=>d.toLowerCase()===s.day),dayName:days.find(d=>d.toLowerCase()===s.day),isRest:false}));}
 const fallbackLCW=fallback(true),fallbackTri=fallback(false);
 const explicitBike={...ev(5,'bike',0),title:'Endurance vélo',details:'20 min Z1',durationMin:20};
 const explicitTri={...ev(6,'brick',0),details:'Natation: 1900 m | Vélo: 90 km | Course: 21.1 km'};
 const cases=[...lcw.weeks[1].sessions.map((s,i)=>({label:'client_LCW_'+(i+1),s,dist:[1900,90000,21100][i]})),...fallbackLCW.map((s,i)=>({label:'fallback_LCW_'+(i+1),s,dist:[1900,90000,21100][i]})),{label:'fallback_tri',s:fallbackTri[0]},{label:'explicit_bike',s:explicitBike},{label:'explicit_tri',s:explicitTri}];
 const compile=[];
 for(const {label,s,dist} of cases){const before=JSON.stringify(s);
  const details=resolveRacePacesForExport(cleanPlanText(s.details),s.sport,null);
  const structure=nolioStructureForSession({details,durationMin:s.durationMin,sport:s.sport,isRest:s.isRest},null);
  try{
   const prepared=prepareCurrentSession({...s,details,structure},refs);
   const segments=prepared.map(t=>{const sportId=mapSport(t.sport,t.title,t.id),normalized=normalizeStructuredWorkoutForNolio(canonicalizeStructuredShape(t.structuredWorkout),refs,sportId,false,false);
     return {sportId,steps:normalized,summary:summarizeStructuredWorkout(normalized)};});
   let faithful=dist!==undefined?segments.length===1&&segments[0].summary.distanceMeters===dist&&segments[0].summary.durationSec===0:label==='explicit_bike'?segments.length===1&&segments[0].sportId===14&&segments[0].summary.durationSec===1200:segments.length===3&&segments.map(s=>s.sportId).join(',')==='19,14,2'&&segments.map(s=>s.summary.distanceMeters).join(',')==='1900,90000,21100';
   compile.push({label,outcome:faithful?'faithful':'mismatch',segments,dist:dist??null});
  }catch(e){if(e instanceof ReferenceError||e instanceof TypeError)throw e;compile.push({label,outcome:'refused',reason:String(e.message)});}
  assert.equal(JSON.stringify(s),before);
 }
 assert.equal(calendar.length,8);assert.equal(compile.length,9);assert.equal(JSON.stringify(blank()),lcwBefore);
 const trace={preflightAllOrNothing:exp.includes('if(prescriptionErrors.length)return new Response(JSON.stringify({sent:0,skipped:0,errors:prescriptionErrors})'),serverAdvisoryOnly:exp.includes('plan à vérifier (non bloquant)'),sourcePageCallsAnchor:S('AITrainingPlanPage').includes('postProcessParsedPlan('),bulkUsesCompiler:S('AIPlanViewer').includes('nolioStructureForSession({ details:'),singleUsesCompiler:S('NolioSessionButton').includes('nolioStructureForSession({ details:')};
 console.log(JSON.stringify({calendar,anchor:{nativeStages,mixedStages,oracleSimple:review(lcw,goal,start),mixedExpected:[...expected(goalB),...expected(tri)],fallbackLCW:fallbackLCW.map(s=>({sport:s.sport,title:s.title,details:s.details,durationMin:s.durationMin})),fallbackTri:fallbackTri.map(s=>({sport:s.sport,title:s.title,details:s.details,durationMin:s.durationMin}))},compile,trace},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
