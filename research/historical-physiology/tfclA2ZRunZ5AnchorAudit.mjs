import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,join,dirname,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';
const manifest={
  "src/lib/v2/runMLSSPredictor.ts": "9545cfdf44d485eadc1c1236b9ab1662ffd8ccf4",
  "src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "src/lib/plan/renderIntensities.ts": "c6046378017b422badc5247c6f2b9b68332ae786",
  "src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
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
  "src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "src/lib/plan/trainingZonesMirror.ts": "0a2af227a235c6221420017e65902fcd848282a3",
  "src/lib/plan/racePaceText.ts": "51f2fdfc0a5cf887998262e687b8fe93de153cdd",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290"
};
const root=resolve(process.argv[2]??'.'), src={};
for(const [p,sha] of Object.entries(manifest)){
 const b=readFileSync(resolve(root,p));
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
 src[p]=b.toString();
}
const L=(p,a,b)=>src[p].split('\n').slice(a-1,b).join('\n');
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z20-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,s)=>{
 const dest=join(tmp,mjs(p));mkdirSync(dirname(dest),{recursive:true});
 const code=stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
   const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?join(dirname(p),spec):null;
   if(!target)throw Error('Unexpected nonlocal import '+spec);
   const targetMjs=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';
   const rel=relative(dirname(p),targetMjs);return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 });
 writeFileSync(dest,code);
};
const load=p=>import(pathToFileURL(join(tmp,mjs(p))));
const exceptions=new Set(['src/engines/diagnostic/computeDiagnostic.ts','src/engines/plan/planConfigBuilder.ts','src/hooks/useAITrainingPlan.ts','supabase/functions/ai-training-plan/promptHelpers.ts','src/pages/AITrainingPlanPage.tsx','src/lib/diagnostic/athleteDiagnosticInput.ts']);
try{
for(const p of Object.keys(src)) if(!exceptions.has(p))write(p,src[p]);
const nativeInput='src/lib/diagnostic/athleteDiagnosticInput.ts';
assert.match(src[nativeInput],/pace_threshold_sec_per_km: referencePace\(refs.snapshotUsed\)/);
assert.match(src[nativeInput],/paceThresholdSecPerKm: activeSnap.pace_threshold_sec_per_km/);
write('diagnostic.ts','import {predictRunMLSSPctFromVLaCE,crossValidateRunMLSS} from "./src/lib/v2/runMLSSPredictor";\nexport '+L('src/engines/diagnostic/computeDiagnostic.ts',401,455));
write('transport.ts',L('src/engines/plan/planConfigBuilder.ts',36,63)+'\nexport function addGrid(data,gridSnap){'+L('src/pages/AITrainingPlanPage.tsx',1237,1241)+'\nreturn data;}');
const hook='src/hooks/useAITrainingPlan.ts';
write('tableInput.ts','import {buildTargetTable} from "./src/lib/plan/targetTable";\nexport function createTable(athleteData,planConfig){let targetTable; '+L(hook,836,866)+'\nreturn targetTable;}');
write('prompt.ts','export function prompt(data){const lines=[];\n'+L('supabase/functions/ai-training-plan/promptHelpers.ts',2057,2061)+'\nconst vmaKmh=data.vma?Number(data.vma):null;\n'+L('supabase/functions/ai-training-plan/promptHelpers.ts',2121,2139)+'\nreturn lines;}');
const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:['2026-12-29T12:00:00Z']))}static now(){return RealDate.parse('2026-12-29T12:00:00Z')}};
const {computeRunMLSSFromInput}=await load('diagnostic.ts');
const {buildPlanAthleteDataFromDiagnostic,addGrid}=await load('transport.ts');
const {createTable}=await load('tableInput.ts');
const {prompt}=await load('prompt.ts');
const {referencePace}=await load('src/lib/criticalMetrics.ts');
const {anchoredRunGrid,runGridPaces}=await load('src/lib/zones/anchoredZoneGrid.ts');
const {enrichWithAbsoluteValues}=await load('src/lib/plan/renderIntensities.ts');
const {formatTargetTableBlock}=await load('src/lib/plan/targetTable.ts');
const {ZONE_GRID_MODE}=await load('src/lib/zones/zoneGridConfig.ts');
assert.equal(ZONE_GRID_MODE,'anchored');
const cases=[];
for(const vla of [.25,.55,.80])for(const ce of [180,200,230])for(const ambition of ['finisher','age_group','elite'])cases.push({g:'P',vma:16,vla,ce,ambition});
for(const origin of ['lab','test_20min','watch','calculator','entered','track_day_cs',null])for(const pace of [225,260,300])for(const ambition of ['finisher','elite'])cases.push({g:'O',vma:16,origin,pace,ambition});
for(const cs of ['confirmed','estimate'])for(const origin of ['track_day_cs','lab'])for(const pace of [225,300])cases.push({g:'C',vma:16,cs,origin,pace,ambition:'age_group'});
for(const q of [{vma:16},{vma:null},{vma:null,pace:260,origin:'lab'},{vma:16,vla:.55}])cases.push({g:'N',ambition:'age_group',...q});
assert.equal(cases.length,81);
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const gap=(s,range)=>range?Math.max(range[0]-s,s-range[1],0):null;
const session='3 × 8 min Z5';
const newMetrics=()=>({n:0,announced:0,observed:0,falseTerrain:0,predicted:0,outside:0,noTable:0,maxGap:0,tableZ5:0,renderMatches:0,renderMissing:0,noTableUnchanged:0,proxyNotAnnounced:0,discardedTrackDay:0,candidateConflicts:0,candidateHeld:0,candidatePreserved:0,candidateNoDirection:0,candidateNativeUnchanged:0,anchorMatched:0});
const result={count:cases.length,groups:Object.fromEntries(['P','O','C','N','ALL'].map(g=>[g,newMetrics()])),origins:{},predictionByAmbition:{},examples:[],gridSources:{},notes:{}};
const project=({nativeData,stored,range,source,renderOK,announced,gapValue})=>{
 const conflicts=[];
 if(announced!=null&&gapValue!==0)conflicts.push('Repère annoncé hors Z5 ou plage indisponible');
 if(stored.pace_threshold_sec_per_km!=null&&range&&gap(Math.round(stored.pace_threshold_sec_per_km),range)>0)conflicts.push('Allure enregistrée hors Z5');
 if(!range||!renderOK)conflicts.push('Z5 non rendue de façon vérifiable');
 const hold=conflicts.length>0;
 return {
  // only this sentence would be eligible for a hypothetical prompt; no actual integration.
  prompt:hold?'CAP : suspendre l’usage prescriptif de Z5 jusqu’à revue coach; autres intensités selon contrat relatif.':'CAP : utiliser uniquement les labels relatifs de la table native. Z5 selon ancre de grille '+source+'; ne pas en déduire une mesure MLSS.',
  localReview:{stored:structuredClone(stored),data:structuredClone(nativeData),range,source,conflicts,hold}
 };
};
const logs=console.warn;const nativeLog=console.log;const nativeInfo=console.info;console.info=(...a)=>{if(!String(a[0]).includes('snapshot_ready'))nativeLog(...a)};let unknown=0;console.warn=(...a)=>{if(String(a[0]).includes('unknown_objective'))unknown++;else logs(...a)};
for(const c of cases){
 const stored={vma:c.vma,pace_threshold_sec_per_km:c.pace??null,field_sources:c.origin?{pace_threshold_sec_per_km:{source:c.origin}}:null,critical_metrics:c.cs?{running:{status:c.cs,critical:14/3.6,reserve:200,latestEffortDate:'2026-12-15',savedAt:'2026-12-15',efforts:[],warnings:[]}}:null};
 // Native referencePace is the preceding input selection (no personal/history lookup).
 const raw={sportFocus:'run',vma:c.vma,vlamaxRun:c.vla??null,runEconomyScore:c.ce??null,paceThresholdSecPerKm:referencePace(stored),ftp:null,css:null,vo2max:null,weightKg:null};
 const diag=computeRunMLSSFromInput(raw);
 const data=addGrid(buildPlanAthleteDataFromDiagnostic({_rawInput:raw,runMLSS:diag,effectifs:{vlamax:{value:null},tte:{tte_min:null}}}),stored);
 const config={objective:process.argv[3]==='canonical-sensitivity'?'Semi-marathon':'semi_marathon',ambition:c.ambition};
 const nativePrompt=prompt(data).join('\n');
 const table=createTable(data,config);
 const nativeTableText=formatTargetTableBlock(table);
 const rendered=enrichWithAbsoluteValues(session,table,'run');
 const actual=table.runPacesSecPerKm.Z5??null;
 // Exact snapshot merge for anchored grid in buildTargetTable (line 215-216).
 const anchor=anchoredRunGrid({...data.gridSnapshot,ftp:null,vma:data.vma,pace_threshold_sec_per_km:data.paceThresholdSecPerKm??data.gridSnapshot?.pace_threshold_sec_per_km??null,fc_max:null,fc_repos:null,vo2max:null,vlamax:null,weight_kg:null},{ambition:c.ambition});
 const source=anchor?.source??'none';
 const anchorMatched=JSON.stringify(anchor?runGridPaces(anchor).Z5:null)===JSON.stringify(actual);
 assert(anchorMatched);
 const observed=nativePrompt.includes('test de terrain observé');
 const predicted=nativePrompt.includes('repère de calibration Z5');
 const announced=observed?Math.round(data.paceThresholdSecPerKm):predicted?Math.round(3600/(data.vma*data.runMLSSEffectivePct/100)):null;
 // Confirm captured announcement matches verbatim formatted value, including native rounding.
 if(announced!=null){const p=observed?data.paceThresholdSecPerKm:3600/(data.vma*data.runMLSSEffectivePct/100);const txt=Math.floor(p/60)+"'"+String(Math.round(p%60)).padStart(2,'0')+'"/km';assert(nativePrompt.includes(txt),JSON.stringify({c,txt,nativePrompt,p}));}
 const gapValue=announced==null?null:gap(announced,actual);
 const renderOK=actual?rendered.includes(fmt(actual[0])+'-'+fmt(actual[1])+'/km'):rendered===session;
 const old=JSON.stringify([table,nativeTableText,rendered,data]);
 const candidate=project({nativeData:data,stored,range:actual,source,renderOK,announced,gapValue});
 const same=old===JSON.stringify([table,nativeTableText,enrichWithAbsoluteValues(session,table,'run'),data]);
 const qualified=c.origin==='test_20min';
 const falseTerrain=observed&&!qualified;
 const preserved=JSON.stringify(candidate.localReview.stored)===JSON.stringify(stored)&&JSON.stringify(candidate.localReview.data)===JSON.stringify(data);
 const noDirection=!/test de terrain observé|calibration Z5|RMSE|Modèle C|\d+:\d+\/km/.test(candidate.prompt);
 assert(same&&preserved&&noDirection);
 assert(!actual||renderOK||candidate.localReview.hold);
 assert(announced==null||gapValue===0||candidate.localReview.hold);
 assert(actual||candidate.localReview.hold);
 for(const key of [c.g,'ALL']){
 const m=result.groups[key];m.n++;m.announced+=+(announced!=null);m.observed+=+observed;m.falseTerrain+=+falseTerrain;m.predicted+=+predicted;m.outside+=+(gapValue>0);m.noTable+=+(announced!=null&&!actual);m.maxGap=Math.max(m.maxGap,gapValue??0);m.tableZ5+=+!!actual;m.renderMatches+=+(!!actual&&renderOK);m.renderMissing+=+(!!actual&&!renderOK);m.noTableUnchanged+=+(!actual&&renderOK);m.proxyNotAnnounced+=+(diag?.effectivePct!=null&&announced==null);m.discardedTrackDay+=+(c.origin==='track_day_cs'&&raw.paceThresholdSecPerKm==null);m.candidateConflicts+=+!!candidate.localReview.conflicts.length;m.candidateHeld+=+candidate.localReview.hold;m.candidatePreserved+=+preserved;m.candidateNoDirection+=+noDirection;m.candidateNativeUnchanged+=+same;m.anchorMatched+=+anchorMatched;
 }
 result.gridSources[source]=(result.gridSources[source]??0)+1;
 const o=c.origin??'absent';if(c.g==='O'||c.g==='C'){const m=result.origins[o]??={n:0,observed:0,falseTerrain:0,outside:0,held:0};m.n++;m.observed+=+observed;m.falseTerrain+=+falseTerrain;m.outside+=+(gapValue>0);m.held+=+candidate.localReview.hold}
 if(c.g==='P'){const m=result.predictionByAmbition[c.ambition]??={announced:[],ranges:[],gaps:[]};m.announced.push(announced);m.ranges.push(actual);m.gaps.push(gapValue);}
 if((c.g==='P'&&c.vla===.8&&c.ce===230)||(c.g==='O'&&c.pace===225&&c.ambition==='finisher')||(c.g==='C'&&c.cs==='confirmed')||c.g==='N')result.examples.push({case:c,diagnosticPace:raw.paceThresholdSecPerKm,source,announced,actual,rendered,gapValue,hold:candidate.localReview.hold});
}
console.warn=logs;console.info=nativeInfo;result.notes.unknownObjectiveWarnings=unknown;result.notes.objective=process.argv[3]==='canonical-sensitivity'?'Semi-marathon (post-hoc sensitivity only)':'semi_marathon (registered token; native mapper falls back to run_route)';
for(const [k,v] of Object.entries(result.predictionByAmbition)){result.predictionByAmbition[k]={predictedMin:Math.min(...v.announced),predictedMax:Math.max(...v.announced),differentPredictions:new Set(v.announced).size,differentZ5:new Set(v.ranges.map(JSON.stringify)).size,range:v.ranges[0],maxGap:Math.max(...v.gaps)};}
console.log(JSON.stringify(result,null,2));
}finally{rmSync(tmp,{recursive:true,force:true})}
