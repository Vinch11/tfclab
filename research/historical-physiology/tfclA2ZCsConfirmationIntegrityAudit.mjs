/** Research-only R-A2Z-12; source hashes pinned to main, no network/DB. Node 24+. */
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
const manifest = {
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/criticalSpeedVmaReference.ts": "43e2bf05d927dfdc22b34e68cc882b5193c4951e",
  "src/lib/criticalSpeedVma.ts": "f22be8f8823d7e1c34a211862f73276ae94ca54e",
  "src/lib/coachingCompass/criticalSpeedFraction.ts": "9715590ec10ff9d07e712fa6a331296993b26717",
  "src/lib/v2/unifiedLimiterDetection.ts": "c9448848685847745e1e0d359ff854e086dfe3c2",
  "src/lib/aiBrief/aiBrief.ts": "a44f9fc00819df368aad59a651d47c2daf033f95",
  "src/lib/aiBrief/planBrief.ts": "8f1a0a9e01fb9aa0ebfce8aa41ea4b3863f85b1a",
  "src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047"
};
const root=resolve(process.argv[2]??'.'), src={};
for(const [p,sha] of Object.entries(manifest)){
  const b=readFileSync(resolve(root,p));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
  src[p]=b.toString('utf8');
}
const L=(p,a,b=a)=>src[p].split('\n').slice(a-1,b).join('\n');
function replace(s,old,next){assert.equal(s.split(old).length,2,'non-unique adaptation: '+old);return s.replace(old,next);}
const today='2026-12-29';
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z-12-'));
const paths={
  metrics:'src/lib/criticalMetrics.ts', speed:'src/lib/criticalSpeedVma.ts',
  compass:'src/lib/coachingCompass/criticalSpeedFraction.ts', brief:'src/lib/aiBrief/aiBrief.ts',
  plan:'src/lib/aiBrief/planBrief.ts', rank:'src/lib/v2/unifiedLimiterDetection.ts',
  dash:'src/lib/diagnostic/dashboardAnalysis.ts', diag:'src/lib/diagnostic/athleteDiagnosticInput.ts'
};
// Verify actual two consumers use the audited helper, no invocation of their DB/UI wrappers.
assert.match(src[paths.dash],/\.\.\.criticalSpeedDiagnosticFields\(snapshot, effectiveRefs\.vma\)/);
assert.match(src[paths.diag],/\.\.\.criticalSpeedDiagnosticFields\(activeSnap, refs\.vma\)/);
const guard = "/** Research candidate: status is not a substitute for integrity of its recorded proof. */\nexport function confirmedRunningEvidence(m: StoredCriticalSport, today: string): boolean {\n  const validDay = (s: unknown): s is string => typeof s === 'string' && /^\\d{4}-\\d{2}-\\d{2}$/.test(s) &&\n    Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;\n  const a=m.efforts;\n  if (!validDay(today)||!Array.isArray(a)||a.length<3||a.some(e=>!e||e.sport!=='running'||e.measurement==='power'||e.confirmed!==true||\n    typeof e.id!=='string'||!e.id.trim()||typeof e.session!=='string'||typeof e.conditions!=='string'||!validDay(e.date))) return false;\n  try {\n    const fit=fitCriticalEfforts(a,'running',today);\n    const same=(x:number,y:number)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=1e-8*Math.max(1,Math.abs(x),Math.abs(y));\n    return fit.status==='eligible' && same(m.critical,fit.critical)&&same(m.reserve,fit.reserve)&&m.latestEffortDate===[...a].map(e=>e.date).sort().at(-1);\n  } catch {return false;}\n}\n";
async function variant(candidate){
  const dir=join(tmp,candidate?'candidate':'native');mkdirSync(dir);
  const known=new Set(Object.keys(manifest).map(p=>basename(p,'.ts')));
  const write=(name,ts)=>{
    const js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,path)=>{
      const dest=basename(path).replace(/\.mjs$/,'');
      assert.ok(known.has(dest),'unexpected import '+path);
      return 'from "./'+dest+'.mjs"';
    });
    writeFileSync(join(dir,name+'.mjs'),js);
  };
  for(const name of ['nolioV2Records','criticalEfforts','referenceSnapshot','daySnapshot','thresholdOrigin','criticalSpeedVmaReference']){
    const p=Object.keys(manifest).find(p=>basename(p,'.ts')===name);write(name,src[p]);
  }
  let m=src[paths.metrics];
  if(candidate){
    m=replace(m,'import { CRITICAL_POLICY, stability,','import { fitCriticalEfforts, CRITICAL_POLICY, stability,');
    m=replace(m,'export const recentRunningSpeed =',guard+'\nexport const recentRunningSpeed =');
    m=replace(m,"if (!m || m.status !== 'confirmed' || m.coachReview?.verdict === 'reject' ||","if (!m || m.status !== 'confirmed' || m.coachReview?.verdict === 'reject' || !confirmedRunningEvidence(m,today) ||");
    m=replace(m,"  if (sport === 'running' && m.runQuality && stability(m.runQuality.speedPct, 'speed') !== 'stable')","  if (sport === 'running' && !confirmedRunningEvidence(m,today)) return {value:null,reason:'Preuves du calcul VC à documenter'};\n  if (sport === 'running' && m.runQuality && stability(m.runQuality.speedPct, 'speed') !== 'stable')");
  }
  write('criticalMetrics',m);
  // Fixed clock only: otherwise native helper defaults to wall time.
  write('criticalSpeedVma',replace(src[paths.speed],'snapshot.date, undefined, source)','snapshot.date, "2026-12-29", source)'));
  let c=src[paths.compass];
  if(candidate){
    c=replace(c,'import { parseStoredCriticalMetrics }','import { parseStoredCriticalMetrics, confirmedRunningEvidence }');
    c=replace(c,'const comparable = !circular','const comparable = (critical.status !== "confirmed" || confirmedRunningEvidence(critical,today)) && !circular');
  }
  write('criticalSpeedFraction',c);
  write('briefProjection','import { fieldTestDates } from "./daySnapshot.mjs";\nimport { csEquivalences,NOLIO_RUN_CS_METRIC,readRunningCriticalSpeed } from "./criticalSpeedVma.mjs";\n'+[L(paths.brief,179,180),L(paths.brief,182,185),L(paths.brief,195),L(paths.brief,327,344)].join('\n'));
  write('planProjection',L(paths.plan,61,71));
  write('rankProjection','import { CS_LIMITER_METRIC,CS_VMA_ZONE } from "./criticalSpeedVma.mjs";\nexport function rankProjection(input){const unsupportedContext=false,isRunningMode=true,normalized="10K",weights={tte:1},gapAnalysis=[];\n'+L(paths.rank,778,793)+'\nreturn gapAnalysis;\n}');
  const names=['criticalEfforts','criticalMetrics','criticalSpeedVma','criticalSpeedFraction','briefProjection','planProjection','rankProjection'];
  return Object.assign({},...await Promise.all(names.map(n=>import(pathToFileURL(join(dir,n+'.mjs')).href))));
}
const effort=(t,i)=>({id:'s'+i,sport:'running',durationSec:t,value:4*t+150,date:today,session:'synthetic protocol',conditions:'track dry',source:'manual',confirmed:true,measurement:'distance'});
const cases=[
  ['positive_three',true,false,()=>{}],
  ['positive_four',true,false,()=>{},true],
  ['positive_no_text_review',true,false,c=>delete c.coachReview],
  ['no_efforts',false,true,c=>delete c.efforts],
  ['empty_efforts',false,true,c=>c.efforts=[]],
  ['two_efforts',false,true,c=>c.efforts.pop()],
  ['unconfirmed_effort',false,true,c=>c.efforts[0].confirmed=false],
  ['duplicate_id',false,true,c=>c.efforts[1].id=c.efforts[0].id],
  ['duplicate_duration',false,true,c=>c.efforts[1].durationSec=c.efforts[0].durationSec],
  ['mixed_sport',false,true,c=>c.efforts[0].sport='cycling'],
  ['out_of_duration',false,true,c=>c.efforts[0].durationSec=60],
  ['different_conditions',false,true,c=>c.efforts[0].conditions='treadmill'],
  ['future_effort',false,true,c=>c.efforts[0].date='2026-12-30'],
  ['mismatched_slope',false,true,c=>c.critical*=1.05],
  ['mismatched_latest',false,true,c=>c.latestEffortDate='2026-12-28'],
  ['unapproved_estimate',false,false,c=>c.status='estimate'],
  ['coach_reject',false,false,c=>c.coachReview.verdict='reject']
];
function audit(m){
  const perCase={}, counts={}, faults={}; let passed=0,total=0;
  for(const [name,allowed,corrupt,mutate,four] of cases){
    const efforts=(four?[180,360,540,720]:[180,360,720]).map(effort);
    const fit=m.fitCriticalEfforts(efforts,'running',today);
    assert.equal(fit.status,'eligible','positive fixture generation');
    const c=m.toStoredCritical(fit,efforts,true,today);
    c.coachReview={verdict:'valid',text:'SYNTH',date:today};
    mutate(c);
    const snapshot={date:today,vma:18,field_sources:{vma:{source:'vma_test',testDate:today},pace_threshold_sec_per_km:{source:'track_day_cs'}},pace_threshold_sec_per_km:250,critical_metrics:{running:c}};
    const parsed=m.parseStoredCriticalMetrics(snapshot.critical_metrics);
    const reader=m.readRunningCriticalSpeed(snapshot.critical_metrics,18,today,today,'vma_test');
    const diagnostic=m.criticalSpeedDiagnosticFields(snapshot,18);
    const row=m.criticalSpeedFractionRow({criticalMetrics:snapshot.critical_metrics,vma:18,vmaSource:'vma_test',snapshotDate:today,fieldTestDates:{vma:today}},false,today);
    const brief=m.briefCriticalSpeed({refs:{vma:18},snapshot,today});
    const rules=brief?m.criticalSpeedRuleLines(brief):[];
    const plan=m.withPlanBrief({},null,brief);
    const reference=m.referencePace(snapshot,today);
    const independent=m.referencePace({...snapshot,field_sources:{...snapshot.field_sources,pace_threshold_sec_per_km:{source:'lab'}}},today);
    const observed={
      recent:m.recentRunningSpeed(parsed.running,today),
      reader:!!reader?.usable,
      diagnostic:diagnostic.criticalSpeedVmaPct!==null,
      rank:m.rankProjection(diagnostic).length>0,
      compass:!!row.zone&&!!row.conversions,
      no_corrupt_comparison:!corrupt||(!row.zone&&!row.provisionalComparison&&!row.engineNote),
      brief:!!brief?.usable&&rules.some(r=>r.includes('VITESSECRITIQUERUNNING')),
      transport:!!plan.runningCsRatio,
      threshold:reference!==null,
      sessions:!!m.criticalForSessions(parsed,'running',today).value,
      independent:independent===250,
    };
    const checks={};
    for(const [key,val] of Object.entries(observed)){
      const expected=['no_corrupt_comparison','independent'].includes(key)?true:allowed;
      checks[key]=val===expected;
      total++;passed+=Number(checks[key]);counts[key]=(counts[key]??0)+Number(checks[key]);
      if(!checks[key])faults[key]=(faults[key]??0)+1;
    }
    perCase[name]={allowed,corrupt,observed,checks};
  }
  return {total,passed,failed:total-passed,counts,faults,perCase};
}
try{
  const result={scope:'synthetic software, current main pinned',native:audit(await variant(false)),candidate:audit(await variant(true))};
  assert.equal(result.candidate.failed,0,'candidate contract');
  console.log(JSON.stringify(result,null,2));
}finally{rmSync(tmp,{recursive:true,force:true});}
