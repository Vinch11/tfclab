import { test } from 'vitest';
import assert from 'node:assert/strict';
import { evaluateTestingGate, type GateInput, type Requirement, type TestingProof } from '../../../research/historical-physiology/testingGate.ts';

const base:GateInput={athleteId:'a',asOf:'2026-12-17',disciplines:['run'],purpose:'performance',longDistance:false,
  contextReviewed:true,assessmentSafety:'reviewed',history:'empty',proofs:[]};
function proof(requirement:Requirement,source:TestingProof['source']='field_test'):TestingProof{
  return {athleteId:'a',requirement,date:'2026-12-12',source,review:'accepted',protocolAdmissible:true,evidenceId:requirement+source};
}
const run:Requirement[]=['run:sprint','run:critical','run:aerobic_reference','run:submax_response'];
test('no history and no tests: no performance plan',()=>{
  const r=evaluateTestingGate(base);
  assert.equal(r.state,'testing_required');assert.deepEqual(r.missing,run);assert.equal(r.performancePlanEligible,false);
});
test('recent documented TFCL tests meet the gate even without Nolio',()=>{
  const r=evaluateTestingGate({...base,proofs:run.map(k=>proof(k))});
  assert.equal(r.state,'performance_ready');assert.equal(r.performancePlanEligible,true);
});
test('rich complete history can replace only individually reviewed equivalent efforts',()=>{
  const r=evaluateTestingGate({...base,history:'available_complete',proofs:run.map(k=>proof(k,'history_equivalent'))});
  assert.equal(r.state,'performance_ready');
  for(const source of ['record','model_only'] as const){
    const r=evaluateTestingGate({...base,history:'available_complete',proofs:run.map(k=>proof(k,source))});
    assert.deepEqual(r.missing,run);
  }
});
test('partial, unavailable or empty history never certifies historical equivalence',()=>{
  for(const history of ['partial','unavailable','empty','not_linked'] as const){
    assert.equal(evaluateTestingGate({...base,history,proofs:run.map(k=>proof(k,'history_equivalent'))}).state,'testing_required');
  }
});
test('individual missing sprint, stale effort, unreviewed QC, wrong athlete or conflict demand a targeted test',()=>{
  const rest=run.slice(1).map(k=>proof(k));
  for(const first of [{...proof(run[0]),review:'pending' as const},{...proof(run[0]),protocolAdmissible:false},
    {...proof(run[0]),athleteId:'other'},{...proof(run[0]),date:'2026-01-01'},{...proof(run[0]),date:'2026-12-18'}]){
    assert.deepEqual(evaluateTestingGate({...base,proofs:[first,...rest]}).missing,['run:sprint']);
  }
  const r=evaluateTestingGate({...base,proofs:[...run.map(k=>proof(k)),{...proof(run[0]),review:'conflict'}]});
  assert.deepEqual(r.conflicts,['run:sprint']);assert.equal(r.performancePlanEligible,false);
});
test('triathlon needs separate sport evidence and long-distance durability',()=>{
  const r=evaluateTestingGate({...base,disciplines:['run','bike','swim'],longDistance:true,proofs:run.map(k=>proof(k))});
  assert.ok(r.missing.includes('bike:critical'));assert.ok(r.missing.includes('swim:css'));assert.ok(r.missing.includes('run:durability'));
  assert.ok(r.missing.includes('bike:durability'));assert.equal(r.performancePlanEligible,false);
});
test('beginner/reprise must pass a suitable functional assessment, not mandatory maximal testing',()=>{
  const input={...base,purpose:'foundation' as const};
  assert.deepEqual(evaluateTestingGate(input).missing,['run:functional']);
  const r=evaluateTestingGate({...input,proofs:[proof('run:functional')]});
  assert.equal(r.state,'foundation_ready');assert.equal(r.foundationPlanEligible,true);assert.equal(r.performancePlanEligible,false);
});
test('no objective disciplines, unreviewed context or safety hold prevents generating either plan',()=>{
  for(const input of [{...base,disciplines:[]},{...base,contextReviewed:false},{...base,assessmentSafety:'defer' as const},{...base,assessmentSafety:'not_reviewed' as const}]){
    const r=evaluateTestingGate({...input,proofs:run.map(k=>proof(k))});
    assert.equal(r.state,'review_required');assert.equal(r.performancePlanEligible,false);assert.equal(r.foundationPlanEligible,false);
  }
});
