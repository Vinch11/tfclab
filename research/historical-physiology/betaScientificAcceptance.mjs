// Research-only candidate review contract. Trusted, independently audited
// evidence register required. Not a release API, UI gate, or proof of validity.
// Every number used for coaching must have a target/protocol-specific review.
const CATALOG = Object.freeze({
  run: ["critical_speed","d_prime","vma","vo2peak","lt1","lt2","mlss","vlamax","durability","tte","economy"],
  bike: ["critical_power","w_prime","pma","vo2peak","lt1","lt2","mlss","vlamax","durability","tte","economy"],
  swim: ["css","technique"],
});
const CORE = Object.freeze({run:["critical_speed","vma"],bike:["critical_power","pma"],swim:["css","technique"]});
const COMMON = ["measurement_provenance","sensor_and_protocol_qc","cold_start_testing",
  "missing_conflicting_or_stale_data","independent_evidence_and_dependency_deduplication",
  "compass_brief_ai_det_consistency","reference_based_limiter_agreement",
  "reference_based_plan_decision_agreement","valid_intensity_anchors",
  "dose_and_progression_checks","coach_review_and_no_publication"];
const nonempty = s => typeof s === "string" && s.trim() !== "";
const hash = s => typeof s === "string" && /^[a-f0-9]{64}$/i.test(s);
const own = (o,k) => Object.prototype.hasOwnProperty.call(o??{},k);

function metricFailure(row, core) {
  if (!row || typeof row !== "object") return "missing";
  if (!nonempty(row.targetDefinition) || !nonempty(row.protocol) ||
      !nonempty(row.population) || !nonempty(row.methodVersion)) return "target_not_defined";
  if (row.disposition === "abstain_testing") {
    if (core) return "essential_anchor_not_validated";
    if (row.numericForCoaching !== false || row.usedForLimiter !== false ||
        row.usedForPlan !== false || !nonempty(row.testOrAlternative) ||
        row.abstentionEvaluated !== true || !nonempty(row.evidenceRef))
      return "unsafe_abstention";
    return null;
  }
  // An accepted direct/protocol reference can be used without validating an
  // unrelated historical estimator, but its own protocol still needs review.
  if (!["validated_reference","validated_estimate","observed_performance"].includes(row.disposition))
    return "invalid_disposition";
  if (row.disposition === "observed_performance" && core) return "essential_anchor_not_validated";
  if (row.disposition === "observed_performance" &&
      (row.numericForCoaching !== false || row.usedForLimiter !== false || row.usedForPlan !== false))
    return "observation_used_as_physiology";
  if (row.disposition !== "observed_performance" &&
      (row.numericForCoaching !== true || typeof row.usedForLimiter !== "boolean" ||
       typeof row.usedForPlan !== "boolean")) return "use_not_defined";
  if (!hash(row.frozenProtocolHash) || !nonempty(row.evidenceRef) ||
      !nonempty(row.independentReviewRef) || row.reviewAccepted !== true ||
      row.referenceAdmissible !== true || row.protocolSpecific !== true ||
      row.scopeMatched !== true || row.heldOutAthletes !== true ||
      row.repeatabilityEvaluated !== true || row.individualErrorEvaluated !== true ||
      row.thresholdsPreregistered !== true || row.thresholdsPassed !== true)
    return "incomplete_validation";
  if (row.disposition === "validated_estimate" &&
      (row.externalCalibrationPassed !== true || row.comparedToBaseline !== true ||
       row.predictionIntervalCoveragePassed !== true || row.intervalWidthPassed !== true))
    return "estimate_uncertainty_not_validated";
  return null;
}
// This entry point inspects declarations only. Scientific acceptance belongs
// to the independent review of the underlying dated evidence.
function reviewResult(failures) {
  return {manifestComplete: failures.length === 0, candidate: false, failures, activationAllowed: false};
}

export function assessScientificBetaCandidate(manifest) {
  const failures = [];
  if (!manifest || typeof manifest !== "object") return reviewResult(["missing_manifest"]);
  const scope = manifest.scope;
  if (!Array.isArray(scope) || !scope.length || new Set(scope).size !== scope.length ||
      scope.some(x=>typeof x !== "string" || !own(CATALOG,x))) return reviewResult(["invalid_scope"]);
  if (!hash(manifest.candidateRevisionHash) || !nonempty(manifest.evidenceRegisterRef))
    failures.push("missing_frozen_candidate_or_evidence_register");
  for (const sport of scope) {
    for (const target of CATALOG[sport]) {
      const row = manifest.metrics?.[sport]?.[target];
      const problem = metricFailure(row,CORE[sport].includes(target));
      if (problem) failures.push(sport+":"+target+":"+problem);
    }
    if (manifest.longDistance === true && ["run","bike"].includes(sport) &&
        manifest.metrics?.[sport]?.durability?.disposition === "abstain_testing")
      failures.push(sport+":durability:long_distance_scope_not_supported");
    if (manifest.longDistance === true && ["run","bike"].includes(sport) &&
        manifest.metrics?.[sport]?.durability?.disposition === "observed_performance")
      failures.push(sport+":durability:long_distance_scope_not_supported");
  }
  if (typeof manifest.longDistance !== "boolean") failures.push("scope_distance_not_declared");
  for (const key of COMMON) {
    const evidence = manifest.systemChecks?.[key];
    if (evidence?.passed !== true || !nonempty(evidence?.reportRef)) failures.push("system:"+key);
  }
  if (manifest.coachBetaOnly !== true || manifest.noAutomaticProductionRelease !== true)
    failures.push("release_scope_not_restricted");
  return reviewResult(failures);
}
export {CATALOG,CORE,COMMON};
