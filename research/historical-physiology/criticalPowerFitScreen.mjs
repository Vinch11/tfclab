/** Research-only descriptive screen, specific to the Triska 12/7/3-minute
 * laboratory cycling power vs inverse-time fit. Not a CP estimator, fit
 * verification, test recommendation, DQI grade or reproducibility test.
 */
const CP_THRESHOLD_PERCENT=2;
const WPRIME_THRESHOLD_PERCENT=10;
const positive = x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const nonnegative=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0;
const deny=reasons=>Object.freeze({
  status:"abstain", reasons:Object.freeze(reasons), observation:null,
  repeatability:"not_established", physiologicalValidity:"not_established",
  dqiGrade:null, scientificCandidate:false,prescriptionAllowed:false,
  retestRecommendation:null,
});
function item(value,se,unit,limit){
  const percent=100*(se/value);
  if (!Number.isFinite(percent))return null;
  return Object.freeze({value,unit,standardError:se,standardErrorPercent:percent,
    screenLimitPercent:limit,screen:percent<=limit?"within_exploratory_limit":"above_exploratory_limit"});
}
export function criticalPowerFitScreen(x) {
  if(!x||typeof x!=="object"||Array.isArray(x))return deny(["invalid_input"]);
  const reasons=[];
  if(x.sport!=="bike"||x.setting!=="laboratory")reasons.push("scope_mismatch");
  if(x.fitMethod!=="power_vs_inverse_time_ols"||x.standardErrorMethod!=="parameter_regression_se")
    reasons.push("fit_method_mismatch");
  if(x.protocol!=="12_7_3_min_tt_60min_rest")reasons.push("protocol_mismatch");
  if(x.source!=="protocol_test"||x.protocolReviewed!==true||x.fitReviewed!==true)
    reasons.push("unreviewed_fit");
  if(x.subjectLinked!==true||x.sensorReviewed!==true||x.maximalEffortsReviewed!==true)
    reasons.push("unreviewed_evidence");
  if(x.cp?.unit!=="W"||x.wPrime?.unit!=="J")reasons.push("unit_mismatch");
  if(!positive(x.cp?.value)||!positive(x.wPrime?.value)||!nonnegative(x.cp?.standardError)||!nonnegative(x.wPrime?.standardError))
    reasons.push("invalid_measurement");
  if(reasons.length)return deny(reasons);
  const cp=item(x.cp.value,x.cp.standardError,"W",CP_THRESHOLD_PERCENT);
  const wPrime=item(x.wPrime.value,x.wPrime.standardError,"J",WPRIME_THRESHOLD_PERCENT);
  if(!cp||!wPrime)return deny(["nonfinite_derived_value"]);
  return Object.freeze({
    status:"descriptive_only",reasons:Object.freeze([]),
    observation:Object.freeze({cp,wPrime,
      combinedScreen:[cp,wPrime].every(v=>v.screen==="within_exploratory_limit")?"within_exploratory_limits":"one_or_more_above_exploratory_limits",
      source:"caller_attested_not_independently_verified",
      interpretation:"within_fit_error_only_not_longitudinal_uncertainty",
      protocol:"12_7_3_min_tt_60min_rest", scope:"laboratory_cycling_only"}),
    repeatability:"not_established",physiologicalValidity:"not_established",
    dqiGrade:null,scientificCandidate:false,prescriptionAllowed:false,
    retestRecommendation:null,
  });
}
