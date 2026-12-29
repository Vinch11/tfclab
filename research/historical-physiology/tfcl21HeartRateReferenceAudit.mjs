/** R34 discipline-specific HR reference and native zone reinterpretation, synthetic local QA only. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "stable/supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "branch/supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "stable/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "branch/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "stable/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "branch/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "stable/integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "branch/integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "stable/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "branch/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "branch/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "stable/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "branch/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "stable/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "branch/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "stable/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "branch/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "stable/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "branch/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "stable/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "branch/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "branch/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "branch/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "branch/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "branch/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "branch/src/lib/zones/thresholdOrigin.ts": "1c805f9888b0e11c3dd205c075cbd19e40c54b08",
  "stable/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "branch/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "stable/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "branch/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "stable/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "branch/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "stable/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "branch/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "stable/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "branch/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "stable/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "branch/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "branch/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "branch/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "stable/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "branch/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "stable/supabase/functions/ai-training-plan/valueCheck.ts": "be4572f56ff9eb0c2631c52372fbc63175dddc8c",
  "branch/supabase/functions/ai-training-plan/valueCheck.ts": "be4572f56ff9eb0c2631c52372fbc63175dddc8c",
  "stable/supabase/functions/_shared/trainingZonesDefinition.ts": "7ac2cca8a167a70cacf802de96e5c0cfa69cedf8",
  "branch/supabase/functions/_shared/trainingZonesDefinition.ts": "7ac2cca8a167a70cacf802de96e5c0cfa69cedf8",
  "stable/supabase/functions/ai-training-plan/index.ts": "5b1c61326f31ab6afd079d005a747a7f74349a74",
  "branch/supabase/functions/ai-training-plan/index.ts": "5b1c61326f31ab6afd079d005a747a7f74349a74",
  "stable/supabase/functions/ai-training-plan/jsonPlanHandler.ts": "56827afe2166dcb690459d645efc98780ad03dfd",
  "branch/supabase/functions/ai-training-plan/jsonPlanHandler.ts": "56827afe2166dcb690459d645efc98780ad03dfd"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=p=>src['stable/'+p],B=p=>src['branch/'+p];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z34-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,ts)=>{const dest=path.join(tmp,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
 const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
 if(!target)throw Error('Nonlocal import '+spec);
 const dest=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=path.relative(path.dirname(p),dest);
 return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 }));};
const get=p=>import(pathToFileURL(path.join(tmp,mjs(p))).href);
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const side=process.argv[3]??'stable';assert.ok(['stable','branch'].includes(side));
const read=p=>src[side+'/'+p];
const tablePath='src/lib/plan/targetTable.ts',zonesPath='src/lib/zones/deriveTrainingZones.ts',gridPath='src/lib/zones/anchoredZoneGrid.ts';
const promptPath='supabase/functions/ai-training-plan/promptHelpers.ts',valuePath='supabase/functions/ai-training-plan/valueCheck.ts';
try{
 const nativeModules=[tablePath,zonesPath,gridPath,'src/lib/v2/fatmaxTFCL.ts','src/lib/trainingZonesDefinition.ts','src/lib/zones/zoneMapping.ts','src/lib/raceSimulation/raceBikePower.ts','src/lib/deriveRaceTargets.ts','src/lib/raceAnalysis.ts','src/lib/normalizeObjectiveKey.ts','src/lib/criticalMetrics.ts','src/lib/criticalEfforts.ts','src/lib/zones/thresholdOrigin.ts','src/lib/zones/thresholdPaceLevels.ts','src/lib/zones/vo2maxCoherence.ts','src/lib/zones/zoneGridConfig.ts','src/lib/v2/maderMetabolicModel.ts','src/lib/v2/scenarioEngine.ts','src/lib/v2/runningEconomyModel.ts','src/lib/nolioV2Records.ts','supabase/functions/_shared/raceBikePower.ts','supabase/functions/_shared/racePowerCap.ts','supabase/functions/_shared/trainingZonesDefinition.ts',valuePath];
 for(const p of nativeModules)write(p,read(p)+(p===valuePath?'\nexport {checkSessionText};':''));
 assert.match(read('src/hooks/useAITrainingPlan.ts'),/fcRest: athleteData\.gridSnapshot\?\.fc_repos \?\? null/);
 assert.match(read('src/hooks/useAITrainingPlan.ts'),/_targetTable: targetTable/);
 assert.match(read('src/pages/AITrainingPlanPage.tsx'),/data\.fcMax = refs\.fcMax/);
 assert.match(read('supabase/functions/ai-training-plan/index.ts'),/buildCanonicalRaceCard\(athleteData, planConfig\)/);
 assert.match(read('supabase/functions/ai-training-plan/jsonPlanHandler.ts'),/applyValueCheck\(\s*[\s\S]{0,400}?planConfig\?\._targetTable \?\? null/);
 assert.ok(!read(tablePath).includes('fcThreshold:'));
 assert.match(read('src/lib/validationSchemas.ts'),/fc_repos: intOptional\(30, 90\)/);
 assert.match(read('src/lib/validationSchemas.ts'),/fc_max: intOptional\(100, 250\)/);
 write('prompt.ts','export function hrCard(data){const parts=[];'+slice(read(promptPath),'  // ─── HR seuil ───','  parts.push(``);\n  parts.push(`→ **CHECKLIST')+'return parts;}');
 const {buildTargetTable}=await get(tablePath),{deriveTrainingZones}=await get(zonesPath),{anchoredBikeGrid,anchoredRunGrid,gridHeartRates}=await get(gridPath),{hrCard}=await get('prompt.ts'),{checkSessionText}=await get(valuePath);
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const diff=(a,b)=>a&&b?[a[0]-b[0],a[1]-b[1]]:null;
 const specs=[[250,16,270,180,55],[200,14,310,170,50],[300,18,240,190,60],[160,12,370,160,50],[280,17,260,200,65],[230,15,295,185,45]];
 const mk=([ftp,vma,paceThresholdSecPerKm,fcMax,fcRest])=>({ftp,vma,paceThresholdSecPerKm,fcMax,fcRest,ambition:'age_group'});
 const grids=x=>{const s={ftp:x.ftp,vma:x.vma,pace_threshold_sec_per_km:x.paceThresholdSecPerKm,fc_max:x.fcMax,fc_repos:x.fcRest},o={ambition:x.ambition};return Object.fromEntries([['bike',anchoredBikeGrid(s,o)],['run',anchoredRunGrid(s,o)]].map(([sport,g])=>[sport,g?gridHeartRates(g):null]));};
 function projection(x,gs){
  // Model outputs only; not a new computation or authorization.
  const changed=x.fcMax&&x.fcRest!=null&&Object.values(gs).filter(Boolean).some(g=>g.Z1&&Math.abs(g.Z1[0]-x.fcRest)>1);
  return {bySport:Object.fromEntries(Object.entries(gs).map(([k,g])=>[k,x.fcMax&&g&&Object.keys(g).length?{modelZones:g,zones:changed?null:g,kind:'model_estimate',rest:changed?'clamped_review':x.fcRest==null?'default_estimate':'provided'}:null])),status:!x.fcMax?'no_max':changed?'rest_clamped_review':x.fcRest==null?'rest_default_estimate':'model_estimate',canonical:'single labelled model projection only; no independent canonical numbers'};
 }
 const A=[],D=[];
 for(const [i,spec] of specs.entries()){
  const x=mk(spec),gs=grids(x);
  assert.ok(gs.bike&&gs.run);
  for(const [objective,preferred] of [['im','bike'],['10k','run']]){
   const t=buildTargetTable({...x,objective}),p=projection(x,gs),card=hrCard(x);
   const canonical=card.join('\n').match(/Z2 endurance : (\d+)-(\d+) bpm/).slice(1).map(Number);
   const measures=Object.fromEntries(['bike','run'].map(sport=>[sport,Object.fromEntries(['Z2','Z4a','Z4b'].map(z=>[z,{native:t.fcZonesBpm[z],expected:gs[sport][z],delta:diff(t.fcZonesBpm[z],gs[sport][z])}]))]));
   const native=t.fcZonesBpm.Z2;
   assert.equal(eq(t.fcZonesBpm,gs[preferred]),true);
   assert.ok(eq(p.bySport.bike.modelZones,gs.bike)&&eq(p.bySport.run.modelZones,gs.run));
   A.push({caseId:'A'+(i+1),objective,preferred,hrSource:t.meta.zoneSource.hr,primaryExact:eq(t.fcZonesBpm,gs[preferred]),differentGrids:!eq(gs.bike,gs.run),singleUnlabelled:!('fcZonesBySport' in t),measures,canonical,native,canonicalDelta:diff(canonical,native),canonicalExact:eq(canonical,native),canonicalOverlap:Math.max(canonical[0],native[0])<=Math.min(canonical[1],native[1]),candidate:p.status});
   if(objective==='im')for(const sport of ['bike','run'])for(const z of ['Z2','Z4a','Z4b','Z5']){
    const [lo,hi]=gs[sport][z],mid=Math.round((lo+hi)/2);
    if(!(lo<mid&&mid<hi)){D.push({caseId:'A'+(i+1),sport,z,lo,hi,mid,excluded:true});continue;}
    const r=checkSessionText('FC '+mid+' bpm',{sport},t);
    const candidates=Object.entries(p.bySport[sport].zones??{}).filter(([,b])=>b[0]<mid&&mid<b[1]).map(([k])=>k);
    const c=candidates.length===1?candidates[0]:null;
    assert.equal(c,p.status==='rest_clamped_review'?null:z);
    D.push({caseId:'A'+(i+1),sport,z,lo,hi,mid,out:r.text,nativeExact:r.text==='FC '+z,relativized:r.relativized,unresolved:r.unresolved,candidate:c});
   }
  }
 }
 const bspec=[['B1',[250,null,null,180,55],'10k','model_estimate'],['B2',[null,16,270,180,55],'im','model_estimate'],['B3',[250,16,270,null,55],'im','no_max'],['B4',[250,16,270,180,null],'im','rest_default_estimate'],['B5',[250,16,270,100,90],'im','rest_clamped_review'],['B6',[250,16,270,180,40],'im','rest_clamped_review']];
 const B=bspec.map(([caseId,spec,objective,expect])=>{const x=mk(spec),gs=grids(x),t=buildTargetTable({...x,objective}),p=projection(x,gs);assert.equal(p.status,expect);return {caseId,objective,fcMax:x.fcMax,fcRest:x.fcRest,tableZ1:t.fcZonesBpm.Z1??null,tableZ2:t.fcZonesBpm.Z2??null,source:t.meta.zoneSource.hr,bikeZ1:gs.bike?.Z1??null,runZ1:gs.run?.Z1??null,card:hrCard(x),candidate:p.status,candidateSports:Object.fromEntries(Object.entries(p.bySport).map(([k,v])=>[k,!!v?.zones]))};});
 const cspec=[['C1',180,55,160],['C2',180,55,null],['C3',180,55,190],['C4',180,70,65],['C5',180,55,175],['C6',100,30,98]];
 const C=cspec.map(([caseId,fcMax,fcRest,fcThreshold])=>{
  const r=deriveTrainingZones({sport:'run',vma:16,paceThresholdSecPerKm:270,fcMax,fcRest,fcThreshold});assert.equal(r.source,'derived');
  const label=r.anchors.find(s=>s.includes('FC seuil ≈'));assert.ok(label);
  const reported=Number(label.match(/FC seuil ≈ (\d+) bpm/)[1]);
  const measured=label.includes('— mesurée'),valid=fcThreshold==null||fcRest<fcThreshold&&fcThreshold<fcMax;
  const bounds=r.zones.flatMap(z=>z.fcMaxPct?[z.fcMaxPct]:[]);
  const bounded=bounds.every(b=>Number.isFinite(b.min)&&Number.isFinite(b.max)&&b.min<=b.max&&b.max<=100);
  const status=fcThreshold==null?'estimated':!valid?'conflict_review':Math.abs(reported-fcThreshold)>1?'clamped_review':!bounded?'bounds_review':'provided_compatible';
  const expected={C1:'provided_compatible',C2:'estimated',C3:'conflict_review',C4:'conflict_review',C5:'provided_compatible',C6:'provided_compatible'}[caseId];
  // C5/C6 are compatible anchors; if native zone bounds exceed 100 they are separately blocked.
  assert.ok(status===expected||(expected==='provided_compatible'&&status==='bounds_review'));
  return {caseId,fcMax,fcRest,fcThreshold,reported,measured,valid,bounded,maxPct:Math.max(...bounds.map(b=>b.max)),label,candidate:status};
 });
 const ctrlTable=buildTargetTable({...mk(specs[0]),objective:'im'});
 const controls={cadence:checkSessionText('cadence 180 bpm',{sport:'run'},ctrlTable),noMax:checkSessionText('FC 140 bpm',{sport:'run'},{...ctrlTable,fcMax:null,fcZonesBpm:{}})};
 console.log(JSON.stringify({A,B,C,D,controls},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
