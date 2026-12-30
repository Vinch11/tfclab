// Research-only reference registry gate: source traceability is necessary,
// never sufficient to establish physiological validity or prescription eligibility.
const verifiedOrigins = new Set(["documented_protocol", "published_individual"]);
const text = v => typeof v === "string" && v.trim().length > 0;
const positive = v => typeof v === "number" && Number.isFinite(v) && v > 0;
const nonnegative = v => typeof v === "number" && Number.isFinite(v) && v >= 0;

/** Each object is a proposed *reference calculation*, not direct muscle flux.
 * The independent human review must check original evidence and protocol.
 * A boolean alone is not proof: this guard only specifies required fields.
 */
export function admitVLamaxReference(r) {
  const reasons = [];
  if (!r || typeof r !== "object") return {admitted:false,reasons:["missing_reference"],prescriptionEligible:false};
  if (!verifiedOrigins.has(r.origin) || r.scope !== "individual") reasons.push("not_individual_verified_origin");
  if (r.metric !== "blood_lactate_accumulation_rate" || r.unit !== "mmol/L/s") reasons.push("wrong_metric_or_unit");
  if (!["running","cycling"].includes(r.sport)) reasons.push("invalid_sport");
  if (!text(r.datasetKey) || !text(r.subjectKey) || !text(r.sessionKey) || !text(r.protocolKey)
    || !text(r.sourceLocator) || !text(r.recordLocator) || !text(r.reviewerKey) || r.sourceReviewed !== true)
    reasons.push("missing_traceability_or_review");
  if (r.origin === "published_individual" && !/^10\.\d{4,9}\/.+/.test(r.doi ?? "")) reasons.push("missing_doi");
  if (!["observed_sample","fitted_curve"].includes(r.peakMethod) ||
      !text(r.alacticMethod) || !text(r.deviceProtocol)) reasons.push("missing_protocol_definition");
  if (!nonnegative(r.preLactate) || !positive(r.peakLactate) || !positive(r.durationSec) ||
      !nonnegative(r.alacticSec) || !(r.peakLactate > r.preLactate) ||
      !(r.durationSec > r.alacticSec) || !positive(r.value) ||
      !Number.isInteger(r.reportedDecimals) || r.reportedDecimals < 0 || r.reportedDecimals > 6) {
    reasons.push("invalid_reference_values");
  } else {
    const derived = (r.peakLactate-r.preLactate)/(r.durationSec-r.alacticSec);
    // Rounding is explicit. No arbitrary clinical tolerance or silent correction.
    const rounding = 0.5*10**(-r.reportedDecimals) + 1e-8;
    if (Math.abs(derived-r.value) > rounding) reasons.push("reference_formula_mismatch");
  }
  // Source studies may use a different duration from the current recommended
  // protocol. Keep each sport + protocol + duration + alactic/peak method distinct.
  return {
    admitted: reasons.length === 0,
    reasons,
    stratum: reasons.length ? null : [r.sport,r.protocolKey,r.alacticMethod,r.peakMethod].join("|"),
    labelType:"protocol_reference_calculation",
    prescriptionEligible:false,
  };
}

/** For independent evaluation, keep all observations of a participant in a single
 * partition. subjectKey must be a reviewed cross-dataset pseudonymous identity
 * (not a local row number); unresolved identity is rejected. */
export function checkIndependentPartitions(rows) {
  const reasons = [], bySubject = new Map(), sessions = new Set();
  for (const r of rows) {
    if (!text(r?.subjectKey) || r.identityReviewed !== true ||
        !text(r.sessionKey) || !["calibration","validation"].includes(r.partition)) {
      reasons.push("unverified_identity_or_partition");
      continue;
    }
    if (bySubject.has(r.subjectKey) && bySubject.get(r.subjectKey) !== r.partition)
      reasons.push("athlete_leakage");
    bySubject.set(r.subjectKey,r.partition);
    const key = JSON.stringify([r.subjectKey,r.sessionKey]);
    if (sessions.has(key)) reasons.push("duplicate_reference_session");
    sessions.add(key);
  }
  if (!rows.some(r=>r?.partition==="calibration")||!rows.some(r=>r?.partition==="validation"))
    reasons.push("missing_independent_partition");
  return {independent: reasons.length===0, reasons:[...new Set(reasons)], prescriptionEligible:false};
}
