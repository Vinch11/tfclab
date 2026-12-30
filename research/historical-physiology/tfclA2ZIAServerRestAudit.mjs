/** R-A2Z-09 — pure synthetic tests of versioned server and client reconciliation. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
 'supabase/functions/ai-training-plan/jsonPlanHandler.ts':'56827afe2166dcb690459d645efc98780ad03dfd',
 'supabase/functions/ai-training-plan/planSchema.ts':'c8f811b48e7b50122a05d15628a2fcad5d4549bb',
 'supabase/functions/ai-training-plan/mergePlanChunks.ts':'320348fdfa37af1a4a2c8ed07cd558789f0f4620',
 'supabase/functions/_shared/raceDayIdentity.ts':'31c90d003b852033038fcdd6b025eb6e8085e2d2',
 'supabase/functions/_shared/sessionQuotaAccounting.ts':'0cc7834c57ffe4afb3d21c0be9bf5bc4fb6fe6c6',
 'supabase/functions/_shared/repairSportingEquivalence.ts':'cccde10fa37f2ecd41bd96fb3246d6486b2a9a49',
 'supabase/functions/ai-training-plan/sportRatioMatrix.ts':'de1329a09e58170adf1ed72ddf2544c71ec3c317',
 'supabase/functions/_shared/catalogueIds.ts':'bc04480ba13cdaf12609831142bef77db6a05a0c',
 'src/lib/plan/planReconciler.ts':'d4d365ad543e26ab1258a9985ae2f953b5dfd01d',
 'src/lib/plan/constraintRules.ts':'12fdc6f491f1ba0b3d2d976a70c7a1a9177ff7b6',
 'src/hooks/useAITrainingPlan.ts':'c00f2cddbc6185f5844c9f31d57f0488aba107ce'
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[path.basename(p,'.ts')]=b.toString();}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z09-'));
function between(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
function write(n,ts){let js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/(\bfrom\s+)(['"])([^'"]+)\2/g,(m,p,q,k)=>{assert(k.endsWith('.ts')||k.endsWith('.mjs'),k);return p+'"./'+path.basename(k).replace(/\.(ts|mjs)$/,'')+'.mjs"'});fs.writeFileSync(path.join(tmp,n+'.mjs'),js);}
const get=n=>import(pathToFileURL(path.join(tmp,n+'.mjs')).href);
try{
 for(const n of ['raceDayIdentity','sessionQuotaAccounting','repairSportingEquivalence','catalogueIds','mergePlanChunks'])write(n,src[n]);
 write('planSchema',between(src.planSchema,'export const DAY_INDEX:', 'export const zSport'));
 write('constraintRules',between(src.constraintRules,'export const WEEK_DAYS:', '/** Sport canonique'));
 write('sportRatioMatrix',src.sportRatioMatrix.slice(src.sportRatioMatrix.indexOf('export function extractLimiterKeywords(')));
 const server=src.jsonPlanHandler;
 write('server',`import {isRaceEventTitle} from './raceDayIdentity.mjs';
 import {effectiveSessionQuota,countQuotaSessions} from './sessionQuotaAccounting.mjs';
 import {extractCatalogIdsFromDump} from './catalogueIds.mjs';
 import {evaluateRepairSportingEquivalence,isCompleteRepairWorkoutMetadata} from './repairSportingEquivalence.mjs';
 import {extractLimiterKeywords} from './sportRatioMatrix.mjs';\n`+
 between(server,'export const TEST_ONLY_ALLOW_LEGACY_REPAIR_CANDIDATES','interface OffsportNearestCandidate')+
 between(server,'function normalizeSport(', 'function rankCandidatesBySport(')+
 between(server,'type ReconcilerRepairCode =', '// LCW SIGNATURE ENFORCEMENT'));
 const client=src.planReconciler;
 write('client',`import {isRaceEventTitle} from './raceDayIdentity.mjs';import {WEEK_DAYS} from './constraintRules.mjs';\n`+
 between(client,'function normalizeDayLabel(', 'function enforceAthleteConstraints(')+
 'export '+between(client,'function enforceMaxSessionsPerDay(', '// ── Accumulation de séances exigeantes'));
 const {applyReconciler}=await get('server'),{enforceMaxSessionsPerDay}=await get('client'),{mergePlanChunks}=await get('mergePlanChunks'),{isRaceEventTitle}=await get('raceDayIdentity');
 const days=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
 const active=(name,day='lundi',key=false)=>({day,title:name,sport:'run',details:'Bloc synthétique',durationMin:30,custom:true,catalogId:null,isKeySession:key,zones:['Z2']});
 const event=(day='lundi')=>({...active('COURSE : SYNTHETIC A',day),durationMin:50});
 const rest=day=>({day,title:'Repos',sport:'rest',details:'',durationMin:0,custom:true,catalogId:null,isKeySession:false,zones:[]});
 function fixture(id){
   let a=[active('Facile A'),active('Facile B')],max=1,min=0,hard=[],weekType='load';
   if(id===2)a=[event(),active('Facile B')];
   if(id===3)a=[active('Clé A','lundi',true),active('Clé B','lundi',true)];
   if([4,5,6].includes(id)){max=2;a=[active('Clé A','lundi',true),active('Clé B','lundi',true),active('Facile C')];}
   if(id===5)min=6;
   if(id===6){min=5;a.push(active('Facile D','mardi'));}
   if(id===7)hard=days.slice(1);
   if(id===8)a=[active('Facile A')];
   if(id===9)hard=['mardi'];
   if(id===10){weekType='race';a=[event(),active('Facile B')];}
   if(id===12){weekType='race';a=[event('dimanche')];}
   let sessions=[...a,...days.filter(d=>!a.some(s=>s.day===d)).map(rest)];
   if(id===11)sessions.push(rest('lundi'));
   const q={min:0,max:10};
   return {id,chunks:[{title:'Synthetic only',weeks:[{weekNumber:1,phase:'base',theme:'Synthetic only',sessions}]}],quotas:{1:{quota:{swim:q,bike:q,run:q,brick:q,strength:q,totalSessions:{min:0,max:10},maxSessionsPerDay:max,minFullRestDays:min},floors:{},weekType,layout:{days:days.map(d=>({dayName:d,isRest:hard.includes(d),slots:[]}))}}},max,min,hard,weekType};
 }
 const sessions=chunks=>chunks[0].weeks[0].sessions;
 const nonRest=chunks=>sessions(chunks).filter(s=>s.sport!=='rest');
 const content=a=>a.map(({day,...s})=>JSON.stringify(s)).sort();
 function inspect(x,d){
   const all=sessions(x),a=nonRest(x),orig=nonRest(d.chunks);
   const mixed=days.filter(day=>all.some(s=>s.day===day&&s.sport==='rest')&&a.some(s=>s.day===day));
   const overload=days.filter(day=>a.filter(s=>s.day===day).length>d.max);
   const hardViolation=d.hard.filter(day=>a.some(s=>s.day===day));
   const resting=days.filter(day=>!a.some(s=>s.day===day)).length;
   const protectedMoved=orig.filter(s=>s.isKeySession||isRaceEventTitle(s)).filter(s=>!a.some(t=>t.title===s.title&&t.day===s.day)).length;
   const moved=orig.filter(s=>a.some(t=>s.title===t.title&&s.day!==t.day)).length;
   const sameContent=JSON.stringify(content(a))===JSON.stringify(content(orig));
   const coverage=days.every(day=>all.some(s=>s.day===day));
   const safe=overload.length===0&&mixed.length===0&&hardViolation.length===0&&resting>=d.min&&protectedMoved===0&&sameContent&&coverage;
   const activeSafe=overload.length===0&&hardViolation.length===0&&resting>=d.min&&protectedMoved===0&&sameContent;
   return {moved,mixed,overload,hardViolation,resting,protectedMoved,sameContent,coverage,safe,activeSafe,active:a.map(s=>({day:s.day,title:s.title}))};
 }
 function serverNative(chunks,quotas){
   const r=applyReconciler(structuredClone(chunks),structuredClone(quotas),[null],[],[], '10K');
   return {chunks:r.chunks,repairs:r.repairs.map(x=>({code:x.code,severity:x.severity})),traces:r.traces};
 }
 function candidate(d,native){
   const initial=inspect(d.chunks,d);
   if(initial.mixed.length)return {state:'review_required',reason:'contradictory_input',prescriptionAllowed:false,proposal:null,nativeRepairs:native.repairs,nativeTraces:native.traces};
   if(d.weekType==='race'||initial.safe)return {state:initial.safe?'preview_only':'review_required',reason:initial.safe?'unchanged':'race_week_conflict',prescriptionAllowed:false,proposal:initial.safe?initial:null,nativeRepairs:native.repairs,nativeTraces:native.traces};
   const sparse=structuredClone(d.chunks);sparse[0].weeks[0].sessions=nonRest(sparse);
   const local=serverNative(sparse,d.quotas);
   const base=local.chunks;const a=nonRest(base);
   base[0].weeks[0].sessions=[...a,...days.filter(day=>!a.some(s=>s.day===day)).map(day=>sessions(d.chunks).find(s=>s.day===day&&s.sport==='rest')??rest(day))];
   const state=inspect(base,d);
   return {state:state.safe?'preview_only':'review_required',reason:state.safe?'consistent_local_copy':'constraint_conflict',prescriptionAllowed:false,proposal:state.safe?state:null,diagnostic:state,nativeRepairs:native.repairs,nativeTraces:native.traces,localRepairs:local.repairs,localTraces:local.traces};
 }
 const repairable=[1,2,4,6,9],unchanged=[8,12],blocked=[3,5,7,10,11];
 const rows=[];
 for(let id=1;id<=12;id++){
   const d=fixture(id),original=JSON.stringify(d),r=serverNative(d.chunks,d.quotas);
   const s=inspect(r.chunks,d);
   const merged=mergePlanChunks(r.chunks,1);
   assert.equal(merged.weeks[0].sessions.length,sessions(r.chunks).length);
   const clientCopy=structuredClone(r.chunks),counters={},logs=[];
   enforceMaxSessionsPerDay(clientCopy,d.max,counters,logs);
   const c=inspect(clientCopy,d);
   let sparse=null;
   if(repairable.includes(id)){const x=structuredClone(d.chunks);x[0].weeks[0].sessions=nonRest(x);const y=serverNative(x,d.quotas);sparse=inspect(y.chunks,d);}
   const p=candidate(d,r);
   const pass=repairable.includes(id)?p.state==='preview_only'&&p.proposal.safe&&p.proposal.moved===1:unchanged.includes(id)?p.state==='preview_only'&&p.proposal.safe&&p.proposal.moved===0:p.state==='review_required'&&p.proposal===null;
   rows.push({id,server:s,serverRepairs:r.repairs,serverTraces:r.traces,mergeRetainedAll:true,client:c,clientCounters:counters,clientLogs:logs,sparse,prototype:p,prototypePass:pass&&!p.prescriptionAllowed,inputUnchanged:original===JSON.stringify(d)});
 }
 const c1=k=>rows.filter(r=>repairable.includes(r.id)&&r[k].safe&&r[k].moved===1).length;
 const c2=k=>rows.filter(r=>unchanged.includes(r.id)&&r[k].safe&&r[k].moved===0).length;
 const summary={cases:rows.length,serverC1:c1('server'),clientC1:c1('client'),serverC2:c2('server'),clientC2:c2('client'),serverRemainingOverload:rows.filter(r=>r.server.overload.length).map(r=>r.id),serverMixed:rows.filter(r=>r.server.mixed.length).map(r=>r.id),clientOverload:rows.filter(r=>r.client.overload.length).map(r=>r.id),clientHardRest:rows.filter(r=>r.client.hardViolation.length).map(r=>r.id),clientRestFloor:rows.filter(r=>r.client.resting<fixture(r.id).min).map(r=>r.id),clientProtectedMoved:rows.filter(r=>r.client.protectedMoved).map(r=>r.id),clientMixed:rows.filter(r=>r.client.mixed.length).map(r=>r.id),serverBlockedRepairs:rows.filter(r=>blocked.includes(r.id)&&r.serverRepairs.length).map(r=>r.id),serverBlockedTraces:rows.filter(r=>blocked.includes(r.id)&&r.serverTraces.length).map(r=>r.id),sparseActiveSafe:rows.filter(r=>r.sparse?.activeSafe).length,metamorphicMoveDifference:rows.filter(r=>r.sparse&&r.sparse.moved!==r.server.moved).map(r=>r.id),candidatePass:rows.filter(r=>r.prototypePass).length,candidatePreview:rows.filter(r=>r.prototype.state==='preview_only').length,candidateReview:rows.filter(r=>r.prototype.state==='review_required').length,unchangedInputs:rows.filter(r=>r.inputUnchanged).length};
 console.log(JSON.stringify({version:'R-A2Z-09',summary,rows},null,2));
 if(summary.candidatePass!==12||summary.unchangedInputs!==12)process.exitCode=2;
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
