"""Frozen exploratory screen; no participant-level outputs."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path

import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

SHA = "58f86bbc9421245c3a9b8adcf62c52ac70cc194429933fa2ef2855b030bfde4c"


def fail(message):
    raise SystemExit(message)


def read(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        fail("Source hash mismatch before parsing")
    w = load_workbook(path, read_only=True, data_only=True)
    s = w["Foglio1"]
    if (s.max_row, s.max_column) != (14, 77):
        fail("Source shape mismatch")
    expected = {1:"ID",2:"Age",7:"VAM",11:"VT2",36:"Distance",
                37:"Time",68:"Distance",69:"Time"}
    if any(s.cell(2,c).value != value for c,value in expected.items()):
        fail("Header mismatch")
    if s.cell(1,36).value != "TTE - CON" or s.cell(1,68).value != "TTE - PBC":
        fail("Condition mismatch")
    ids, values = set(), []
    errors = {"id":0,"age":0,"numeric":0,"order":0,
              "control_distance":0,"pbc_distance":0}
    discrepancies = [[], []]
    for row in s.iter_rows(min_row=3,values_only=True):
        ident, age, mas, vt2, dc, tc, dp, tp = [row[i-1] for i in expected]
        if ident is None or ident in ids:
            errors["id"] += 1
        ids.add(ident)
        match = re.fullmatch(r"(\d{2})-(\d{2})", str(age))
        if not match or int(match[1]) < 18 or int(match[2]) < int(match[1]):
            errors["age"] += 1
        if not all(isinstance(v,(float,int)) and not isinstance(v,bool) and math.isfinite(v) and v>0
                   for v in [mas,vt2,dc,tc,dp,tp]):
            errors["numeric"] += 1
            continue
        if vt2 > mas:
            errors["order"] += 1
        for k, (d,t) in enumerate([(dc,tc),(dp,tp)]):
            relative = abs(d - 1.1*mas/3.6*t)/(1.1*mas/3.6*t)
            discrepancies[k].append(relative)
            if relative > 0.03:
                errors[["control_distance","pbc_distance"][k]] += 1
        values.append([mas,vt2/mas,tc,tp])
    w.close()
    if any(errors.values()) or len(values)!=12:
        fail(json.dumps({"score":"not_run","eligibility_errors":errors,"n_rows":len(values)}))
    return np.array(values), {"n":12,"eligibility_errors":errors,
            "max_relative_distance_error_pct":[100*max(v) for v in discrepancies]}


def ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,
            float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]


def frac(k,n):
    return {"count":int(k),"n":n,"fraction":float(k/n),"ci95_exact_descriptive":ci(k,n)}


def fit_predict(x,y,train,test,columns):
    features = np.column_stack([np.ones(len(x)),x[:,columns]])
    if np.linalg.matrix_rank(features[train]) != features.shape[1]:
        fail("Rank deficient training design")
    coef = np.linalg.lstsq(features[train],y[train],rcond=None)[0]
    return float(features[test] @ coef)


def loao(x,y,columns):
    idx = np.arange(len(y))
    preds, radii = [], []
    for i in idx:
        train = idx[idx!=i]
        preds.append(fit_predict(x,y,train,i,columns))
        residuals = [abs(fit_predict(x,y,train[train!=j],j,columns)-y[j])
                     for j in train]
        rank = min(len(residuals),math.ceil(.90*(len(residuals)+1)))
        radii.append(sorted(residuals)[rank-1])
    return np.array(preds),np.array(radii)


def metrics(y,p,r=None):
    e=p-y
    ae=np.abs(e)
    n=len(y)
    result={"MAE_s":float(np.mean(ae)),"RMSE_s":float(np.sqrt(np.mean(e**2))),
            "bias_s":float(np.mean(e)),"max_abs_s":float(np.max(ae)),
            "median_abs_relative_pct":float(100*np.median(ae/y)),
            "within_30s":frac(np.count_nonzero(ae<=30),n)}
    if r is not None:
        result.update({"coverage":frac(np.count_nonzero(ae<=r),n),
                       "median_interval_width_s":float(np.median(2*r))})
    return result


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    args=parser.parse_args()
    a,eligibility=read(args.source)
    x,y,z=a[:,:2],a[:,2],a[:,3]
    primary,secondary={},{}
    for model,columns in {"B0":[],"B1":[0],"M1":[1],"M2":[0,1]}.items():
        p,r=loao(x,y,columns)
        primary[model]=metrics(y,p,r)
        secondary[model]=metrics(z,p,r)
    m=primary["M2"]
    best=min(["B0","B1","M1"],key=lambda k:primary[k]["MAE_s"])
    gain=primary[best]["MAE_s"]-m["MAE_s"]
    relative=100*gain/primary[best]["MAE_s"]
    gates={"n_12":len(y)==12,"mae_20s":m["MAE_s"]<=20,
           "gain_10pct":relative>=10,"within_30s_10":m["within_30s"]["count"]>=10,
           "bias_10s":abs(m["bias_s"])<=10,"max_60s":m["max_abs_s"]<=60,
           "coverage_11":m["coverage"]["count"]>=11,
           "width_60s":m["median_interval_width_s"]<=60}
    # Signed paired contrast PBC minus control; control is denominator for relative difference.
    contrast=metrics(y,z)
    print(json.dumps({"source_sha256":SHA,"version":"denardi-tte-aerobic-v1",
                      "eligibility":eligibility,"primary_control":primary,
                      "best_baseline":best,"gain_s":gain,"gain_pct":relative,
                      "exploratory_gates":gates,"gates_passed":sum(gates.values()),
                      "secondary_pbc_fixed_control_models":secondary,
                      "paired_pbc_minus_control_not_temporal":contrast,
                      "candidate":False},sort_keys=True,indent=2))


if __name__=="__main__":
    main()
