/**
 * Research-only observation for TFCL G-Index candidate inputs.
 * No science admission, no metabolic inference, no plan integration.
 * The caller's attestations are unverified: this is not an evidence reader.
 */
import {bikeSprintProtocol,bikeSprintTrialStatus} from "./bikeSprintProtocol.mjs";
const POLICIES = Object.freeze({
  run: Object.freeze({shortMetric: "MSS", longMetric: "vVO2max", shortMethod: "radar_maximal_sprint", longMethod: "gas_exchange_vvo2max", unit: "km/h", reserve: "ASR"}),
  bike: Object.freeze({shortMetric: "MPP", longMetric: "MAP", shortMethod: "validated_maximal_sprint_power", longMethod: "gas_exchange_map", unit: "W", reserve: "APR"}),
});
// Conservative pilot pairing rule, NOT physiological expiration or validation.
export const MAX_PAIR_GAP_DAYS = 14;
const DAY_MS = 86400000;
const nonblank = x => typeof x === "string" && x.trim() !== "";
function dateMs(x) {
  if (typeof x !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return NaN;
  const ms = Date.parse(x + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === x ? ms : NaN;
}
const deny = reasons => Object.freeze({
  status: "abstain", reasons: Object.freeze(reasons), observation: null,
  scientificCandidate: false, prescriptionAllowed: false,
  goalFit: null, glycolyticIndex: null, vlamax: null,
});

export function mechanicalReserveObservation(input) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return deny(["invalid_input"]);
  if (!Object.hasOwn(POLICIES, input.sport)) return deny(["unsupported_sport"]);
  const p = POLICIES[input.sport];
  const s = input.short, l = input.long;
  if (!s || typeof s !== "object" || Array.isArray(s) || !l || typeof l !== "object" || Array.isArray(l)) return deny(["missing_anchor"]);
  const reasons = [];
  if (input.pairReviewed !== true) reasons.push("pair_not_reviewed");
  if (s.metric !== p.shortMetric || l.metric !== p.longMetric) reasons.push("wrong_anchor");
  if (s.method !== p.shortMethod || l.method !== p.longMethod) reasons.push("unsupported_method");
  if (s.sport !== input.sport || l.sport !== input.sport) reasons.push("sport_mismatch");
  if (s.unit !== p.unit || l.unit !== p.unit) reasons.push("unit_mismatch");
  if (![s.value,l.value].every(v => typeof v === "number" && Number.isFinite(v) && v > 0)) reasons.push("invalid_value");
  for (const [field, reason] of [["subjectKey","subject_mismatch"], ["assessmentKey","assessment_mismatch"], ["contextKey","context_mismatch"]]) {
    if (!nonblank(s[field]) || !nonblank(l[field]) || s[field] !== l[field]) reasons.push(reason);
  }
  if (!nonblank(s.effortKey) || !nonblank(l.effortKey) || s.effortKey === l.effortKey) reasons.push("independent_efforts_required");
  if (![s,l].every(a => a.source === "protocol_test" && a.protocolReviewed === true && a.maximalConfirmed === true && a.signalReviewed === true && a.freshConfirmed === true)) reasons.push("unconfirmed_protocol");
  if (input.sport==="bike"&&bikeSprintTrialStatus(s)!=="declared_protocol_and_trial_not_independently_verified") reasons.push(bikeSprintTrialStatus(s));
  if (s.repeatedSprintReviewed !== true) reasons.push("unconfirmed_sprint");
  const sd = dateMs(s.date), ld = dateMs(l.date), cutoff = dateMs(input.asOf);
  if (![sd,ld,cutoff].every(Number.isFinite)) reasons.push("invalid_date");
  else {
    if (sd > cutoff || ld > cutoff) reasons.push("future_anchor");
    if (Math.abs(sd-ld)/DAY_MS > MAX_PAIR_GAP_DAYS) reasons.push("pair_gap");
  }
  if (reasons.length) return deny(reasons);
  if (s.value <= l.value) return deny(["nonpositive_reserve"]);
  const delta = s.value-l.value;
  const ratio = s.value/l.value;
  if (!Number.isFinite(delta) || !Number.isFinite(ratio)) return deny(["invalid_derived_value"]);
  // Strict output allowlist: no athlete, effort or context keys; no input passthrough.
  const short = Object.freeze({metric:p.shortMetric, value:s.value, unit:p.unit, date:s.date, method:p.shortMethod,...(input.sport==="bike"?{sprintProtocol:bikeSprintProtocol(s.sprintProtocol),sprintTrialStatus:"observed_valid"}:{})});
  const long = Object.freeze({metric:p.longMetric, value:l.value, unit:p.unit, date:l.date, method:p.longMethod});
  return Object.freeze({
    status: "descriptive_only", reasons: Object.freeze([]),
    observation: Object.freeze({
      sport:input.sport, type:p.reserve, short, long, difference:delta, unit:p.unit,
      shortToLongRatio:ratio, pairGapDays:Math.abs(sd-ld)/DAY_MS,
      asOf:input.asOf, shortAgeDays:(cutoff-sd)/DAY_MS, longAgeDays:(cutoff-ld)/DAY_MS,
      uncertainty:"not_calibrated", evidenceStatus:"caller_attested_not_independently_verified",
    }),
    scientificCandidate:false, prescriptionAllowed:false,
    goalFit:null, glycolyticIndex:null, vlamax:null,
  });
}
