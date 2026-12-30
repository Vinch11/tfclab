#!/usr/bin/env python3
"""Stage 80. Local paired TTF report and shared-input CS sensitivity; no row export."""
import hashlib
import json
import math
import statistics as st
import sys
from pathlib import Path
from openpyxl import load_workbook
from scipy.stats import binomtest

SHA = "e6f1d5994246ebb2ce6fd941ede1d6d31fe35f966f7a0db05607ee58fc0f135a"
EXPECTED = 27

def positive(x):
    return type(x) in (float,int) and math.isfinite(x) and x > 0

def metrics(errors, small, large):
    n = len(errors)
    if n < 2:
        raise ValueError("Insufficient pairs")
    bias = st.mean(errors)
    sd = st.stdev(errors)
    count1 = sum(abs(e) <= small + 1e-10 for e in errors)
    count2 = sum(abs(e) <= large + 1e-10 for e in errors)
    ci = binomtest(count2, n).proportion_ci(confidence_level=0.95,method="exact")
    return {"n":n,"missing_of_27":EXPECTED-n, "bias":bias,
            "mae":st.mean(abs(e) for e in errors),
            "median_absolute_error":st.median(abs(e) for e in errors),
            "rmse":math.sqrt(st.mean(e*e for e in errors)),
            "loa":[bias-1.96*sd,bias+1.96*sd],
            "tolerances":[small,large], "count_within":[count1,count2],
            "fraction_within_large":count2/n, "within_large_exact95":[ci.low,ci.high],
            "prediction_interval_coverage":None}

def main(path):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA:
        raise ValueError("Unexpected source digest")
    w = load_workbook(path,read_only=True,data_only=True)
    s = w["Supporting Information"]
    rows = list(s.values)
    w.close()
    h = rows[0]
    required = {0:"ID",14:"CTday2 (TTE)",15:"CTday3 (TTE)",
                16:"Delta (s) Day 2-Day 3",17:"Delta (s) Day 2-Day 3 abs",
                24:"Csnfam _linear_km_h",25:"Csnfam _linear_m_s",26:"Csfam_linear_km_h",
                27:"deltaCSlin",28:"deltaCSlin_abs",29:"Csfam_linear_m_s"}
    if any(h[i] != label for i,label in required.items()):
        raise ValueError("Unexpected columns")
    dat = rows[1:]
    ids = [r[0] for r in dat]
    if len(dat)!=EXPECTED or any(type(i) is not int for i in ids) or len(set(ids))!=EXPECTED:
        raise ValueError("Unexpected participant keys")
    ttf = [(r[14],r[15]) for r in dat if positive(r[14]) and positive(r[15])]
    errors = [a-b for a,b in ttf]
    t = metrics(errors,30,60)
    t["gates"] = {"all_pairs":len(ttf)==EXPECTED,"bias":abs(t["bias"])<=30,
                  "mae":t["mae"]<=60,"within_60s":t["fraction_within_large"]>=.90}
    # Additional provenance check after initial execution: source header sign is inverted.
    # This does not change primary errors recomputed from day2 and day3.
    t["source_signed_delta_matches_day2_minus_day3_n"] = sum(
        r[14]-r[15]==r[16] for r in dat if positive(r[14]) and positive(r[15]))
    t["source_signed_delta_matches_day3_minus_day2_n"] = sum(
        r[15]-r[14]==r[16] for r in dat if positive(r[14]) and positive(r[15]))
    t["source_absolute_delta_matches_n"] = sum(
        abs(r[14]-r[15])==r[17] for r in dat if positive(r[14]) and positive(r[15]))
    t["median_day2_seconds"]=st.median(a for a,b in ttf)
    t["median_day3_seconds"]=st.median(b for a,b in ttf)
    t["median_day3_minus_day2_seconds"]=st.median(b-a for a,b in ttf)
    ref = [b for a,b in ttf]
    baseline = [st.median(ref[:i]+ref[i+1:])-b for i,b in enumerate(ref)]
    base = metrics(baseline,30,60)
    cs = [(r[24],r[26]) for r in dat if positive(r[24]) and positive(r[26])]
    cs_err = [a-b for a,b in cs]
    c = metrics(cs_err,.5,1.0)
    # Document independently supplied equivalent units, not inferred order of trials.
    unit_pairs = [(r[k],r[m]) for r in dat for k,m in ((24,25),(26,29))
                  if positive(r[k]) and positive(r[m])]
    c["unit_pairs"] = len(unit_pairs)
    c["max_abs_unit_delta_kmh"] = max(abs(k-3.6*m) for k,m in unit_pairs)
    c["shared_reference_trials"]=3
    c["independent_cs_retest"]=False
    out={"source_sha256":SHA,"bytes":len(raw),"n_participants":len(dat),
         "ttf_day2_to_day3_seconds":t,
         "baseline_other_subjects_day3_median_seconds":base,
         "paired_mae_difference_identity_minus_baseline_seconds":t["mae"]-base["mae"],
         "cs_linear_nonfamiliarized_minus_familiarized_kmh":c,
         "conditional_day6_ttf":{"evaluated_n":0,"reason":"intensity-labelled columns do not identify day4-6 order"},
         "free_history_validation":False,"coach_decision_validation":False}
    print(json.dumps(out,indent=2,sort_keys=True,allow_nan=False))

if __name__=="__main__":
    main(sys.argv[1])
