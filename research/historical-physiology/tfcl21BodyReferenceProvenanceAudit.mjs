/** R37 — synthetic body chronology, isolated audit; main and draft pinned in protocol. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { stripTypeScriptTypes } from 'node:module'; import { createHash } from 'node:crypto'; import assert from 'node:assert/strict';
const manifest={
  "stable/src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "stable/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "stable/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "stable/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "stable/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "stable/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "stable/src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "stable/src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "stable/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "stable/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "stable/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "stable/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "stable/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "stable/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "stable/src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "stable/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "stable/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "stable/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "stable/supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "stable/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "stable/src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "stable/src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "stable/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "stable/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "stable/src/lib/v2/potentielTypes.ts": "d165176f81b0aafa4d2ddd94d091ae8b1085a449",
  "stable/src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "stable/src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "stable/src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "stable/src/lib/coachingCompass/dashboardConsistency.ts": "1ea4a3989e2b087243eb06ad24013c64d97b8a2a",
  "stable/src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "stable/src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "stable/src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "branch/src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "branch/src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "branch/src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "branch/src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "branch/src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "branch/src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "branch/src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "branch/src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "branch/src/lib/v2/fatmaxTFCL.ts": "76443f14a3b6e77c8f9e2b7202dbf7feed387464",
  "branch/src/lib/v2/scenarioEngine.ts": "187bfe9726c952cac7b1e59bf921658c719ce076",
  "branch/src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "branch/src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910",
  "branch/src/engines/plan/planConfigBuilder.ts": "bb5e868921cf7249dfb5d4441e2912f80d0192dc",
  "branch/src/pages/AITrainingPlanPage.tsx": "c00bc5da6d99aaec2aa47bccf885a36d739e3290",
  "branch/src/lib/v2/unifiedLimiterDetection.ts": "39a6f1e1800481ce823e45b1d327865e250f1945",
  "branch/src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "branch/src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "branch/src/lib/normalizeObjectiveKey.ts": "616bbc694c3d264cf16f44aab0a46fce998e6ba9",
  "branch/supabase/functions/_shared/prescriptionDiscipline.ts": "0b6dbf303b45633c30d1434f08677bc7daf7b71e",
  "branch/supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "branch/src/lib/limiterPrescription.ts": "e162159f0a4498a54deac1e955315ded47e2c979",
  "branch/src/lib/targetCalibration.ts": "0aad62556c16d73f427d7c6eb5d474701a3f5994",
  "branch/src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "branch/src/engines/diagnostic/computeDiagnostic.ts": "30247cafe5fe1333ebdc590f3e655f8b9070f531",
  "branch/src/lib/v2/potentielTypes.ts": "d165176f81b0aafa4d2ddd94d091ae8b1085a449",
  "branch/src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "branch/src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "branch/src/lib/durabilityDecoupling.ts": "2feded28e980b094459ab903aaab48af48b5b713",
  "branch/src/lib/coachingCompass/dashboardConsistency.ts": "1ea4a3989e2b087243eb06ad24013c64d97b8a2a",
  "branch/src/lib/criticalSpeedVma.ts": "168c573db69a321a29b5ce78adbc70bced60a0de",
  "branch/src/lib/zones/thresholdOrigin.ts": "1c805f9888b0e11c3dd205c075cbd19e40c54b08"
};
const root=path.resolve(process.argv[2]??'.'),side=process.argv[3]??'stable',src={};assert.ok(['stable','branch'].includes(side));
for(const [p,h] of Object.entries(manifest)){const b=fs.readFileSync(path.join(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);src[p]=b.toString();}
const read=p=>{const s=src[side+'/'+p];assert.ok(s,p);return s;};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-a2z37-'));
const mjs=p=>p.replace(/\.tsx?$/,'.mjs');
const write=(p,ts)=>{const dest=path.join(tmp,mjs(p));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,stripTypeScriptTypes(ts.replace('import { AmbitionLevel, DEFAULT_AMBITION }','import { DEFAULT_AMBITION }'),{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,spec)=>{
 const target=spec.startsWith('@/')?'src/'+spec.slice(2):spec.startsWith('.')?path.join(path.dirname(p),spec):null;
 if(!target)throw Error('Nonlocal import '+spec);
 const dest=target.endsWith('.mjs')?target:target.endsWith('.ts')?mjs(target):target+'.mjs';const rel=path.relative(path.dirname(p),dest);
 return 'from "'+(rel.startsWith('.')?rel:'./'+rel)+'"';
 }));};
const get=p=>import(pathToFileURL(path.join(tmp,mjs(p))).href);
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const NativeDate=Date;const today='2026-12-30',now=today+'T00:00:00Z';globalThis.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[now]));}static now(){return NativeDate.parse(now);}};
try{
 const nativeModules=['src/lib/referenceSnapshot.ts','src/lib/diagnostic/daySnapshot.ts','src/lib/criticalMetrics.ts','src/lib/criticalEfforts.ts','src/lib/nolioV2Records.ts','src/lib/v2/fatmaxTFCL.ts','src/lib/v2/scenarioEngine.ts','src/lib/v2/maderMetabolicModel.ts','src/lib/v2/runningEconomyModel.ts','src/lib/v2/unifiedLimiterDetection.ts','src/lib/v2/vlamaxTargets.ts','src/types/ambitionLevel.ts','src/lib/normalizeObjectiveKey.ts','supabase/functions/_shared/prescriptionDiscipline.ts','supabase/functions/_shared/repairSportingEquivalence.ts','src/lib/limiterPrescription.ts','src/lib/targetCalibration.ts','src/lib/physiologicalTargets.ts','src/lib/v2/potentielTypes.ts','src/lib/diagnostic/fieldHold.ts','src/lib/testMeasurementReview.ts','src/lib/durabilityDecoupling.ts','src/lib/coachingCompass/dashboardConsistency.ts','src/lib/criticalSpeedVma.ts','src/lib/zones/thresholdOrigin.ts',...(side==='stable'?['src/lib/criticalSpeedVmaReference.ts']:[])];
 for(const p of nativeModules)write(p,read(p));
 const refsPath='src/lib/effectiveRefs.ts';
 write(refsPath,slice(read(refsPath),'import type','// =============================================\n// RACE RECORDS'));
 const dash=read('src/lib/diagnostic/dashboardAnalysis.ts'),plan=read('src/lib/diagnostic/athleteDiagnosticInput.ts'),ai=read('src/pages/AITrainingPlanPage.tsx');
 const dFields=['weightKg: snapshot.weight_kg ?? null,','vo2max: snapshot.vo2max ?? null,','ftp: snapshot.ftp ?? null,','ftpKg,','fatmax: isRunningOnly ? null : estimateProfileFatMaxPctFTP(vlamaxEffectif.value, snapshot.vo2max, snapshot.weight_kg, snapshot.ftp),'];
 const pFields=['weightKg: refs.weightKg,','vo2max: refs.vo2max,','ftp: refs.ftp,','ftpKg,','fatmax: sportFocus === "run" ? null : estimateProfileFatMaxPctFTP(vlamaxEffectifPrecomputed.value, refs.vo2max ?? null, refs.weightKg ?? null, refs.ftp ?? null),'];
 for(const x of dFields)assert.ok(dash.includes(x),x);for(const x of pFields)assert.ok(plan.includes(x),x);
 assert.match(ai,/data\.fcMax = refs\.fcMax;/);
 const dBody=slice(dash,'  const effectiveRefs = getEffectiveRefs(athlete, snapshots);','  const age = calculateAge');
 const pBody=slice(plan,'  const refs = getEffectiveRefs(athlete, athleteSnapshots);','  // Compute W');
 const pNext=ai.split('\n').find(l=>l.includes('data.fcMax = refs.fcMax;'));assert.ok(pNext);
 write('projections.ts',[
 'import {getEffectiveRefs,computeFtpKg} from "./src/lib/effectiveRefs.mjs";',
 'import {referencePace} from "./src/lib/criticalMetrics.mjs";',
 'import {estimateProfileFatMaxPctFTP} from "./src/lib/v2/fatmaxTFCL.mjs";',
 'export function d(athlete,snapshots){',
 dBody,'const isRunningOnly=false,vlamaxEffectif={value:0.35};',
 'return {raw:{'+dFields.join('\n')+'sportFocus:"bike"},compass:{poids:effectiveRefs.weightKg}};}',
 'export function p(athlete,athleteSnapshots){',
 pBody,'const sportFocus="bike",vlamaxEffectifPrecomputed={value:0.35};',
 'return {raw:{'+pFields.join('\n')+'sportFocus},refs};}',
 'export function addFc(data,refs){'+pNext+'return data;}'
 ].join('\n'));
 const planBuilder=read('src/engines/plan/planConfigBuilder.ts');write('transport.ts',slice(planBuilder,'export function buildPlanAthleteDataFromDiagnostic','// ═════════'));
 const comp=read('src/engines/diagnostic/computeDiagnostic.ts');
 const dc=comp.slice(comp.indexOf('function computeDataCompleteness'),comp.indexOf('\n}',comp.indexOf('function computeDataCompleteness'))+2);assert.ok(dc.startsWith('function computeDataCompleteness'));write('coverage.ts','export '+dc);
 const {getEffectiveRefs,getEffectiveSnapshot,computeFtpKg}=await get(refsPath);
 const {testDateOf,fieldTestDates,completeDaySnapshot,completeInPlace}=await get('src/lib/diagnostic/daySnapshot.ts');
 const {d,p,addFc}=await get('projections.ts'),{buildPlanAthleteDataFromDiagnostic}=await get('transport.ts');
 const {computeDataCompleteness}=await get('coverage.ts'),{detectUnifiedLimiter}=await get('src/lib/v2/unifiedLimiterDetection.ts');
 const id='synthetic-r37',day=today,month='2026-12-20';
 const meta=(weight,fc=weight)=>({weight_kg:{source:'manual',testDate:weight},fc_max:{source:'manual',testDate:fc}});
 const snap=(name,date,extras={})=>({id:name,athlete_id:id,date,created_at:date+'T08:00:00Z',source:'fixture',...extras});
 const R=(date=day,extra={})=>snap('R',date,{ftp:280,vo2max:55,...extra});
 const body=(w=75,f=185)=>({weight_kg:w,fc_max:f});
 const P=(date,dates=meta(date),extras={})=>snap('P',date,{...body(),...(dates===null?{}:{field_sources:dates}),...extras});
 const P1=P(month,meta(month),{id:'P1',...body(70,175)}),P2=P(month,meta(month),{id:'P2',created_at:month+'T12:00:00Z',...body(90,195)});
 const older='2025-12-29',future='2027-01-01';
 const cases=[
 [1,R(day,{...body(),field_sources:meta(day)}),[],null,{},'DD'],
 [2,R(),[P(month)],null,{},'DD'],
 [3,R(),[P('2025-12-30')],null,{},'DD'],
 [4,R(),[P(older)],null,{},'AA'],
 [5,R(),[P('2026-12-15',meta(older,'2026-12-10'))],null,{},'RD'],
 [6,R(day,{...body(),field_sources:meta(older)}),[],null,{},'RR'],
 [7,R(),[P('2026-12-15',meta(future))],null,{},'RR'],
 [8,R(day,{...body(),field_sources:meta(future)}),[],null,{},'RR'],
 [9,R(),[P1,P2],null,{},'RR'],[10,R(),[P2,P1],null,{},'RR'],
 [11,R(),[P(month,meta(month),{athlete_id:'other-synthetic'})],null,{},'AA'],
 [12,R('2026-12-15'),[P('2026-12-29',meta('2026-12-29'),{id:'N'})],'R',{},'AA'],
 [13,R(),[P(month,null)],null,{},'RR'],
 [14,R(),[],null,{weightKg:80,fcMax:180},'RR'],
 [15,R(),[P(month,meta('2026-12-10','2026-12-05'))],null,{},'DD'],
 [16,R(),[P(day,meta(day),{created_at:day+'T12:00:00Z'})],'R',{},'RR'],
 [17,R(),[P(month,meta('unknown'))],null,{},'RR'],
 [18,R('2025-12-30'),[P('2025-12-25')],'R',{},'RR']
 ];
 const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(NativeDate.parse(s+'T00:00:00Z'))&&new NativeDate(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 const age=(late,early)=>validDate(late)&&validDate(early)?(NativeDate.parse(late+'T00:00:00Z')-NativeDate.parse(early+'T00:00:00Z'))/86400000:null;
 const fieldSpecs=[['weightKg','weight_kg',30,200],['fcMax','fc_max',100,250]];
 function describeBody(athlete,rows,r,spec) {
  const [key,col,min,max]=spec,s=r.snapshotUsed,value=r[key],source=r.sources[key];
  if(value==null)return {disposition:'A',value,source,donor:null,testDate:null};
  if(source==='profile')return {disposition:'R',value,source:'profile',donor:null,testDate:null,reasons:['profile_date_unavailable']};
  const carried=r.carriedFrom?.[key]??null;
  const valid=x=>typeof x[col]==='number'&&x[col]>=min&&x[col]<=max;
  let possible=carried?rows.filter(x=>x.id!==s.id&&x.athlete_id===s.athlete_id&&x.date===carried&&valid(x)):[s];
  const distinct=new Set(possible.map(x=>x[col]));
  const reasons=[];
  if(distinct.size>1)reasons.push('same_day_conflict');
  // Native first eligible row (for observation only, never choose an alternative).
  const donor=possible.find(x=>x[col]===value);
  assert.ok(donor,'donor absent: '+key);
  const td=donor.field_sources?.[col]?.testDate;
  if(!validDate(td))reasons.push(td===undefined?'test_date_unavailable':'test_date_invalid');
  const rel=age(s.date,td),current=age(today,td);
  if(rel!==null&&rel<0)reasons.push('test_date_after_reference');
  if(rel!==null&&rel>365)reasons.push('older_than_native_carry_window_relative_to_reference');
  if(current!==null&&current>365)reasons.push('older_than_native_carry_window_as_of');
  if(current!==null&&current<0)reasons.push('test_date_after_as_of');
  if(carried&&athlete.active_snapshot_id===s.id&&donor.date===s.date&&donor.created_at>s.created_at)reasons.push('same_day_created_after_pin');
  return {disposition:reasons.length?'R':'D',value,source:carried?'carried':'direct',donor:distinct.size>1||possible.length>1?null:donor.id,donorCandidates:possible.map(x=>x.id).sort(),actualNativeDonor:donor.id,donorDate:donor.date,testDate:validDate(td)?td:null,rawTestDate:td??null,nativeTestDateOf:testDateOf(donor,col),nativeCarriedFrom:carried,relativeAge:rel,asOfAge:current,reasons};
 }
 const slimGap=g=>g?{metric:g.metric,value:g.value,target:g.target,status:g.status,gapPercent:g.gapPercent,weightedImpact:g.weightedImpact}:null;
 function limiter(ftpKg) {
  const x=detectUnifiedLimiter({objectif:'IM',ambition:'competitor',age:40,sex:null,sportFocus:'bike',vma:null,vo2max:55,ftpKg,vlamax:null,wprimeKj:null,tte:null,tteSource:'unknown',fatmax:null,economyScore:null,availabilityScore:null,hasHealthAlerts:false});
  return {ftpGap:slimGap(x.gapAnalysis.find(g=>g.metric==='FTP/kg')),primary:x.primaryLimiter,secondary:x.secondaryLimiter,limiterLabel:x.limiterLabel};
 }
 const a=[];
 for(const [n,s,others,pin,profile,expected] of cases){
  const athlete={id,refs:profile,active_snapshot_id:pin},rows=[s,...others],original=JSON.stringify({athlete,rows});
  const r=getEffectiveRefs(athlete,rows);assert.equal(getEffectiveSnapshot(athlete,rows)?.id,'R');assert.deepEqual(r.snapshotUsed,s);
  const ratio=computeFtpKg(r);assert.equal(ratio,r.weightKg==null?null:280/r.weightKg);
  const ds=d(athlete,rows),ps=p(athlete,rows);
  const transport=addFc(buildPlanAthleteDataFromDiagnostic({_rawInput:ps.raw,effectifs:{vlamax:{value:0.35},tte:{tte_min:null}}}),ps.refs);
  assert.equal(transport.weightKg,r.weightKg);assert.equal(transport.fcMax,r.fcMax);
  assert.equal(ds.raw.ftpKg,ratio);assert.equal(ps.raw.ftpKg,ratio);
  const review=fieldSpecs.map(spec=>describeBody(athlete,rows,r,spec));assert.equal(review.map(x=>x.disposition).join(''),expected,'case '+n);
  assert.equal(JSON.stringify({athlete,rows}),original);
  const nativeLimiter=limiter(ratio),contrast=limiter(review[0].disposition==='D'?ratio:null);
  a.push({n,reference:s.date,refs:{weightKg:r.weightKg,fcMax:r.fcMax,sources:r.sources,carriedFrom:r.carriedFrom??null},ratio,review,diagnostic:{dashboard:{...ds.raw,compassWeight:ds.compass.poids,completeness:computeDataCompleteness(ds.raw)},plan:{...ps.raw,completeness:computeDataCompleteness(ps.raw)},transport:{weightKg:transport.weightKg,fcMax:transport.fcMax,ftp:transport.ftp,keys:Object.keys(transport)}},nativeLimiter,contrast,nonMutation:true});
 }
 // B: same controlled observation, different native campaign storage modes.
 const b=[];
 for(let n=1;n<=4;n++){
  const baseDay='2026-12-15';
  const base=snap('A',baseDay,{...body(),ftp:280,field_sources:{ftp:{source:'cp_test',testDate:baseDay},...(n>=3?meta(baseDay):{})}});
  const hasDayBody=n===2||n===4;
  const incoming={athlete_id:id,date:day,source:'fixture_day',ftp:285,...(hasDayBody?body(80,190):{}),field_sources:{ftp:{source:'cp_test',testDate:day},...(n===4?meta(day):{})}};
  const original=JSON.stringify({base,incoming});
  const created=completeDaySnapshot(incoming,base),patched=completeInPlace(incoming,base);
  for(const [mode,out] of [['new',created.payload],['complete',{...base,...patched}]]){
   const observed=hasDayBody?day:baseDay;
   assert.equal(out.date,mode==='new'?day:baseDay);assert.equal(out.ftp,285);
   const fields=fieldSpecs.map(([_,col])=>{
    assert.equal(out[col],hasDayBody?incoming[col]:base[col]);
    const nativeMeta=out.field_sources?.[col]?.testDate??null,explicit=(hasDayBody?incoming:base).field_sources?.[col]?.testDate??null;
    const candidate={value:out[col],origin:hasDayBody?'incoming':'carried',testDate:validDate(explicit)?explicit:null,disposition:validDate(explicit)?'D':'R',recordDate:hasDayBody?incoming.date:base.date};
    assert.equal(candidate.disposition,n>=3?'D':'R');assert.equal(candidate.testDate,n>=3?observed:null);
    return {col,fixtureObservationDay:observed,nativeMeta,nativeDate:testDateOf(out,col),dateErrorDays:age(testDateOf(out,col),observed),candidate};
   });
   assert.equal(JSON.stringify({base,incoming}),original);
   b.push({n,mode,referenceDate:out.date,ftp:out.ftp,ftpDate:testDateOf(out,'ftp'),fieldDates:fieldTestDates(out),fields,nonMutation:true});
  }
 }
 console.log(JSON.stringify({manifestBlobs:Object.keys(manifest).length,A:a,B:b},null,2));
}finally{globalThis.Date=NativeDate;fs.rmSync(tmp,{recursive:true,force:true});}
