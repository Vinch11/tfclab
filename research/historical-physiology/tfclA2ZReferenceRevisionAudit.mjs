import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,join,dirname,relative} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const manifest={
  "src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "src/lib/plan/renderIntensities.ts": "c6046378017b422badc5247c6f2b9b68332ae786",
  "src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "src/lib/plan/trainingZonesMirror.ts": "0a2af227a235c6221420017e65902fcd848282a3",
  "src/lib/plan/racePaceText.ts": "51f2fdfc0a5cf887998262e687b8fe93de153cdd",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "src/lib/plan/refreshPlanValues.ts": "ab160cb234fd75ec117cf31855cbac8e68edd1b0",
  "supabase/functions/ai-training-plan/valueCheck.ts": "be4572f56ff9eb0c2631c52372fbc63175dddc8c",
  "src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "src/lib/plan/nolioSessionStructure.ts": "79af0c4991d87bdf24a54726a1833f7844cd2e9d",
  "src/lib/plan/planDeliverySafety.ts": "82d15d90c1f602f620db410c0f9d127607503121",
  "src/lib/plan/planText.ts": "4fe711ee014deba5176c971d90e394f541f8a6ac",
  "supabase/functions/_shared/nolioPrescription.ts": "17e8e865daf16b1d7bf66bb45f025e066f97f941",
  "src/lib/plan/resolveDurationRanges.ts": "f4f9514495cd4a7983e8e5093b9aed81559b97fb",
  "supabase/functions/_shared/trainingZonesDefinition.ts": "7ac2cca8a167a70cacf802de96e5c0cfa69cedf8",
  "integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "supabase/functions/ai-training-plan/jsonPlanHandler.ts": "56827afe2166dcb690459d645efc98780ad03dfd"
};
const root=resolve(process.argv[2]??'.'),src={};
for(const [p,sha] of Object.entries(manifest)){
 const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[p]=b.toString();
}
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z21-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,s)=>{
 const dest=join(tmp,mjs(p));mkdirSync(dirname(dest),{recursive:true});
 const code=stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
   const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?join(dirname(p),spec):null;
   if(!target)throw Error('Unexpected nonlocal import '+spec);
   const targetMjs=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=relative(dirname(p),targetMjs);return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 });
 writeFileSync(dest,code);
};
const load=p=>import(pathToFileURL(join(tmp,mjs(p))));
const traceOnly=new Set(['src/hooks/useAITrainingPlan.ts','src/pages/AITrainingPlanPage.tsx','src/components/AIPlanViewer.tsx','src/lib/plan/planDeliverySafety.ts','integrations/det/DetCoachPanel.tsx','supabase/functions/ai-training-plan/jsonPlanHandler.ts']);
const S=p=>src[p];
try{
for(const p of Object.keys(src)) if(!traceOnly.has(p))write(p,src[p]);
const viewer=S('src/components/AIPlanViewer.tsx'), hook=S('src/hooks/useAITrainingPlan.ts'), page=S('src/pages/AITrainingPlanPage.tsx'), det=S('integrations/det/DetCoachPanel.tsx'), handler=S('supabase/functions/ai-training-plan/jsonPlanHandler.ts'), delivery=S('src/lib/plan/planDeliverySafety.ts');
assert.match(viewer,/enrichWithAbsoluteValues\(session.details \?\? "", targetTable, session.sport as SportKind\)/);
assert.match(viewer,/computePhysioDrift\(plan.physioRefs, currentPhysioRefs\)/);
assert.match(viewer,/refreshPlanAbsoluteValues\(plan, currentPhysioRefs\)/);
assert.match(viewer,/structure: nolioStructureForSession\(\{ details: resolveRacePacesForExport\(s.details/);
assert.match(hook,/parsed.physioRefs = \{/);
assert.match(handler,/const valueChecked = applyValueCheck\(/);
assert.match(det,/run.current\?\.abort\(\);setResult\(null\);setReview\(null\);setError\(null\);setBusy\(false\);setTrialStatus\(null\);setFields\(emptyTimeTrial\(\)\);\s*\},\[revision\]\)/);
assert.match(det,/\{s.details\}/);
assert.match(delivery,/validateRaceCalendar\(plan,resolved\),\.\.\.validateCoachLoadIssues/);
// Evaluate exact DET revision expression without mounting React; no worker invocation.
const expression=page.match(/revision=\{(JSON\.stringify\(\[athleteContext\.data,athleteContext\.diagnostic,buildConfigWithCoachOverrides\(athleteContext\.diagnostic\),coachLimiterOrder,lastCoachOverridesPayload\]\))\}/)?.[1];assert(expression);
write('revision.ts','export function revision(athleteContext,buildConfigWithCoachOverrides,coachLimiterOrder,lastCoachOverridesPayload){return '+expression+';}');
const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:['2026-12-29T12:00:00Z']))}static now(){return RealDate.parse('2026-12-29T12:00:00Z')}};
const {computePhysioDrift,refreshPlanAbsoluteValues}=await load('src/lib/plan/refreshPlanValues.ts');
const {buildTargetTable}=await load('src/lib/plan/targetTable.ts');
const {enrichWithAbsoluteValues}=await load('src/lib/plan/renderIntensities.ts');
const {nolioStructureForSession}=await load('src/lib/plan/nolioSessionStructure.ts');
const {resolveRacePacesForExport}=await load('src/lib/plan/racePaceText.ts');
const {parsePrescription,prescriptionSeconds}=await load('supabase/functions/_shared/nolioPrescription.ts');
const {applyValueCheck}=await load('supabase/functions/ai-training-plan/valueCheck.ts');
const {revision}=await load('revision.ts');
const common={ftp:250,vma:16,css:95,fcMax:185,paceThresholdSecPerKm:null,objective:'Semi-marathon',ambition:'age_group'};
const krit=(sport,crit)=>({critical_metrics:{[sport]:{status:'confirmed',critical:crit,reserve:sport==='running'?200:18000,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]}}});
const transitions={
 ftp:{sport:'bike',old:{...common},next:{...common,ftp:225},texts:['Z5','95% FTP']},
 vma:{sport:'run',old:{...common},next:{...common,vma:14.4},texts:['Z5','90% VMA']},
 css:{sport:'swim',old:{...common},next:{...common,css:105},texts:['CSS','CSS+5s']},
 threshold:{sport:'run',old:{...common,paceThresholdSecPerKm:260,snapshot:{field_sources:{pace_threshold_sec_per_km:{source:'lab'}}}},next:{...common,paceThresholdSecPerKm:300,snapshot:{field_sources:{pace_threshold_sec_per_km:{source:'lab'}}}},texts:['Z5','Z4b']},
 cs:{sport:'run',old:{...common,snapshot:krit('running',14/3.6)},next:{...common,snapshot:krit('running',12.5/3.6)},texts:['Z5','Z4b']},
 cp:{sport:'bike',old:{...common,snapshot:krit('cycling',250)},next:{...common,snapshot:krit('cycling',220)},texts:['Z5','Z4b']},
};
const cases=[];
for(const [transition,t] of Object.entries(transitions))for(const text of t.texts)cases.push({g:'A',transition,t,plain:'20 min '+text,relative:true});
for(const k of ['ftp','vma','css'])for(const text of transitions[k].texts){
 const t=transitions[k];cases.push({g:'B',transition:k,t:{...t,next:{...t.old,[k]:null}},plain:'20 min '+text,relative:true});
 cases.push({g:'C',transition:k,t:{...t,next:t.old},plain:'20 min '+text,relative:true});
}
for(const [k,absolute] of [['ftp','250W'],['vma','4:20/km'],['css','1:35/100m']]){
 cases.push({g:'D',transition:k,t:transitions[k],plain:'20 min ('+absolute+')',relative:false,absolute:true});
 cases.push({g:'D',transition:k,t:transitions[k],plain:'20 min (RPE 6/10)',relative:false,absolute:false});
}
for(const [k,zone] of [['ftp','Z1'],['ftp','Z7'],['vma','Z1']])cases.push({g:'E',transition:k,t:transitions[k],plain:'20 min '+zone,relative:true});
assert.equal(cases.length,33);
const refs=t=>({ftp:t.ftp,vma:t.vma,css:t.css,fcMax:t.fcMax,paceThresholdSecPerKm:t.paceThresholdSecPerKm??null});
const pack=(s,t)=>({weeks:[{weekNumber:1,sessions:[s]}],physioRefs:refs(t)});
const exportLocal=(details,sport,table)=>{
 let err=null,seconds=null,parts=null,nodes=null;
 try{
  parts=nolioStructureForSession({details:resolveRacePacesForExport(details,sport,table),durationMin:20,sport},null);
  if(parts){nodes=parts.flatMap(p=>parsePrescription(p.text));seconds=prescriptionSeconds(nodes);}
 }catch(e){err=e instanceof Error?e.message:String(e)}
 return {parts,nodes,seconds,ok:!err&&seconds===1200,err};
};
const aggregate=()=>({n:0,expectedChange:0,driftVisible:0,needsRegeneration:0,changedWithoutDrift:0,renderMismatchBefore:0,renderMismatchAfter:0,changedSessions:0,afterMismatchNoDrift:0,absoluteLost:0,pedagogyLost:0,structureDosePreserved:0,exportBeforeHasOldText:0,exportBeforeCompiled:0,exportAfterCompiled:0,exportBeforeWrongDose:0,exportAfterWrongDose:0,valueCheckRelativized:0,valueCheckUnresolved:0,valueCheckNoUnresolvedButRenderMismatch:0,candidateHeld:0,candidatePreserved:0,detRevisionChanged:0});
const result={count:cases.length,groups:Object.fromEntries(['A','B','C','D','E','ALL'].map(g=>[g,aggregate()])),transitions:{},examples:[],staticTrace:{viewerRebuild:true,refreshAction:true,valueCheckGenerationOnly:true,deliveryCalendarLoadOnly:true,detRevisionEffectResetsResult:true,detNativeDetailsNotViewer:true,detWorkerExecuted:false}};
const nativeInfo=console.info;console.info=(...a)=>{if(!String(a[0]).includes('snapshot_ready'))nativeInfo(...a)};
for(const c of cases){
 const {t,plain,relative}=c,sport=t.sport;
 const before=buildTargetTable(t.old),now=buildTargetTable(t.next);
 const archived=relative?enrichWithAbsoluteValues(plain,before,sport):plain;
 const expected=relative?enrichWithAbsoluteValues(plain,now,sport):plain;
 const live=enrichWithAbsoluteValues(archived,now,sport);
 const session={weekNumber:1,dayIndex:1,day:'Monday',sport,title:'Séance témoin',details:archived,durationMin:20,isRest:false};
 const plan=pack(session,t.old),prior=JSON.stringify(plan);
 const drift=computePhysioDrift(plan.physioRefs,refs(t.next));
 const refreshed=refreshPlanAbsoluteValues(plan,refs(t.next));
 const refreshedSession=refreshed.plan.weeks[0].sessions[0];
 const liveAfter=enrichWithAbsoluteValues(refreshedSession.details,now,sport);
 const afterDrift=computePhysioDrift(refreshed.plan.physioRefs,refs(t.next));
 const structureSame=refreshedSession.durationMin===session.durationMin&&refreshedSession.sport===session.sport&&refreshedSession.dayIndex===session.dayIndex&&refreshedSession.weekNumber===session.weekNumber;
 const exportBefore=exportLocal(archived,sport,now),exportAfter=exportLocal(refreshedSession.details,sport,now);
 const checked=applyValueCheck([{weeks:[{weekNumber:1,sessions:[session]}]}],now),checkedText=checked.chunks[0].weeks[0].sessions[0].details;
 const checkedRender=enrichWithAbsoluteValues(checkedText,now,sport);
 const missing=c.g==='B';
 // Candidate is a review-only projection. Known relative input is fixture truth,
 // not inferred from arbitrary old text. Preserve archived text, no mutation.
 const candidate={archive:structuredClone(plan),review:missing||relative&&expected!==archived||!!c.absolute,proposedPreview:relative&&!missing?expected:null,reason:missing?'reference missing':relative&&expected!==archived?'archive and current table differ':c.absolute?'absolute autonomous / human confirmation':null};
 const preserved=JSON.stringify(candidate.archive)===prior&&JSON.stringify(plan)===prior;
 assert(preserved);assert(!relative||expected===archived||candidate.review);assert(!missing||candidate.review);assert(!c.absolute||candidate.review);if(c.g==='C'||c.g==='D'&&!c.absolute)assert(!candidate.review);
 assert(relative||candidate.proposedPreview===null);
 const detR=t0=>revision({data:{...refs(t0),gridSnapshot:t0.snapshot??null},diagnostic:{}},()=>({objective:common.objective}),[],null);
 const revisionChanged=detR(t.old)!==detR(t.next);
 for(const key of [c.g,'ALL',c.g+'-'+c.transition]){
  const m=result.groups[key]??(result.transitions[key]??=aggregate());m.n++;
  m.expectedChange+=+(expected!==archived);m.driftVisible+=+(drift.items.length>0);m.needsRegeneration+=+drift.needsRegeneration;m.changedWithoutDrift+=+(expected!==archived&&!drift.items.length);
  m.renderMismatchBefore+=+(live!==expected);m.renderMismatchAfter+=+(liveAfter!==expected);m.changedSessions+=refreshed.changedSessions;m.afterMismatchNoDrift+=+(liveAfter!==expected&&!afterDrift.items.length);
  m.absoluteLost+=+(!!c.absolute&&refreshedSession.details!==archived);m.pedagogyLost+=+(c.g==='D'&&!c.absolute&&refreshedSession.details!==archived);m.structureDosePreserved+=+structureSame;
  m.exportBeforeHasOldText+=+(expected!==archived&&(exportBefore.parts??[]).some(p=>p.text===archived));
  m.exportBeforeCompiled+=+exportBefore.ok;m.exportAfterCompiled+=+exportAfter.ok;
  m.exportBeforeWrongDose+=+(exportBefore.seconds!=null&&exportBefore.seconds!==1200);m.exportAfterWrongDose+=+(exportAfter.seconds!=null&&exportAfter.seconds!==1200);
  m.valueCheckRelativized+=+(checked.relativizedTokens>0);m.valueCheckUnresolved+=+(checked.unresolvedTokens>0||checked.residualAbsoluteTokens>0);m.valueCheckNoUnresolvedButRenderMismatch+=+(checked.unresolvedTokens===0&&checked.residualAbsoluteTokens===0&&checkedRender!==expected);
  m.candidateHeld+=+candidate.review;m.candidatePreserved+=+preserved;m.detRevisionChanged+=+revisionChanged;
 }
 result.examples.push({group:c.g,transition:c.transition,sport,plain,archived,expected,live,after:liveAfter,drift:drift.items.map(x=>x.key),afterDrift:afterDrift.items.map(x=>x.key),refreshChanged:refreshed.changedSessions,exportBefore:{parts:exportBefore.parts,seconds:exportBefore.seconds,err:exportBefore.err},exportAfter:{parts:exportAfter.parts,seconds:exportAfter.seconds,err:exportAfter.err},checkedText,checkedRender,unresolved:checked.unresolvedTokens,residual:checked.residualAbsoluteTokens,relativized:checked.relativizedTokens,review:candidate.review,detRevisionChanged:revisionChanged});
}
console.info=nativeInfo;console.log(JSON.stringify(result,null,2));
}finally{rmSync(tmp,{recursive:true,force:true})}
