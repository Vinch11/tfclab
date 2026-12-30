/** Research-only, fail-closed comparison; no inference of physiological improvement. */
import { mechanicalReserveObservation } from "./mechanicalReserveObservation.mjs";

import {sameBikeSprintProtocol} from "./bikeSprintProtocol.mjs";
const nonblank = x => typeof x === "string" && x.trim() !== "";
const fields = Object.freeze(["deviceKey", "firmwareKey", "protocolVersion", "processingVersion", "calibrationProcedureKey"]);
const deny = reasons => Object.freeze({
  status:"abstain", reasons:Object.freeze(reasons), comparison:null,
  meaningfulChange:null, scientificCandidate:false, prescriptionAllowed:false,
  glycolyticIndex:null, goalFit:null, vlamax:null,
});

export function mechanicalReserveLongitudinalComparison(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return deny(["invalid_input"]);
  const {earlier, later} = input;
  const a = mechanicalReserveObservation(earlier);
  const b = mechanicalReserveObservation(later);
  const reasons = [];
  if (input.comparisonReviewed !== true) reasons.push("comparison_not_reviewed");
  if (a.status !== "descriptive_only") reasons.push("earlier_pair_not_eligible");
  if (b.status !== "descriptive_only") reasons.push("later_pair_not_eligible");
  if (reasons.length) return deny(reasons);
  if (earlier.sport==="bike"&&later.sport==="bike"&&!sameBikeSprintProtocol(earlier.short.sprintProtocol,later.short.sprintProtocol)) reasons.push("sprint_protocol_changed");
  if (earlier.sport !== later.sport) reasons.push("sport_mismatch");
  if (earlier.short.subjectKey !== later.short.subjectKey) reasons.push("subject_mismatch");
  if (earlier.short.assessmentKey === later.short.assessmentKey) reasons.push("same_assessment");
  if (earlier.short.contextKey !== later.short.contextKey) reasons.push("context_mismatch");
  const earlyKeys = new Set([earlier.short.effortKey, earlier.long.effortKey]);
  if ([later.short.effortKey, later.long.effortKey].some(k=>earlyKeys.has(k))) reasons.push("reused_effort");
  const end = [earlier.short.date, earlier.long.date].sort().at(-1);
  const start = [later.short.date, later.long.date].sort()[0];
  if (end >= start || earlier.asOf >= start) reasons.push("overlap_or_nonprospective_cutoff");
  for (const kind of ["short","long"]) {
    if (![earlier[kind],later[kind]].every(x=>fields.every(k=>nonblank(x[k])) && x.calibrationReviewed===true))
      reasons.push(kind+"_provenance_missing");
    else if (fields.some(k=>earlier[kind][k] !== later[kind][k]))
      reasons.push(kind+"_provenance_changed");
  }
  if (reasons.length) return deny(reasons);
  const x = a.observation, y = b.observation;
  // Arithmetic only; no direction-of-benefit, reference interval, or threshold.
  const shortChange=y.short.value-x.short.value;
  const longChange=y.long.value-x.long.value;
  const reserveChange=y.difference-x.difference;
  const ratioChange=y.shortToLongRatio-x.shortToLongRatio;
  if (![shortChange,longChange,reserveChange,ratioChange].every(Number.isFinite)) return deny(["invalid_derived_value"]);
  return Object.freeze({
    status:"descriptive_only", reasons:Object.freeze([]),
    comparison:Object.freeze({
      sport:earlier.sport, type:x.type, unit:x.unit, earlier:x, later:y,
      shortChange, longChange, reserveChange, ratioChange,
      uncertainty:"not_calibrated", evidenceStatus:"caller_attested_not_independently_verified"
    }),
    meaningfulChange:null, scientificCandidate:false, prescriptionAllowed:false,
    glycolyticIndex:null, goalFit:null, vlamax:null,
  });
}
