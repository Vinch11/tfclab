/** R-A2Z-13, research only. Main blobs + prior guard pinned; no network or data writes. */
import { readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync } from 'node:fs';
import { join,resolve,basename } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
const manifest={
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "src/lib/diagnostic/trackDayCriticalSpeed.ts": "4202618d68de8cb3a5cac7e903f9780d8b6eea87",
  "src/lib/diagnostic/trackProtocol.ts": "4f869a39b5cb358552ede8dfdc9706c8f808cf03",
  "src/lib/diagnostic/trackAssessment.ts": "e0c75140adbeda7d7b827c41553aadaaa442dd41",
  "src/lib/diagnostic/criticalSpeedResults.ts": "7696d9837e0ccabb7dec0cb32a13f6cc54de829d",
  "src/lib/zones/anchoredZoneGrid.ts": "853577da46fe28144970cbd2e9567d6c118dd866",
  "src/lib/zones/deriveTrainingZones.ts": "ddfbe6dae6c850ff4006093e6a8e3263af21adea",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/zones/vo2maxCoherence.ts": "e9742412b9399ad87df7fd359a285611a95c06e0",
  "src/lib/zones/thresholdPaceLevels.ts": "aa44626f021087e54027a7e169e592040eb72e16",
  "src/lib/v2/maderMetabolicModel.ts": "85b069719d2ebb36c47b4811efec0b13029fc241",
  "src/lib/testMeasurementReview.ts": "4a3dafeffffb735f7d8d3e6303e1f4ad22869b18",
  "src/lib/diagnostic/fieldHold.ts": "8726ed6b306277c09bf8276030358f49b826c752",
  "src/lib/diagnostic/dashboardAnalysis.ts": "cf84d5a35827903fbf0b5ae7be10add7a6cf79e2",
  "src/lib/diagnostic/athleteDiagnosticInput.ts": "178630bfea476e81f2f1c0c6ba4b5bafcff2e047",
  "src/components/CriticalSpeedTestPanel.tsx": "8612b08c678f0dfd120c9d9358c76db9c716a691",
  "src/pages/TrackDayPage.tsx": "1d1bce45d8f2cc6e66033eedd611f5c01feaae6d",
  "src/lib/tteEffectif.ts": "ce77bf52008fe85c553378e27bc199225f961345",
  "research/historical-physiology/tfclA2ZCsConfirmationIntegrityAudit.mjs": "77963303d1dc14d9d844af4c851b39036c85e871",
  "src/lib/v2/runningEconomyModel.ts": "dc8e9b7a0fe16bc30c4289c953c4b0a7a93c2910"
};
// Missing import discovered before evaluation; pinned dependency added below.
const root=resolve(process.argv[2]??'.'), src={};
for(const [p,sha] of Object.entries(manifest)){
  const b=readFileSync(resolve(root,p));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
  src[p]=b.toString('utf8');
}
const byName=n=>Object.keys(manifest).find(p=>basename(p,p.endsWith('.tsx')?'.tsx':'.ts')===n);
const S=n=>src[byName(n)];
const L=(n,a,b=a)=>S(n).split('\n').slice(a-1,b).join('\n');
function replace(s,old,next){assert.equal(s.split(old).length,2,'non-unique adaptation: '+old);return s.replace(old,next);}
const today='2026-12-29';
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z-13-'));
const prior=src['research/historical-physiology/tfclA2ZCsConfirmationIntegrityAudit.mjs'];
const r12guard=JSON.parse(prior.match(/^const guard = (".*");$/m)[1]);
assert.match(S('CriticalSpeedTestPanel'),/const metrics = mergeRunningTest\(latest\.critical_metrics, stored, today\);/);
assert.match(S('CriticalSpeedTestPanel'),/updateSnapshot\(snapshot\.id, \{ critical_metrics: raw \}\)/);
assert.match(S('TrackDayPage'),/trackDay: track\.trackDay, running: track\.stored/);
assert.match(S('TrackDayPage'),/pace_threshold_sec_per_km: calc\.vSeuilKmh > 0 \? Math\.round\(3600 \/ calc\.vSeuilKmh\) : null/);
assert.match(S('tteEffectif'),/const observedGate = sport === "run"\s*\? \(observedRaw != null && observedRaw > 0\)/);
const projectGuard = 'function currentRunHold(snapshot,today){const v=snapshot?.tte_observed_min_run??null;const ref=snapshot?.field_sources?.tte_observed_min_run?.refPaceSec;const now=referencePace(snapshot,today);return typeof ref==="number"&&Number.isFinite(ref)&&ref>0&&(!now||Math.abs(ref-now)/now>0.05)?null:v;}';
async function variant(kind){
  const dir=join(tmp,kind);mkdirSync(dir);
  const known=new Set(Object.keys(manifest).map(p=>basename(p,'.ts')));
  const write=(name,ts)=>{
    const js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(match,q,path)=>{
      const dest=basename(path).replace(/\.mjs$/,'');
      assert.ok(known.has(dest),'unexpected import '+path);
      return 'from "./'+dest+'.mjs"';
    });
    writeFileSync(join(dir,name+'.mjs'),js);
  };
  for(const name of ['nolioV2Records','criticalEfforts','referenceSnapshot','trackDayCriticalSpeed','trackProtocol','trackAssessment','anchoredZoneGrid','thresholdOrigin','vo2maxCoherence','thresholdPaceLevels','maderMetabolicModel','runningEconomyModel','testMeasurementReview','fieldHold'])write(name,S(name));
  write('deriveTrainingZones',[L('deriveTrainingZones',152,156),L('deriveTrainingZones',165),L('deriveTrainingZones',175)].join('\n'));
  write('criticalSpeedResults',L('criticalSpeedResults',1,2)+'\n'+L('criticalSpeedResults',28,31));
  let metrics=S('criticalMetrics');
  if(kind==='r12'){
    metrics=replace(metrics,'import { CRITICAL_POLICY, stability,','import { fitCriticalEfforts, CRITICAL_POLICY, stability,');
    metrics=replace(metrics,'export const recentRunningSpeed =',r12guard+'\nexport const recentRunningSpeed =');
    metrics=replace(metrics,"if (!m || m.status !== 'confirmed' || m.coachReview?.verdict === 'reject' ||","if (!m || m.status !== 'confirmed' || m.coachReview?.verdict === 'reject' || !confirmedRunningEvidence(m,today) ||");
    metrics=replace(metrics,"  if (sport === 'running' && m.runQuality && stability(m.runQuality.speedPct, 'speed') !== 'stable')","  if (sport === 'running' && !confirmedRunningEvidence(m,today)) return {value:null,reason:'Preuves du calcul VC à documenter'};\n  if (sport === 'running' && m.runQuality && stability(m.runQuality.speedPct, 'speed') !== 'stable')");
  }
  write('criticalMetrics',metrics);
  let day=replace(S('daySnapshot'),"mergeRunningTest(base.critical_metrics, incoming, new Date().toISOString().slice(0, 10))","mergeRunningTest(base.critical_metrics, incoming, '2026-12-29')");
  if(kind==='candidate'){
    day=replace(day,'import { criticalEnvelope,','import { referencePace, criticalEnvelope,');
    day=replace(day,'if (!carried.includes(column) || !present((day as Record<string, unknown>)[threshold])) continue;','if (!carried.includes(column) || (column !== "tte_observed_min_run" && !present((day as Record<string, unknown>)[threshold]))) continue;');
    day=replace(day,'const now = (day as Record<string, unknown>)[threshold] as number;','const now = column === "tte_observed_min_run" ? referencePace(payload, "2026-12-29") : (day as Record<string, unknown>)[threshold] as number;');
  }
  write('daySnapshot',day);
  // Source-exact excerpts of actual consumer projections; clock argument injected only.
  let dp=L('dashboardAnalysis',42,44).replace('referencePace(raw)','referencePace(raw,today)');
  if(kind==='candidate')dp='const raw=effectiveRefs.snapshotUsed;\nconst snapshot=raw?{...raw,pace_threshold_sec_per_km:referencePace(raw,today)}:raw;';
  const dashHold=L('dashboardAnalysis',105).replace('new Date().toISOString().slice(0,10)','today');
  let dashTte=L('dashboardAnalysis',131);
  const planHold=L('athleteDiagnosticInput',120).replace('new Date().toISOString().slice(0,10)','today');
  let planTte=L('athleteDiagnosticInput',146);
  if(kind==='candidate'){dashTte='tteObservedMinRun:currentRunHold(snapshot,today),';planTte='tteObservedMinRun:currentRunHold(activeSnap,today),';}
  const planProj=L('athleteDiagnosticInput',47).replace('referencePace(refs.snapshotUsed)','referencePace(refs.snapshotUsed,today)');
  write('consumer','import {referencePace} from "./criticalMetrics.mjs";\nimport {fieldHoldBounds} from "./fieldHold.mjs";\n'+projectGuard+'\n'+
    'export function dashboard(effectiveRefs,tests,today){const athlete={id:"synthetic"},isRunningOnly=true;\n'+dp+'\nreturn {pace:snapshot.pace_threshold_sec_per_km,'+dashHold+dashTte+'};}\n'+
    'export function plan(refs,athleteTests,today){const athlete={id:"synthetic"},sportFocus="run";\n'+planProj+'\nreturn {pace:activeSnap.pace_threshold_sec_per_km,'+planHold+planTte+'};}');
  return Object.assign({},...await Promise.all(['criticalMetrics','trackAssessment','trackProtocol','trackDayCriticalSpeed','criticalSpeedResults','daySnapshot','anchoredZoneGrid','consumer'].map(n=>import(pathToFileURL(join(dir,n+'.mjs')).href))));
}
const clone=x=>JSON.parse(JSON.stringify(x));
const close=(a,b)=>typeof a==='number'&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));
const roundPace=slope=>Math.round(1010/slope);
function track(m,profile,slope,reserve,date,approved=true,seconds){
  return m.assessTrack({profile,express:false,seconds:seconds??m.trackDistances(profile,false).map(d=>(d-reserve)/slope),date,today,surface:'piste',approved});
}
function base(m,independent=false){
  const a=track(m,'standard',4,200,'2026-12-15');
  assert.equal(a.stored.status,'confirmed');
  const pace=independent?250:roundPace(4);
  return {id:'synthetic-snapshot',athlete_id:'synthetic',date:'2026-12-15',source:'track_day',vma:18.5,pace_threshold_sec_per_km:pace,tte_observed_min_run:45,
    field_sources:{pace_threshold_sec_per_km:{source:independent?'test_20min':'track_day_cs',testDate:'2026-12-15'},tte_observed_min_run:{refPaceSec:pace}},
    critical_metrics:{running:a.stored,trackDay:a.trackDay}};
}
const hold=(ref,day,refDate)=>({athlete_id:'synthetic',type:'tfcl-continuous-hold-v1',sport:'run',date:day,raw:{protocol:'tfcl-continuous-hold-v1',sport:'run',day,referenceDate:refDate,reference:ref,intensity:ref,minutes:25,exhausted:false,conditions:'piste',comparable:true}});
function evaluate(m,s,expectedPace,oldPace,expectedCs,newHold=false){
  const tests=[hold(oldPace,'2026-12-20','2026-12-15')];
  if(newHold)tests.push(hold(expectedPace,today,'2026-12-28'));
  const d=m.dashboard({snapshotUsed:s},tests,today),p=m.plan({snapshotUsed:s},tests,today);
  const expectedHold=expectedPace===oldPace||newHold?expectedPace:null;
  const expectedTte=Math.abs(oldPace-expectedPace)/expectedPace>0.05?null:45;
  const grid=m.anchoredRunGrid(s,{today});
  const obs={reference:m.referencePace(s,today),dashboard:d.pace,plan:p.pace,dashHold:d.fieldHold?.reference??null,planHold:p.fieldHold?.reference??null,dashTte:d.tteObservedMinRun,planTte:p.tteObservedMinRun,grid:grid?.critical??null};
  const checks={reference:obs.reference===expectedPace,dashboard:obs.dashboard===expectedPace,plan:obs.plan===expectedPace,dashHold:obs.dashHold===expectedHold,planHold:obs.planHold===expectedHold,dashTte:obs.dashTte===expectedTte,planTte:obs.planTte===expectedTte,grid:grid?.source==='critical_confirmed'&&close(obs.grid,expectedCs*3.6)};
  return {obs,checks,expectedPace,expectedHold,expectedTte};
}
function audit(m){
  const out={};
  for(const c of [
    ['strong',4.4,true,today,false,true,false],
    ['small',4.1,true,today,false,true,false],
    ['unchanged',4,true,today,false,true,false],
    ['estimate',4.4,false,today,false,false,false],
    ['older',4.4,true,'2026-12-10',false,false,false],
    ['independent',4.4,true,today,true,true,false],
    ['strong_new_hold_control',4.4,true,today,false,true,true],
  ]){
    const [name,slope,approved,date,independent,selected,newHold]=c;
    const b=base(m,independent),a=track(m,'standard',slope,200,date,approved);
    assert.equal(a.stored.status,approved?'confirmed':'estimate');
    // CriticalSpeedTestPanel uses the real review function and updates only the envelope.
    const re=m.reviewCriticalSpeed(a.stored.efforts,approved,today);
    const merged=m.mergeRunningTest(b.critical_metrics,re.stored,today);
    const s=clone({...b,critical_metrics:merged});
    const cs=selected?slope:4, oldPace=b.pace_threshold_sec_per_km,expectedPace=independent?oldPace:roundPace(cs);
    out['direct_'+name]=evaluate(m,s,expectedPace,oldPace,cs,newHold);
    out['direct_'+name].checks.selection=close(merged.running.critical,cs)&&Boolean(merged.runningCandidate)===!selected;
  }
  for(const [name,slope,independent] of [['strong_independent',4.4,true],['strong_derived',4.4,false],['small_derived',4.1,false]]){
    const b=base(m,independent),a=track(m,'standard',slope,200,today);
    assert.equal(a.stored.status,'confirmed');
    const oldPace=b.pace_threshold_sec_per_km,expectedPace=independent?oldPace:roundPace(slope);
    const day={athlete_id:'synthetic',date:today,source:'track_day',pace_threshold_sec_per_km:Math.round(3600/a.estimatedThreshold),field_sources:{pace_threshold_sec_per_km:{source:'track_day_cs'}},critical_metrics:{running:a.stored,trackDay:a.trackDay}};
    for(const mode of ['new','complete']){
      const s=clone(mode==='new'?m.completeDaySnapshot(day,b).payload:{...b,...m.completeInPlace(day,b)});
      const row=evaluate(m,s,expectedPace,oldPace,slope);
      row.checks.persistedPace=s.pace_threshold_sec_per_km===expectedPace;
      row.checks.origin=s.field_sources.pace_threshold_sec_per_km.source===(independent?'test_20min':'track_day_cs');
      row.checks.persistedTte=(s.tte_observed_min_run??null)===row.expectedTte;
      row.checks.archive=Boolean(s.field_sources.tte_observed_min_run_record)===(row.expectedTte===null);
      out['campaign_'+name+'_'+mode]=row;
    }
  }
  const total=Object.values(out).flatMap(r=>Object.values(r.checks));
  return {passed:total.filter(Boolean).length,total:total.length,rows:out};
}
function qualification(native,r12){
  const rows={};
  for(const [profile,slope,reserve,seconds] of [['short',3.5,150],['medium',4,150],['standard',4,200],['long',5,250],['standard',null,null,[680,322,200]]]){
    const a=track(native,profile,slope,reserve,today,true,seconds),s=clone({critical_metrics:{running:a.stored},vma:18.5});
    assert.equal(a.stored.status,'confirmed');
    const b=r12.parseStoredCriticalMetrics(s.critical_metrics).running;
    const na=native.anchoredRunGrid(s,{today}),qa=r12.anchoredRunGrid(s,{today});
    const expectedSession=!seconds;
    const checks={refit:r12.confirmedRunningEvidence(b,today),recent:r12.recentRunningSpeed(b,today),sameGrid:qa?.source==='critical_confirmed'&&close(na.critical,qa.critical),
      reserveNative:Boolean(native.criticalForSessions({running:b},'running',today).value)===expectedSession,
      reserveR12:Boolean(r12.criticalForSessions({running:b},'running',today).value)===expectedSession};
    rows[seconds?'unstable_reserve':profile]={checks,speedPct:b.runQuality?.speedPct,reservePct:b.runQuality?.reservePct};
  }
  const values=Object.values(rows).flatMap(r=>Object.values(r.checks));return {passed:values.filter(Boolean).length,total:values.length,rows};
}
try{
  const native=await variant('native'),candidate=await variant('candidate'),r12=await variant('r12');
  const result={scope:'synthetic software, current main pinned',native:audit(native),candidate:audit(candidate),qualification:qualification(native,r12)};
  assert.equal(result.candidate.passed,result.candidate.total,'candidate contract');
  assert.equal(result.qualification.passed,result.qualification.total,'R12 compatibility');
  console.log(JSON.stringify(result,null,2));
}finally{rmSync(tmp,{recursive:true,force:true});}
