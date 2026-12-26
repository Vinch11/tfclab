// Experimental ordinal evidence quality contract (NOT an accuracy probability).
// Quality is assessed for a metric, sport, target and date, not the athlete.
// The policy is deliberately fail-closed and not connected to the active app.
export const QUALITY_VERSION="tfcl-dqi-shadow-v1";
export const QUALITY_LABELS=Object.freeze({
  Q0:"Non disponible",Q1:"Fragile / non recevable",Q2:"Indicative",
  Q3:"Documentée",Q4:"Corroborée",
});
const sourceTypes=new Set(["direct_observation","protocol_reference","model_estimate","proxy"]);
const levels=new Set(["verified","limited","unknown","failed"]);
const checkedText=x=>typeof x==="string"&&x.trim().length>0;
const validValue=x=>typeof x==="number"&&Number.isFinite(x);
const criteria=["provenance","sensor","protocol","recency","context","reproducibility"];

/** Evidence assertions are to be derived by verified readers and reviewed
 * protocols, never user claims from an untrusted browser. This pure function
 * classifies those assertions; it does not verify references itself. */
export function assessTFCLQuality(input) {
  const grade=(quality,reasons,sourceKind=null)=>({
    version:QUALITY_VERSION,quality,label:QUALITY_LABELS[quality],reasons,
    sourceKind, scientificStatus:quality==="Q0"?"unavailable":describeScientificStatus(input),
    prescriptionEligible:false, // research-only: cannot activate plans
  });
  if(!input||!validValue(input.value)||!checkedText(input.metric)||
     !checkedText(input.sport)||!checkedText(input.unit)) return grade("Q0",["missing_or_invalid_value"]);
  const kind=sourceTypes.has(input.sourceKind)?input.sourceKind:null;
  if(!kind||input.identityVerified!==true||input.sportVerified!==true||input.unitVerified!==true)
    return grade("Q1",["unverified_source_identity_sport_or_unit"],kind);
  if(input.contradiction===true) return grade("Q1",["contradictory_evidence"],kind);
  const evidence=input?.criteria??{};
  if(criteria.some(k=>!levels.has(evidence[k]))) return grade("Q1",["unassessed_quality_dimension"],kind);
  if(criteria.some(k=>evidence[k]==="failed")) return grade("Q1",criteria.filter(k=>evidence[k]==="failed").map(k=>k+"_failed"),kind);
  // Unverified source or sensor cannot yield a high-quality observation.
  if(evidence.provenance==="unknown"||evidence.sensor==="unknown")
    return grade("Q1",["provenance_or_sensor_unknown"],kind);
  const critical=criteria.filter(k=>k!=="reproducibility");
  if(critical.some(k=>evidence[k]!=="verified"))
    return grade("Q2",critical.filter(k=>evidence[k]!=="verified").map(k=>k+"_limited"),kind);
  if(evidence.reproducibility==="verified"&&input.independentComparableEvidence===true)
    return grade("Q4",["documented_independent_evidence"],kind);
  return grade("Q3",["documented_but_repeatability_not_demonstrated"],kind);
}

/** The display keeps the origin and separate model validation label.
 * A grade never infers scientific status; a proxy is not a measurement of
 * the latent physiological construct; a calculation is not direct flux. */
export function describeScientificStatus(input) {
  if(!input||!sourceTypes.has(input.sourceKind))return "unavailable";
  if(input.sourceKind==="direct_observation")return "observed_variable";
  if(input.sourceKind==="protocol_reference")return "protocol_calculation";
  if(input.sourceKind==="proxy")return "indirect_indicator";
  const v=input.validation;
  if(v?.independentlyValidated===true&&v?.scopeMatches===true&&v?.versionMatches===true&&
     v?.individualUncertaintyCalibrated===true&&v?.reviewApproved===true)
    return "validated_estimation";
  return "unvalidated_estimation";
}
