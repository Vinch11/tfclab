/** R33 CSS provenance and native reference contract, synthetic local QA only. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/src/pages/SwimPoolDayPage.tsx": "25062dd769b74ed14d61871a307329f73dc74630",
  "stable/src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "branch/src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "branch/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "branch/src/pages/SwimPoolDayPage.tsx": "25062dd769b74ed14d61871a307329f73dc74630",
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "branch/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "stable/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "stable/src/hooks/useCloudData.ts": "45e8a424aafdd05e8fa7e2670bd4dac8d1192574",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/lib/validationSchemas.ts": "433be665f03c9dc2a0e54d36c1e15c357c7ab763",
  "branch/src/hooks/useCloudData.ts": "9108f2b03b26e8bd34b59694b7e1734f47af32ae",
  "stable/src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "stable/supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "stable/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "branch/src/components/SnapshotManager.tsx": "892cecd8c487cd93f46dc9d16578a1c237b08a8b",
  "branch/src/lib/plan/targetTable.ts": "d91329fb624b974b6af53c0ddfb9d613247635d8",
  "branch/supabase/functions/ai-training-plan/promptHelpers.ts": "bf9d25f071690bffe238a48d3325337a4d510607",
  "stable/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "stable/integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "branch/integrations/det/DetCoachPanel.tsx": "1ad2c97730929d85ef096c2d6eee6bd5ae478ee2",
  "stable/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "branch/src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "branch/src/hooks/useAITrainingPlan.ts": "c00f2cddbc6185f5844c9f31d57f0488aba107ce",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "stable/src/lib/trainingZonesDefinition.ts": "06ba3391b0ba9a8289751a573cabe5a5309a8466",
  "stable/src/lib/zones/zoneMapping.ts": "f590cf4c903fc54a2815eb633a94cf0cfc32bd03",
  "stable/src/lib/raceSimulation/raceBikePower.ts": "c71058b9f786e2ca153ee23e357bb6f0c5791da6",
  "stable/src/lib/deriveRaceTargets.ts": "17080faff22f67a29cee13152a20f072b1c3675d",
  "stable/src/lib/raceAnalysis.ts": "00e7624fa7f4c0ed32f287dca81065d21444a584",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "stable/src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "stable/src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "stable/src/lib/zones/zoneGridConfig.ts": "732d6a1d3d8c4603282eef0aa4275e0dc21f7293",
  "stable/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "stable/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "stable/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/supabase/functions/_shared/raceBikePower.ts": "8c51bb41eca4de3af33cd957391c169480415650",
  "stable/supabase/functions/_shared/racePowerCap.ts": "81d55d66aacbb69e6bbfe19911111cb7941b67e1",
  "stable/src/lib/snapshotTestDays.ts": "a4ef84efcb86c43534e12c63ecec5e8e8d96e386"
};
const root=path.resolve(process.argv[2]??'.'),src={};
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const S=p=>src['stable/'+p],B=p=>src['branch/'+p];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z33-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,ts)=>{const dest=path.join(tmp,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
 const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
 if(!target)throw Error('Nonlocal import '+spec);
 const dest=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=path.relative(path.dirname(p),dest);
 return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 }));};
const get=p=>import(pathToFileURL(path.join(tmp,mjs(p))).href);
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const pPool='src/pages/SwimPoolDayPage.tsx',pDay='src/lib/diagnostic/daySnapshot.ts',pRefs='src/lib/effectiveRefs.ts',pTable='src/lib/plan/targetTable.ts',pPrompt='supabase/functions/ai-training-plan/promptHelpers.ts',pBuilder='src/engines/plan/planConfigBuilder.ts',pZones='src/lib/zones/deriveTrainingZones.ts';
try{
 const nativeModules=['src/lib/referenceSnapshot.ts',pDay,pRefs,pTable,pZones,'src/lib/v2/fatmaxTFCL.ts','src/lib/trainingZonesDefinition.ts','src/lib/zones/zoneMapping.ts','src/lib/raceSimulation/raceBikePower.ts','src/lib/deriveRaceTargets.ts','src/lib/raceAnalysis.ts','src/lib/normalizeObjectiveKey.ts','src/lib/criticalMetrics.ts','src/lib/criticalEfforts.ts','src/lib/zones/anchoredZoneGrid.ts','src/lib/zones/thresholdOrigin.ts','src/lib/zones/thresholdPaceLevels.ts','src/lib/zones/vo2maxCoherence.ts','src/lib/zones/zoneGridConfig.ts','src/lib/v2/maderMetabolicModel.ts','src/lib/v2/scenarioEngine.ts','src/lib/v2/runningEconomyModel.ts','src/lib/nolioV2Records.ts','supabase/functions/_shared/raceBikePower.ts','supabase/functions/_shared/racePowerCap.ts'];
 for(const p of nativeModules)write(p,p===pRefs?slice(S(p),"import type","/**\n * Calcule FTP/kg"):S(p));
 for(const p of [pPool,pDay,pRefs,pTable,pZones,pPrompt,pBuilder,'src/hooks/useAITrainingPlan.ts','src/lib/referenceSnapshot.ts','src/lib/validationSchemas.ts','integrations/det/DetCoachPanel.tsx','src/pages/AITrainingPlanPage.tsx'])assert.equal(S(p),B(p),p);
 assert.match(S('src/lib/validationSchemas.ts'),/css: numericOptional\(50, 200\)/);
 for(const side of ['stable/','branch/']){
  assert.match(src[side+'src/lib/diagnostic/athleteDiagnosticInput.ts'],/css: refs\.css,/);
  assert.match(src[side+'src/lib/diagnostic/dashboardAnalysis.ts'],/css: snapshot\.css \?\? null,/);
  assert.match(src[side+'src/lib/diagnostic/dashboardAnalysis.ts'],/css: effectiveRefs\.css,/);
  assert.match(src[side+'src/hooks/useCloudData.ts'],/snapshotSchema\.partial\(\)\.safeParse\(cleanUpdates\)/);
  assert.match(src[side+'src/components/SnapshotManager.tsx'],/css: parseNum\(formData\.css\),/);
  assert.match(src[side+'src/components/SnapshotManager.tsx'],/withLabExtras\(criticalEnvelope\(raw\)/);
 }
 assert.match(S(pPool),/critical_metrics: \{ poolDay: \{ poolMetres: Number\(poolLen\), t200: num\(t200\), t400: num\(t400\) \} \}/);
 assert.match(S(pPool),/disabled=\{!canCreate\}/);
 assert.match(S('src/hooks/useAITrainingPlan.ts'),/css: athleteData\.css \?\? null,/);
 assert.match(S('integrations/det/DetCoachPanel.tsx'),/client\.runDet\(\{action:'generate',input\}/);
 const pool=S(pPool);
 write('pool.ts',slice(pool,'const num =','export default function')+'\nexport function calculate(t400,t200,poolLen,t25="",t50="",t100=""){ const currentAthlete=true;const calc=(()=>{'+slice(pool,'    const v25 =','  }, [t25, t50')+'})();'+slice(pool,'  const canCreate =','  const handleCreate')+'return {calc,canCreate,pace:fmtPace(calc.cssPer100),raw:{poolMetres:Number(poolLen),t200:num(t200),t400:num(t400)}};}');
 write('transport.ts',slice(S(pBuilder),'export function buildPlanAthleteDataFromDiagnostic','// ═════════'));
 const prompt=S(pPrompt);
 write('prompt.ts',slice(prompt,'function fmtCssPaceCanonical','export function buildCanonicalRaceCard')+'\nexport function swimCard(data,bikeRaceObjective){const parts=[];'+slice(prompt,'  const objLForSwim =','  // ─── HR seuil')+'return parts;}');
 const day=S('src/lib/snapshotTestDays.ts');
 write('manual.ts','import {criticalEnvelope} from "./src/lib/criticalMetrics.mjs";\n'+slice(day,'const obj =','/** VO₂max affichée')+slice(day,'type Form =','export function paceToSec')+day.slice(day.indexOf('export function withLabExtras'))+'\n'+slice(S('src/components/SnapshotManager.tsx'),'  const parseNum =','  const blockIfInvalid')+'\nexport function manualCss(formData,raw){return {css:parseNum(formData.css),critical_metrics:withLabExtras(criticalEnvelope(raw),formData)};}');
 const {calculate}=await get('pool.ts'),{saveDaySnapshot,testDateOf}=await get(pDay),{getEffectiveRefs}=await get(pRefs),{buildTargetTable}=await get(pTable),{deriveTrainingZones}=await get(pZones),{buildPlanAthleteDataFromDiagnostic}=await get('transport.ts'),{swimCard}=await get('prompt.ts'),{manualCss}=await get('manual.ts');
 const asOf='2026-12-29',id='synthetic';
 const valid=(r)=>r.calc.cssPer100>=50&&r.calc.cssPer100<=200&&r.raw.t400>2*r.raw.t200&&r.raw.t200>0;
 const aRows=[['A1',340,160,25,true],['A2',320,148,25,true],['A3',460.4,221,25,true],['A4',380,180,50,true],['A5',300,160,25,false],['A6',230,120,25,false],['A7',320,160,25,false],['A8',200,210,25,false],['A9',340,0,25,false],['A10',240,220,25,false],['A11',680,230,25,false],['A12',520,240,25,true]];
 const A=aRows.map(([caseId,t400,t200,length,expected])=>{
  const r=calculate(String(t400),String(t200),String(length)),oracle=t400>t200&&t200>0?(t400-t200)/2:0;
  assert.ok(Math.abs(r.calc.cssPer100-oracle)<1e-8,caseId);
  assert.equal(valid(r),expected,caseId);
  const paceCorrect=r.pace==='—'||/^\d+:[0-5]\d$/.test(r.pace);const rounded=Math.round(r.calc.cssPer100);const reviewPace=r.calc.cssPer100>0?Math.floor(rounded/60)+':'+String(rounded%60).padStart(2,'0'):'—';assert.ok(reviewPace==='—'||/^\d+:[0-5]\d$/.test(reviewPace));
  return {caseId,t400,t200,length,css:r.calc.cssPer100,pace:r.pace,paceCorrect,reviewPace,canCreate:r.canCreate,domain:r.calc.cssPer100>=50&&r.calc.cssPer100<=200,positiveReserve:t400>2*t200,candidate:valid(r),expected};
 });
 const makePool=(date,t400=340,t200=160,length=25,explicitDate=null)=>{
  const r=calculate(String(t400),String(t200),String(length));
  return {athlete_id:id,date,source:'swim_pool_day',css:r.calc.cssPer100,critical_metrics:{poolDay:r.raw},...(explicitDate?{field_sources:{css:{source:'swim_pool_day',testDate:explicitDate}}}:{})};
 };
 const bike=date=>({athlete_id:id,date,source:'bike_track_day',ftp:250});
 const saved=(r,idx='old')=>({...r,id:idx});
 const scenarios=[
 ['B1',[],makePool(asOf),'new',{},asOf,90,'tested'],
 ['B2',[saved(bike('2026-12-20'))],makePool(asOf),'complete',{},asOf,90,'tested'],
 ['B3',[saved(makePool('2026-12-20'))],bike(asOf),'new',{},'2026-12-20',90,'tested'],
 ['B4',[saved(makePool('2026-12-20',340,160,25,'2026-12-19'))],bike(asOf),'new',{},'2026-12-19',90,'tested'],
 ['B5',[saved(makePool('2026-12-20'))],makePool(asOf,380,180),'complete',{},asOf,100,'tested'],
 ['B6',[saved(makePool('2026-11-01'))],bike(asOf),'new',{},null,null,'absent'],
 ['B7',[saved({athlete_id:id,date:'2026-12-20',source:'manual',css:95})],null,null,{css:105},null,95,'declared'],
 ['B8',[saved({athlete_id:id,date:'2026-12-20',source:'manual',css:null})],null,null,{css:105},null,105,'declared'],
 ['B9',[saved({athlete_id:id,date:'2026-12-20',source:'manual',css:null})],null,null,{css:15},null,15,'out_of_domain'],
 ['B10',[saved({athlete_id:id,date:'2026-12-20',source:'manual',css:45})],null,null,{css:105},null,105,'conflict'],
 ['B11',[saved(makePool('2027-01-02'))],null,null,{},null,90,'future'],
 ['B12',[saved({...makePool('2026-12-20'),...manualCss({css:'100'},makePool('2026-12-20').critical_metrics)})],null,null,{},null,100,'conflict'],
 ];
 const copy=v=>structuredClone(v);
 async function persist(rows,day,mode){
  let active=rows[0]?.id??null;
  if(day){const result=await saveDaySnapshot({day,snapshots:rows,activeSnapshotId:active,mode,addSnapshot:async payload=>{const row=saved(payload,'new');rows.push(row);return row;},updateSnapshot:async(id,patch)=>{const i=rows.findIndex(s=>s.id===id);rows[i]={...rows[i],...patch};return true;},setActiveSnapshot:async(a,s)=>{active=s;return true;}});
  assert.ok(result.snapshot);}
  return {rows,active};
 }
 // In candidate replay only, every KNOWN Pool test fixture has explicit date. This is
 // not a rule to infer legacy dates from composite rows.
 const stamp=x=>x?.source==='swim_pool_day'&&x.critical_metrics?.poolDay?{...x,field_sources:{...x.field_sources,css:x.field_sources?.css??{source:'swim_pool_day',testDate:x.date}}}:x;
 const project=(row,refs)=>{
  const c=refs.css,pair=row?.critical_metrics?.poolDay,meta=row?.field_sources?.css;
  if(row?.date>asOf||meta?.testDate>asOf)return {status:'future',effective:null,date:null};
  if(row?.css!=null&&(row.css<50||row.css>200))return {status:'conflict',effective:null,date:null};
  if(c==null)return {status:'absent',effective:null,date:null};
  if(!Number.isFinite(c)||c<50||c>200)return {status:'out_of_domain',effective:null,date:null};
  if(pair){const r=calculate(String(pair.t400),String(pair.t200),String(pair.poolMetres));
    if(!valid(r)||Math.abs(r.calc.cssPer100-c)>1e-8)return {status:'conflict',effective:null,date:null};
    if(meta?.testDate&&['25','50'].includes(String(pair.poolMetres)))return {status:'tested',effective:c,date:meta.testDate};
  }
  return {status:'declared',effective:null,date:null};
 };
 const transport=(css)=>{
  const data=buildPlanAthleteDataFromDiagnostic({_rawInput:{athleteName:'synthetic',css},effectifs:{vlamax:{value:null},tte:{tte_min:null}}});
  const table=buildTargetTable({css:data.css,objective:'IM',ambition:'age_group'});
  const zones=deriveTrainingZones({sport:'swim',css:data.css});
  return {css:data.css,table:table.cssSecPer100m,range:table.cssRange,swim:table.swimZonesSecPer100m,zoneAbsolutes:zones.zones.map(z=>z.absolute??z.absoluteLabel??null),card:swimCard(data,'IM')};
 };
 const Bcases=[];
 for(const [caseId,rows,day,mode,profile,expectedDate,expectedNative,expectedStatus] of scenarios){
  const before=JSON.stringify([rows,day,profile]);
  const native=await persist(copy(rows),copy(day),mode),candidate=await persist(copy(rows).map(stamp),stamp(copy(day)),mode);
  // B11 intentionally no active pin: latest default selects future.
  const athlete=p=>({id,refs:profile,active_snapshot_id:caseId==='B11'?null:p.active});
  const refs=getEffectiveRefs(athlete(native),native.rows),cRefs=getEffectiveRefs(athlete(candidate),candidate.rows);
  const row=refs.snapshotUsed,cr=cRefs.snapshotUsed;
  assert.ok(refs.css===expectedNative||Math.abs(refs.css-expectedNative)<1e-8,caseId);
  const reviewed=project(cr,cRefs);assert.equal(reviewed.status,expectedStatus,caseId);assert.equal(reviewed.date,expectedDate,caseId);
  assert.equal(JSON.stringify([rows,day,profile]),before);
  if(['B2','B3','B4','B6'].includes(caseId))assert.equal(cr.ftp,250);
  if(expectedStatus==='tested')assert.equal(reviewed.effective,refs.css);
  const n=transport(refs.css),c=transport(reviewed.effective);
  if(expectedStatus!=='tested'){assert.equal(c.table,null);assert.equal(c.card.length,0);assert.deepEqual(c.swim,{});}
  else {assert.equal(c.table,Math.round(reviewed.effective));assert.equal(c.swim.CSS_race[0],c.table-2);assert.equal(c.swim.CSS_race[1],c.table+2);}
  Bcases.push({caseId,rowDate:row?.date??null,nativeDate:row?.css!=null?testDateOf(row,'css'):null,nativeMeta:row?.field_sources?.css??null,rawPool:row?.critical_metrics?.poolDay??null,rawCss:row?.css??null,refsCss:refs.css,refsSource:refs.sources.css,expectedDate,reviewed,native:n,candidate:c});
 }
 console.log(JSON.stringify({reference:'ad01e92b6ba3635c85a87af1ceb7eef97c4941e7',protocol:'9699d127da0f2e25a86369e0178b67c4875ffe61',A,B:Bcases,scope:'local synthetic QA, no UI DB or plan generation'},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
