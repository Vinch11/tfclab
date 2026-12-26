"""Research only: reconstruct apparent OLS inverse and repeat TTE moments.
No participant-level data, no production imports, no predictive intervals.
Röhrs et al. (2026) doi:10.1007/s00421-026-06444-x, tables 1–3.
Faude et al. (2017) doi:10.1139/apnm-2016-0375, public abstract.
"""
import json
from math import sqrt, isfinite
from scipy.stats import t as student_t

def partial(b, se, n, r2_reduced, r2_full):
    if not (isinstance(n, int) and n > 4 and all(map(isfinite, (b, se, r2_reduced, r2_full))) and
            se > 0 and 0 <= r2_reduced <= r2_full < 1):
        raise ValueError("invalid regression summary")
    t = b/se
    r = t/sqrt(t*t+n-4)
    delta = r2_full-r2_reduced
    part = delta/(1-r2_reduced)
    difference = abs(r*r-part)
    return dict(r_partial=r, r2_partial_t=r*r, r2_partial_r2=part,
                difference=difference, coherent=difference<=.02)

def inverse_one(b, se, beta, sd_x, n, reduced, full):
    p = partial(b, se, n, reduced, full)
    if not (isfinite(beta) and beta != 0 and isfinite(sd_x) and sd_x>0 and b*beta>0):
        raise ValueError("invalid standardized coefficient or SD")
    q = (full-reduced)/(beta*beta)
    p["residual_fraction_x"] = q
    if not p["coherent"] or not 0 <= q <= 1:
        return {**p, "inverse_rmse":None, "baseline_rmse":None}
    baseline = sd_x*sqrt((n-1)/n*q)
    inv = baseline*sqrt(1-p["r2_partial_r2"])
    return {**p, "inverse_rmse":inv, "baseline_rmse":baseline}

def repeat_tte(n, m1, m2, sd2, lo, hi, confidence=.95):
    if not (isinstance(n,int) and n>1 and all(map(isfinite,(m1,m2,sd2,lo,hi,confidence))) and
            m1>0 and m2>0 and sd2>=0 and lo<hi and 0<confidence<1):
        raise ValueError("invalid repeat summary")
    diff=m2-m1
    if abs((lo+hi)/2-diff)>.11:
        raise ValueError("asymmetric CI relative to reported mean difference")
    sd_diff=(hi-lo)/2/student_t.ppf((1+confidence)/2,n-1)*sqrt(n)
    # Error orientation: prediction minus visit 2 reference, not V2 minus V1.
    bias=-diff
    rmse=sqrt(bias*bias+(n-1)/n*sd_diff**2)
    baseline=sqrt(bias*bias+(n-1)/n*sd2**2)
    return dict(conditional_on_paired_t_ci=True, confidence=confidence,
                sd_diff=sd_diff, bias=bias, rmse_persistence=rmse, rmse_constant=baseline,
                agreement_lo=bias-1.96*sd_diff, agreement_hi=bias+1.96*sd_diff,
                gain_rmse=baseline-rmse)

# Aggregate published values; no row refers to a person.
ROWS = [
    ("LT1", "vLapeak", -.803,.135,-.224,.13,.704,.753),
    ("LT1", "vLamax_blood", -.681,.119,-.216,.14,.704,.750),
    ("LT2", "vLapeak", -.900,.134,-.226,.13,.754,.804),
    ("LT2", "vLamax_blood", -.727,.120,-.207,.14,.754,.796),
]

def main():
    report={"single_threshold_inverse": [
        dict(threshold=threshold, marker=marker, **inverse_one(b,se,beta,sd,182,reduced,full))
        for threshold,marker,b,se,beta,sd,reduced,full in ROWS],
        "repeat_tte_abstract_95":repeat_tte(21,50.8,48.2,16.7,-7.8,2.6),
        "repeat_tte_if_90_sensitivity":repeat_tte(21,50.8,48.2,16.7,-7.8,2.6,.90),
        "historical_model_admitted":False, "coach_decisions_admitted":False}
    print(json.dumps(report,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
