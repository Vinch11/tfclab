/** Research-only R-A2Z-02. Exact verified source fragments, synthetic cases, no network/DB. Node 24+. */
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
const manifest = {
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/effectiveRefs.ts": "d0b3f32932c47c60d2d991d250377205c8cf1500",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/criticalSpeedVma.ts": "168c573db69a321a29b5ce78adbc70bced60a0de",
  "src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "src/lib/zones/thresholdOrigin.ts": "1c805f9888b0e11c3dd205c075cbd19e40c54b08",
  "src/lib/coachingCompass/criticalSpeedFraction.ts": "2164781014758c89bf7d61da5b63ecb0e1f2182e",
  "src/lib/coachingCompass/factorStates.ts": "777071db5fb7dba70c0b03c54d5119903de6ef0a",
  "src/lib/diagnostic/dashboardAnalysis.ts": "d73a3b5a6a1fe41998cdca0c20297c913d871f9e",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "a668e3a1b9798ba7f903f25d8e0d68b64dfaed0b",
  "src/lib/aiBrief/aiBrief.ts": "a44f9fc00819df368aad59a651d47c2daf033f95",
  "src/lib/aiBrief/planBrief.ts": "8f1a0a9e01fb9aa0ebfce8aa41ea4b3863f85b1a",
  "src/lib/v2/unifiedLimiterDetection.ts": "39a6f1e1800481ce823e45b1d327865e250f1945"
};

const root=resolve(process.argv[2]??'.');
const src={};
for(const [p,sha] of Object.entries(manifest)){
  const b=readFileSync(resolve(root,p));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
  src[p]=b.toString('utf8');
}
const L=(p,a,b=a)=>src[p].split('\n').slice(a-1,b).join('\n');
function replace(s,old,next){assert.equal(s.split(old).length,2,'non-unique adaptation: '+old);return s.replace(old,next);}
const today='2026-12-28';
const temp=mkdtempSync(join(tmpdir(),'tfcl-a2z-cs-'));
const paths={
  cs:'src/lib/criticalSpeedVma.ts', compass:'src/lib/coachingCompass/criticalSpeedFraction.ts',
  diag:'src/lib/diagnostic/athleteDiagnosticInput.ts', dash:'src/lib/diagnostic/dashboardAnalysis.ts',
  brief:'src/lib/aiBrief/aiBrief.ts', plan:'src/lib/aiBrief/planBrief.ts',
  gaps:'src/lib/v2/unifiedLimiterDetection.ts', states:'src/lib/coachingCompass/factorStates.ts'
};
const refsSource=src['src/lib/effectiveRefs.ts'];
const boundary='import { supabase } from "@/integrations/supabase/client";';
assert.equal(refsSource.split(boundary).length,2);
const map={
  '@/lib/referenceSnapshot':'referenceSnapshot','./nolioV2Records':'nolioV2Records',
  './criticalEfforts':'criticalEfforts','@/lib/criticalEfforts':'criticalEfforts',
  '@/lib/criticalMetrics':'criticalMetrics','@/lib/criticalSpeedVma':'criticalSpeedVma',
};
const imp=(names,file)=>'import { '+names+' } from "./'+file+'.mjs";\n';
const binding=String.raw`
import { fieldTestDates } from "./daySnapshot.mjs";
export function bindVmaEvidence(refs,snapshot) {
  if(refs.sources.vma!=='snapshot'||!snapshot||snapshot.id!==refs.snapshotUsed?.id||snapshot.vma!==refs.vma)
    return {date:null,source:null};
  const raw=snapshot.field_sources?.vma;
  return {date:fieldTestDates(snapshot).vma??snapshot.date??null,
    source:typeof raw==='string'?raw:typeof raw?.source==='string'?raw.source:null};
}
`;
const validDay=String.raw`
function validCalendarDay(value: unknown): boolean {
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value))return false;
  const day=value.slice(0,10), ms=Date.parse(day+'T00:00:00Z');
  return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===day
    && (value.length===10||Number.isFinite(Date.parse(value)));
}
`;
async function loadVariant(candidate){
  const dir=join(temp,candidate?'candidate':'native');mkdirSync(dir);
  const write=(name,ts)=>{
    const js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,path)=>{
      if(map[path])return 'from "./'+map[path]+'.mjs"';
      assert.match(path,/^\.\/\w+\.mjs$/,'unexpected runtime import '+path);
      return match;
    });
    writeFileSync(join(dir,name+'.mjs'),js);
  };
  write('referenceSnapshot',src['src/lib/referenceSnapshot.ts']);
  write('effectiveRefs',refsSource.split(boundary)[0]);
  write('nolioV2Records',src['src/lib/nolioV2Records.ts']);
  write('criticalEfforts',src['src/lib/criticalEfforts.ts']);
  write('criticalMetrics',src['src/lib/criticalMetrics.ts']);
  write('daySnapshot',src['src/lib/diagnostic/daySnapshot.ts']);
  write('thresholdOrigin',src['src/lib/zones/thresholdOrigin.ts']);
  if(candidate)write('binding',binding);
  let speed=src[paths.cs];
  if(candidate)speed=replace(speed,'const DAY_MS = 86400000;',validDay+'\nconst DAY_MS = 86400000;');
  if(candidate)speed=replace(speed,'  const latest = c.latestEffortDate || null;',String.raw`  const latest = c.latestEffortDate || null;
  if (!validCalendarDay(today) || !validCalendarDay(vmaDate) || (vmaDate && vmaDate.slice(0,10)>today.slice(0,10)))
    blocking.push('Date de la VMA retenue absente, invalide ou future : rapport à vérifier.');
  if (!validCalendarDay(latest))
    blocking.push('Date de la VC invalide : rapport à vérifier.');`);
  write('criticalSpeedVma',speed);
  let compass=src[paths.compass];
  if(candidate){
    compass=replace(compass,'const vmaDate = input.fieldTestDates?.vma ?? input.snapshotDate;','const vmaDate = input.vmaEvidence ? input.vmaEvidence.date : (input.fieldTestDates?.vma ?? input.snapshotDate);');
    compass=replace(compass,'const plausible = readRunningCriticalSpeed(input.criticalMetrics, vma, vmaDate, today, input.vmaSource)?.usable ?? (value >= PLAUSIBLE.low && value <= PLAUSIBLE.high);',
      'const reviewed = readRunningCriticalSpeed(input.criticalMetrics, vma, vmaDate, today, input.vmaEvidence ? input.vmaEvidence.source : input.vmaSource);\n  const plausible = reviewed?.usable ?? false;');
    compass=replace(compass,'const notes: string[] = [];','const notes: string[] = [...(reviewed?.blocking ?? [])];');
  }
  write('criticalSpeedFraction',compass);
  const bindingImport=candidate?imp('bindVmaEvidence','binding'):'';
  const dateImport=imp('fieldTestDates','daySnapshot');
  const speedImport=imp('readRunningCriticalSpeed, csEquivalences, NOLIO_RUN_CS_METRIC','criticalSpeedVma');
  let diagnostic=L(paths.diag,121,123);
  diagnostic=replace(diagnostic,'vmaTestDate, undefined,','vmaTestDate, today,'); // fixed clock only
  if(candidate)diagnostic=String.raw`const anchor=bindVmaEvidence(refs,activeSnap);
    const criticalSpeed=readRunningCriticalSpeed(activeSnap.critical_metrics,refs.vma,anchor.date,today,anchor.source);`;
  write('diagProjection',bindingImport+dateImport+speedImport+
    'export function diagProjection(refs,activeSnap,today){\n'+diagnostic+'\nreturn {\n'+L(paths.diag,143,144)+'\n};\n}');
  let dashboard=[183,186,187,195,215].map(n=>L(paths.dash,n)).join('\n');
  if(candidate)dashboard=replace(dashboard,L(paths.dash,183),'vmaSource: anchor.source,\nvmaEvidence: anchor,');
  write('dashProjection',bindingImport+dateImport+imp('originDisplaySource, readThresholdOrigin','thresholdOrigin')+
    'export function dashProjection(effectiveRefs,snapshot){\n'+(candidate?'const anchor=bindVmaEvidence(effectiveRefs,snapshot);\n':'')+'return {\n'+dashboard+'\n};\n}');
  let brief=[L(paths.brief,179,180),L(paths.brief,182,185),L(paths.brief,195),L(paths.brief,327,344)].join('\n');
  if(candidate)brief=replace(brief,L(paths.brief,330),'  const anchor=bindVmaEvidence(input.refs,snap);\n  const r=readRunningCriticalSpeed(snap.critical_metrics,input.refs.vma,anchor.date,input.today,anchor.source);');
  write('briefProjection',bindingImport+dateImport+speedImport+brief);
  write('planProjection',L(paths.plan,61,71));
  write('gapPercent',L(paths.states,97,105));
  write('limiterProjection',imp('CS_LIMITER_METRIC, CS_VMA_ZONE','criticalSpeedVma')+
    'export function limiterProjection(input){const weights={tte:1},gapAnalysis=[];\n'+L(paths.gaps,778,792)+'\nreturn gapAnalysis;\n}');
  const modules=await Promise.all(['effectiveRefs','criticalSpeedFraction','diagProjection','dashProjection','briefProjection','planProjection','gapPercent','limiterProjection'].map(n=>import(pathToFileURL(join(dir,n+'.mjs')).href)));
  return Object.assign({},...modules);
}
const base={
  id:'SYNTH_BILAN',athlete_id:'SYNTH',date:today,vma:18,
  field_sources:{vma:{source:'vma_test',testDate:today}},
  critical_metrics:{running:{critical:4,reserve:150,status:'confirmed',latestEffortDate:today,
    efforts:[{measurement:'distance',sport:'running',durationSec:180,value:870,date:today},
      {measurement:'distance',sport:'running',durationSec:360,value:1590,date:today},
      {measurement:'distance',sport:'running',durationSec:720,value:3030,date:today}],
    runQuality:{speedPct:0,reservePct:0},coachReview:{verdict:'valid',text:'SYNTH',date:today}}}
};
const cases=[
  ['valid',true,()=>{}],
  ['legacy_bilan_date',true,s=>{delete s.field_sources;}],
  ['snapshot_over_profile',true,(s,p)=>{p.vma=23;}],
  ['apart_42',true,s=>{s.field_sources.vma.testDate='2026-11-16';}],
  ['apart_43',false,s=>{s.field_sources.vma.testDate='2026-11-15';}],
  ['stale_cs',false,s=>{s.critical_metrics.running.latestEffortDate='2026-11-15';s.field_sources.vma.testDate='2026-11-15';}],
  ['future_cs',false,s=>{s.critical_metrics.running.latestEffortDate='2026-12-29';}],
  ['future_vma',false,s=>{s.field_sources.vma.testDate='2026-12-29';}],
  ['profile_no_bilan_vma',false,(s,p)=>{delete s.vma;p.vma=18;}],
  ['profile_invalid_bilan_vma',false,(s,p)=>{s.vma=31;p.vma=18;}],
  ['legacy_estimated_1500',false,s=>{s.field_sources.vma='estimated_1500';}],
  ['object_estimated_1500',false,s=>{s.field_sources.vma.source='estimated_1500';}],
  ['malformed_vma_date',false,s=>{s.field_sources.vma.testDate='not-a-date';}],
  ['impossible_vma_date',false,s=>{s.field_sources.vma.testDate='2026-11-31';}],
  ['undated_bilan',false,s=>{s.date=null;delete s.field_sources;}],
  ['impossible_cs_date',false,s=>{s.critical_metrics.running.latestEffortDate='2026-11-31';}],
  ['cs_estimated',false,s=>{s.critical_metrics.running.status='estimate';}],
  ['cs_rejected',false,s=>{s.critical_metrics.running.coachReview.verdict='reject';},true],
  ['vma_absent',false,s=>{delete s.vma;},true],
  ['high_ratio',true,s=>{s.critical_metrics.running.critical=4.5;}],
  ['implausible_ratio',false,s=>{s.critical_metrics.running.critical=3;}],
  ['cs_absent',false,s=>{delete s.critical_metrics.running;},true],
  ['timestamp_vma',true,s=>{s.field_sources.vma.testDate='2026-12-28T10:00:00Z';}],
  ['alias_track_day_1500',false,s=>{s.field_sources.vma.source='track_day_1500';}]
];
function audit(m){
  const grouped={}, perCase={};let passed=0,failed=0,admittedBySurface={compass:0,diagnostic:0,brief:0,transport:0};
  for(const [name,allowed,mutate,absent=false] of cases){
    const snapshot=structuredClone(base), profile={};mutate(snapshot,profile);
    const refs=m.getEffectiveRefs({id:'SYNTH',refs:profile,active_snapshot_id:snapshot.id},[snapshot]);
    const input=m.dashProjection(refs,snapshot);
    const row=m.criticalSpeedFractionRow(input,undefined,today);
    const d=m.diagProjection(refs,snapshot,today), gaps=m.limiterProjection(d);
    const brief=m.briefCriticalSpeed({refs,snapshot,today});
    const rules=brief?m.criticalSpeedRuleLines(brief):[];
    const plan=m.withPlanBrief({},null,brief);
    const ratio=name==='high_ratio'?90:80;
    const rank=allowed&&ratio===80;
    if(row?.zone&&row?.conversions)admittedBySurface.compass++;
    if(d.criticalSpeedVmaPct!=null)admittedBySurface.diagnostic++;
    if(brief?.usable)admittedBySurface.brief++;
    if(plan.runningCsRatio)admittedBySurface.transport++;
    const checks={
      compass_zone:absent?row===null:allowed?!!row?.zone&&!!row.conversions&&row.state===(rank?'below':'above')&&row.value===ratio:!!row&&!row.zone&&!row.conversions&&row.state==='none',
      compass_rank:(!!row&&m.gapPercent(row)>0.05)===rank,
      compass_review:allowed||absent||!!row?.reliability?.notes?.length,
      diagnostic:allowed?d.criticalSpeedVmaPct===ratio&&d.criticalSpeedStatus==='confirmed':d.criticalSpeedVmaPct===null&&d.criticalSpeedStatus===null,
      limiter:allowed?gaps.length===1&&gaps[0].value===ratio&&(gaps[0].weightedImpact>0)===rank:gaps.length===0,
      brief:absent?brief===null:allowed?brief?.usable===true&&brief.ratioPct===ratio&&brief.status==='confirmed':brief?.usable===false&&brief.blocking.length>0,
      brief_rules:rules.join('\n').includes('VITESSECRITIQUERUNNING')===allowed,
      plan_transport:allowed?plan.runningCsRatio?.ratioPct===ratio&&plan.runningCsRatio?.status==='confirmed':plan.runningCsRatio===undefined
    };
    perCase[name]=[];
    for(const [k,v] of Object.entries(checks)){
      const g=grouped[k]??={passed:0,failed:0};
      if(v){passed++;g.passed++;}else{failed++;g.failed++;perCase[name].push(k);}
    }
  }
  assert.equal(cases.length,24);assert.equal(passed+failed,192);
  return {passed,failed,admittedBySurface,grouped,failedCases:Object.fromEntries(Object.entries(perCase).filter(([,v])=>v.length))};
}
try{
  const result={native:audit(await loadVariant(false)),candidate:audit(await loadVariant(true))};
  console.log(JSON.stringify(result,null,2));
  if(result.candidate.failed)process.exitCode=1;
}finally{rmSync(temp,{recursive:true,force:true});}
