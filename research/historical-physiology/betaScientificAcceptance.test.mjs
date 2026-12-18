import test from "node:test";
import assert from "node:assert/strict";
import {assessScientificBetaCandidate,CATALOG,CORE,COMMON} from "./betaScientificAcceptance.mjs";

const hash="a".repeat(64);
const defined={targetDefinition:"synthetic target",protocol:"synthetic protocol",population:"synthetic scope",methodVersion:"v0"};
const validated={...defined,disposition:"validated_reference",numericForCoaching:true,usedForLimiter:true,usedForPlan:true,
  frozenProtocolHash:hash,evidenceRef:"fixture only",independentReviewRef:"fixture only",reviewAccepted:true,
  referenceAdmissible:true,protocolSpecific:true,scopeMatched:true,heldOutAthletes:true,
  repeatabilityEvaluated:true,individualErrorEvaluated:true,thresholdsPreregistered:true,thresholdsPassed:true};
const abstain={...defined,disposition:"abstain_testing",numericForCoaching:false,usedForLimiter:false,usedForPlan:false,
  testOrAlternative:"fixture approved test",abstentionEvaluated:true,evidenceRef:"fixture only"};
function fixture(scope=["run","bike","swim"]){
  const metrics={};
  for(const s of scope){
    metrics[s]={};
    for(const k of CATALOG[s]) metrics[s][k]={...(CORE[s].includes(k)?validated:abstain)};
  }
  return {scope,longDistance:false,metrics,candidateRevisionHash:hash,evidenceRegisterRef:"fixture",
    systemChecks:Object.fromEntries(COMMON.map(x=>[x,{passed:true,reportRef:"fixture only"}])),
    coachBetaOnly:true,noAutomaticProductionRelease:true};
}
test("complete declarations only qualify for independent review in each scope",()=>{
  for (const scope of [["run"], ["bike"], ["swim"], ["run","bike"], ["run","swim"],
                       ["bike","swim"], ["run","bike","swim"]]) {
    const m = fixture(scope);
    assert.deepEqual(assessScientificBetaCandidate(m),
      {manifestComplete:true,candidate:false,failures:[],activationAllowed:false});
  }
});
test("missing VLamax cannot be hidden",()=>{
  const m=fixture();delete m.metrics.bike.vlamax;
  assert.ok(assessScientificBetaCandidate(m).failures.includes("bike:vlamax:missing"));
});
test("experimental VLamax cannot inform limiters or plans",()=>{
  const m=fixture();m.metrics.bike.vlamax.usedForLimiter=true;m.metrics.run.vlamax.usedForPlan=true;
  const r=assessScientificBetaCandidate(m);
  assert.ok(r.failures.includes("bike:vlamax:unsafe_abstention"));
  assert.ok(r.failures.includes("run:vlamax:unsafe_abstention"));
});
test("abstention cannot replace minimum performance anchors",()=>{
  const m=fixture();m.metrics.run.critical_speed={...abstain};
  assert.ok(assessScientificBetaCandidate(m).failures.includes("run:critical_speed:essential_anchor_not_validated"));
});
test("experimental estimate without calibrated interval fails",()=>{
  const m=fixture();m.metrics.bike.vlamax={...validated,disposition:"validated_estimate",externalCalibrationPassed:true,comparedToBaseline:true};
  assert.ok(assessScientificBetaCandidate(m).failures.includes("bike:vlamax:estimate_uncertainty_not_validated"));
});
test("observed record cannot be relabelled reference anchor",()=>{
  const m=fixture();m.metrics.run.vma={...validated,disposition:"observed_performance"};
  assert.ok(assessScientificBetaCandidate(m).failures.includes("run:vma:essential_anchor_not_validated"));
});
test("long-distance scope needs independently accepted durability method",()=>{
  const m=fixture();m.longDistance=true;
  assert.ok(assessScientificBetaCandidate(m).failures.includes("bike:durability:long_distance_scope_not_supported"));
  m.metrics.run.durability={...validated};m.metrics.bike.durability={...validated};
  assert.equal(assessScientificBetaCandidate(m).manifestComplete,true);
  assert.equal(assessScientificBetaCandidate(m).candidate,false);
});
test("thresholds must be fixed in advance",()=>{
  const m=fixture();m.metrics.bike.pma.thresholdsPreregistered=false;
  assert.ok(assessScientificBetaCandidate(m).failures.includes("bike:pma:incomplete_validation"));
});
test("coach agreement not replaced by software success",()=>{
  const m=fixture();delete m.systemChecks.reference_based_plan_decision_agreement;
  assert.ok(assessScientificBetaCandidate(m).failures.includes("system:reference_based_plan_decision_agreement"));
});
test("malformed and unknown scopes fail closed",()=>{
  for(const m of [null,{}, {scope:["toString"]},{scope:["run","run"]},{scope:[["bike"]]}])
    assert.equal(assessScientificBetaCandidate(m).manifestComplete,false);
});
test("scope and population must match and external review ref required",()=>{
  const m=fixture();m.metrics.swim.css.scopeMatched=false;m.metrics.bike.critical_power.independentReviewRef="";
  const r=assessScientificBetaCandidate(m);
  assert.ok(r.failures.includes("swim:css:incomplete_validation"));
  assert.ok(r.failures.includes("bike:critical_power:incomplete_validation"));
});

test("missing anchors, unsafe use and missing independent reviews prevent handoff",()=>{
  const m = fixture(["bike"]);
  delete m.metrics.bike.critical_power;
  m.metrics.bike.tte.usedForLimiter = true;
  m.metrics.bike.vlamax.usedForPlan = true;
  delete m.systemChecks.reference_based_plan_decision_agreement;
  const result = assessScientificBetaCandidate(m);
  assert.equal(result.manifestComplete,false);
  assert.equal(result.candidate,false);
  assert.equal(result.activationAllowed,false);
  assert.deepEqual(new Set(result.failures),new Set([
    "bike:critical_power:missing","bike:tte:unsafe_abstention","bike:vlamax:unsafe_abstention",
    "system:reference_based_plan_decision_agreement"
  ]));
});
