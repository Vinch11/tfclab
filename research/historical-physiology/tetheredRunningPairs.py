"""Step 82: aggregate-only corrected Sousa 2026 pair audit. Python 3, openpyxl, scipy."""
import hashlib
import json
import math
import statistics as st
import sys
from pathlib import Path
import openpyxl
from scipy.stats import binomtest

EXPECTED_SHA = "e95871d0dc9bb8c357126827426824383ac06c794192eeb1831bdced1e6eb2bf"

def rows(sheet, start, end, ids):
    result = []
    seen = set()
    for i in range(start, end + 1):
        row = tuple(c.value for c in sheet[i])
        keys = [row[j - 1] for j in ids]
        if keys[0] is None or any(k != keys[0] for k in keys) or keys[0] in seen:
            raise ValueError("Invalid pair alignment or duplicate")
        seen.add(keys[0])
        result.append(row)
    return result

def finite(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and v > 0

def compare(data, alternative, reference, tolerance, expected):
    pairs = [(r[alternative - 1], r[reference - 1]) for r in data
             if finite(r[alternative - 1]) and finite(r[reference - 1])]
    n = len(pairs)
    if n < 2:
        return {"expected": expected, "n": n, "excluded": expected - n, "status": "insufficient"}
    errors = [a-b for a,b in pairs]
    mae = st.mean(abs(e) for e in errors)
    bias = st.mean(errors)
    sd = st.stdev(errors)
    hits = sum(abs(e) <= tolerance for e in errors)
    ci = binomtest(hits,n).proportion_ci(confidence_level=.95,method="exact")
    ref_sum = sum(b for _, b in pairs)
    loo = st.mean(abs((ref_sum-b)/(n-1)-b) for _, b in pairs)
    return {
        "expected": expected, "n": n, "excluded": expected-n, "tolerance": tolerance,
        "bias": bias, "MAE": mae, "RMSE": math.sqrt(st.mean(e*e for e in errors)),
        "loa_95_descriptive": [bias-1.96*sd,bias+1.96*sd],
        "max_absolute_error": max(abs(e) for e in errors),
        "within_tolerance": hits, "coverage_exact_95": [ci.low,ci.high],
        "LOO_reference_mean_MAE": loo,
        "screen": {"complete":n==expected,"MAE":mae<=tolerance,
                   "bias":abs(bias)<=tolerance/2,"coverage":hits/n>=.9,"beats_LOO":mae<loo}
    }

def main(path):
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    if digest!=EXPECTED_SHA:
        raise ValueError("Source hash mismatch")
    w=openpyxl.load_workbook(path,data_only=True,read_only=True)
    s1,s2=w["Experiment 1"],w["Experiment 2"]
    assert (s1.max_row,s1.max_column)==(12,13)
    assert (s2.max_row,s2.max_column)==(10,12)
    assert [s1.cell(3,i).value for i in (4,5,9,10)]==["EP","WEP","EP","WEP"]
    assert [s2.cell(2,i).value for i in (3,4,5,6,7,8,10,11,12)]==[
        "EP (W/kg)","WEP (J/kg)","CP1 (W/kg)","W'1 (J/kg)","CP2 (W/kg)","W' (J/kg)",
        "VO2maxINC (ml/kg/min)","VO2maxVB (ml/kg/min)","VO2max AO3 (ml/kg/min)"]
    p1=rows(s1,4,12,(2,7,12))
    p2=rows(s2,3,10,(2,))
    results={}
    for name,d,a,b,t,n in [
        ("repeat_EP",p1,9,4,.15,9),("repeat_WEP",p1,10,5,30,9),
        ("EP_CP1",p2,3,5,.15,8),("EP_CP2",p2,3,7,.15,8),
        ("WEP_W1",p2,4,6,30,8),("WEP_W2",p2,4,8,30,8),
        ("CP2_CP1_shared",p2,7,5,.15,8),
        ("VO2_AO3_INC",p2,12,10,5,8),("VO2_AO3_VB",p2,12,11,5,8),
        ("VO2_VB_INC",p2,11,10,5,8)]:
        results[name]=compare(d,a,b,t,n)
    results["repeat_VO2"]={"expected":9,"n":0,"excluded":9,"status":"not supplied"}
    print(json.dumps({"sha256":digest,"results":results},sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":
    main(Path(sys.argv[1]))
