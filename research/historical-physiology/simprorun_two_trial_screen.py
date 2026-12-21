#!/usr/bin/env python3
"""Exploratory TT interpolation, not physiological validation. Aggregate only."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import binomtest

SHA = "6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135"
KEYS = ["id", "group", "t_1000", "t_2000", "t_3000"]
DIST = np.array([1000., 2000., 3000.])
TOL = 20.

def positive(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and v > 0

def frac(flags):
    hits, n = int(np.sum(flags)), len(flags)
    ci = binomtest(hits, n).proportion_ci(method="exact")
    return {"hits": hits, "n": n, "fraction": hits/n, "exact95_descriptive": [ci.low, ci.high]}

def errors(e):
    if not len(e):
        return None
    b = float(np.mean(e))
    sd = float(np.std(e, ddof=1)) if len(e) > 1 else None
    return {"n": len(e), "mae": float(np.mean(abs(e))), "rmse": float(np.sqrt(np.mean(e**2))),
            "bias": b, "loa_descriptive": [b-1.96*sd,b+1.96*sd] if sd is not None else None,
            "max_abs": float(np.max(abs(e)))}

def score(p, y, interval):
    valid = np.isfinite(p)
    e = p - y
    out = {"point": errors(e[valid]), "abstentions": int((~valid).sum()), "within_20": frac(valid & (abs(e)<=TOL))}
    if interval:
        n = len(y)
        lo = np.full(n, np.nan)
        hi = np.full(n, np.nan)
        for h in range(n):
            cal = np.delete(e, h)
            if not valid[h] or not np.isfinite(cal).all():
                continue
            rank = math.ceil((len(cal)+1)*.90)
            if rank > len(cal):
                continue
            radius = np.sort(abs(cal))[rank-1]
            lo[h], hi[h] = p[h]-radius, p[h]+radius
        width = hi-lo
        ok = np.isfinite(width)
        out["intervals_n"] = int(ok.sum())
        out["coverage_internal"] = frac(ok & (lo<=y) & (y<=hi))
        out["median_width"] = float(np.median(width[ok])) if ok.any() else None
        out["max_width"] = float(np.max(width[ok])) if ok.any() else None
    else:
        out["interval_status"] = "not_available_prespecified_small_n"
    return out

def predict(times):
    a, _, b = times.T
    c = 2000/(b-a)
    d = 1000-c*a
    valid = (c>0)&np.isfinite(c)&(d>=0)&np.isfinite(d)
    m = np.where(valid,(a+b)/2,np.nan)
    return {"M":m, "B1":2*b/3, "B2":2000/((1000/a+3000/b)/2)}, c, d, valid

def main(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=SHA:
        raise ValueError("Source digest mismatch")
    wb = load_workbook(path,read_only=True,data_only=True)
    if wb.sheetnames!=["Sheet 1"]:
        raise ValueError("Unexpected workbook")
    w = wb["Sheet 1"]
    if (w.max_row,w.max_column)!=(30,40):
        raise ValueError("Unexpected dimensions")
    rows = iter(w.values)
    h = next(rows)
    if len(set(h))!=len(h) or not set(KEYS)<=set(h):
        raise ValueError("Unexpected schema")
    indexes = [h.index(k) for k in KEYS]
    rec = [tuple(row[i] for i in indexes) for row in rows]
    wb.close()
    if len(rec)!=29 or any(row[0] is None for row in rec) or len({row[0] for row in rec})!=29:
        raise ValueError("Unexpected subject linkage")
    tt = [r for r in rec if all(positive(v) for v in r[-3:])]
    sp = sum(r[1]=="sprint" for r in tt)
    en = sum(r[1]=="endurance" for r in tt)
    out={"source_sha256": SHA,"entrants":29,"complete":len(tt),"endurance_n":en,"sprint_n":sp,
         "scientificCandidate":False,"prescriptionAllowed":False,"testWaiverAllowed":False}
    if len(tt)!=20 or sp!=4 or en!=16:
        out["status"]="cohort_mismatch_no_evaluation"
        return out
    endurance = np.array([r[1]=="endurance" for r in tt])
    t = np.asarray([r[2:] for r in tt],float)
    del rec,tt
    speed = DIST/t
    if not np.all((speed>=1)&(speed<=10)) or not np.all(np.diff(t,axis=1)>0):
        out["status"]="units_or_order_qc_failed_no_evaluation"
        return out
    pred, c, d, valid = predict(t)
    y = t[:,1]
    out["primary"] = {k:score(p,y,True) for k,p in pred.items()}
    out["endurance_descriptive"] = {k:score(p[endurance],y[endurance],False) for k,p in pred.items()}
    c3=np.sum((t-t.mean(axis=1,keepdims=True))*(DIST-DIST.mean()),axis=1)/np.sum((t-t.mean(axis=1,keepdims=True))**2,axis=1)
    d3=DIST.mean()-c3*t.mean(axis=1)
    out["shared_effort_comparison_not_validation"]={"slope_kmh_two_minus_three": errors(((c-c3)*3.6)[valid]),
        "intercept_m_two_minus_three":errors((d-d3)[valid]),"three_point_nonpositive_slope":int((c3<=0).sum()),
        "three_point_negative_intercept":int((d3<0).sum())}
    m=out["primary"]["M"]
    if valid.all():
        m_mae=m["point"]["mae"]
        b2=out["primary"]["B2"]["point"]["mae"]
        b1=out["primary"]["B1"]["point"]["mae"]
        gain=b2-m_mae
        rel=gain/b2 if b2>0 else None
        out["increment_vs_B2"]={"gain_s":gain,"relative_gain":rel}
        out["screen"]={"n20_no_abstention":len(t)==20,"mae_le10":m_mae<=10,"gain_ge2s":gain>=2,
            "gain_ge10pct":rel is not None and rel>=.1,"beats_B1":m_mae<b1,"within20_ge90pct":m["within_20"]["fraction"]>=.90,
            "coverage_ge90pct":m["coverage_internal"]["fraction"]>=.90,
            "median_width_le40":m["median_width"] is not None and m["median_width"]<=40}
    else:
        out["screen"]={"n20_no_abstention":False,"status":"blocked_by_abstention"}
    out["status"]="evaluated_exploratory"
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("xlsx")
    print(json.dumps(main(p.parse_args().xlsx),sort_keys=True,indent=2,allow_nan=False))
