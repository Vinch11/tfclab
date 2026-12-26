"""Research only, Clark 2014 S1. Aggregate output only; no row values/IDs.
Run: python research/historical-physiology/clarkTtEconomyPilot.py /private/source.pdf
Requires pdfplumber, numpy, scipy. No network or writes.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import sys
import numpy as np
from scipy.stats import beta
import pdfplumber

SHA = "2645bf86505f32908e43e044095720d30391fa9189b527978b0603ebeae2d2d8"
MODELS = {"B0": (), "B1": ("tt",), "B2": ("tt",),
          "M1": ("tt", "ppo"), "M2": ("tt", "ppo", "ge"),
          "M3": ("tt", "ge")}
GROUPS = {"short": 9, "long": 10}
# (page zero-based, header y, visit)
LAYOUT = {"short": [(1,65.8,1),(1,321.8,2),(2,65.8,3),(2,346.2,4)],
          "long": [(3,65.8,1),(3,336.8,2),(4,65.8,3),(4,336.8,4)]}
PUBLISHED = {"short": {"pre": (279,341),"post": (291,353)},
             "long": {"pre": (277,337),"post": (296,362)}}

class Stop(Exception):
    pass

def require(condition, reason):
    if not condition:
        raise Stop(reason)

def plain_number(s):
    if not re.fullmatch(r"[+-]?[0-9]+(?:\.[0-9]+)?%?", s):
        return None
    return float(s.rstrip("%"))

def read_cell(words, xlo, xhi):
    cells = [w["text"] for w in words if xlo <= w["x0"] < xhi]
    return plain_number(cells[0]) if len(cells) == 1 else None

def is_positive(x):
    return x is not None and math.isfinite(x) and x > 0

def pdf_tables(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest() == SHA, "SOURCE_HASH_MISMATCH")
    tables = {}
    with pdfplumber.open(path) as pdf:
        require(len(pdf.pages) == 5, "PAGE_COUNT")
        for group, layout in LAYOUT.items():
            n = GROUPS[group]
            for pg, y, visit in layout:
                words = pdf.pages[pg].extract_words(x_tolerance=1, y_tolerance=2)
                hdr = " ".join(w["text"].upper() for w in words if abs(w["top"]-y) <= 0.6)
                require(all(s in hdr for s in ["NAME","AGE","PPO","TT","EFF"]), "HEADER_MISMATCH")
                rows = {}
                for line in range(1, n+1):
                    ws = [w for w in words if abs(w["top"]-(y+15*line)) <= 0.6]
                    keys = [w["text"] for w in ws if w["x0"] < 45]
                    require(len(keys) == 1, "ROW_KEY_MISSING_OR_AMBIGUOUS")
                    key = keys[0]  # transient local only
                    require(key not in rows, "ROW_KEY_DUPLICATE")
                    a = read_cell(ws, 50,85)
                    require(a is not None and a.is_integer(), "AGE_UNREADABLE")
                    rows[key] = {"age": int(a), "ppo": read_cell(ws,200,239),
                                 "tt": read_cell(ws,520,560), "ge": read_cell(ws,705,740)}
                tables[group,visit] = rows
    return tables

def cohort(tables):
    people = []
    audit = {"source_rows": 0, "source_people": 0, "adult_complete": 0,
             "excluded_minor": 0, "excluded_incomplete": 0, "group_counts": {},
             "published_mean_checks": 0}
    ge = []
    for group, n in GROUPS.items():
        series = [tables[group,v] for v in range(1,5)]
        keys = set(series[0])
        require(len(keys)==n and all(set(s)==keys for s in series), "VISIT_KEYS_NOT_BIJECTIVE")
        audit["source_people"] += n
        audit["source_rows"] += n*4
        for phase,(tt,ppo) in PUBLISHED[group].items():
            for field,val in [("tt",tt),("ppo",ppo)]:
                raw = [r[field] for visit in ((0,1) if phase=="pre" else (3,))
                       for r in series[visit].values()]
                require(all(is_positive(x) for x in raw), "PUBLISHED_MEAN_MISSING")
                require(abs(float(np.mean(raw))-val)<=1, "PUBLISHED_MEAN_MISMATCH_"+group+"_"+phase+"_"+field)
                audit["published_mean_checks"] += 1
        included = 0
        for key in series[0]:  # PDF reading order, no key output
            records = [s[key] for s in series]
            require(len({r["age"] for r in records})==1, "AGE_CONFLICT")
            if records[0]["age"] < 18:
                audit["excluded_minor"] += 1
                continue
            if not (all(is_positive(r["tt"]) for r in records)
                    and all(is_positive(records[j][m]) for j in (0,2) for m in ("ppo","ge"))):
                audit["excluded_incomplete"] += 1
                continue
            ge.extend(records[j]["ge"] for j in (0,2))
            people.append((group, records))
            included += 1
        audit["group_counts"][group] = included
    audit["adult_complete"] = len(people)
    require(len(people)>=12, "ADULT_COMPLETE_N_BELOW_12")
    if all(0<x<1 for x in ge):
        factor = 100
    elif all(1<x<100 for x in ge):
        factor = 1
    else:
        raise Stop("GE_MIXED_OR_INVALID_UNIT")
    for _,rows in people:
        for j in range(4):
            if is_positive(rows[j]["ge"]):
                rows[j]["ge"] *= factor
    audit["ge_fraction_to_percent"] = factor == 100
    return people,audit

def predict(model, train, row):
    if model == "B1":
        return row["tt"]
    y = np.array([b["tt"] for a,b in train])
    if model == "B0":
        return float(y.mean())
    cols = MODELS[model]
    X = np.array([[a[c] for c in cols] for a,b in train])
    center, sd = X.mean(0), X.std(0)
    require(np.all(sd>0), "CONSTANT_TRAIN_COLUMN")
    A = np.column_stack((np.ones(len(X)), (X-center)/sd))
    coeff, _, rank, _ = np.linalg.lstsq(A,y,rcond=None)
    require(rank==A.shape[1], "RANK_DEFICIENT")
    query = np.r_[1, (np.array([row[c] for c in cols])-center)/sd]
    return float(query@coeff)

def exact_interval(k,n):
    if n==0:
        return None
    return [0 if not k else float(beta.ppf(.025,k,n-k+1)*100),
            100 if k==n else float(beta.ppf(.975,k+1,n-k)*100)]

def evaluate(people, model):
    n = len(people)
    pred, truth, widths, covered = [], [], [], []
    for i,(_, rows) in enumerate(people):
        training = [(rs[0],rs[1]) for j,(_,rs) in enumerate(people) if i!=j]
        p = predict(model,training,rows[2])
        require(is_positive(p), "NONPOSITIVE_PREDICTION")
        y = rows[3]["tt"]
        pred.append(p); truth.append(y)
        residuals=[]
        for k, (a,b) in enumerate(training):
            h = predict(model, [pair for j,pair in enumerate(training) if j!=k], a)
            require(is_positive(h), "NONPOSITIVE_CALIBRATION_PREDICTION")
            residuals.append(abs(b["tt"]-h)/h)
        rank = math.ceil((len(residuals)+1)*.9)
        if rank<=len(residuals):
            r=sorted(residuals)[rank-1]
            widths.append(200*r)
            covered.append(abs(y-p)<=r*p)
    e=np.array(pred)-np.array(truth)
    rel=100*e/np.array(truth); absrel=np.abs(rel)
    within=int(np.sum(absrel<=2)); k=int(sum(covered)); m=len(covered)
    return {"n":n,"mae_W":float(np.mean(np.abs(e))),"rmse_W":float(np.sqrt(np.mean(e**2))),
            "bias_W":float(np.mean(e)), "bias_pct":float(np.mean(rel)), "mape_pct":float(np.mean(absrel)),
            "within_2pct_n":within,"within_2pct_ci95_pct":exact_interval(within,n),
            "max_abs_pct":float(max(absrel)), "interval_n":m, "covered_n":k,
            "coverage_ci95_pct":exact_interval(k,m),
            "median_width_pct":float(np.median(widths)) if m else None}

def repeat(people):
    ans={}
    for metric in ("tt","ppo","ge"):
        pairs=[(rs[0][metric],rs[1][metric]) for _,rs in people if all(is_positive(rs[j][metric]) for j in (0,1))]
        a,b=np.array(pairs).T
        ans[metric]={"n":len(a),"mae":float(np.mean(abs(b-a))),"bias":float(np.mean(b-a)),
                     "approx_cv_pct":float(np.std(np.log(b/a),ddof=1)*100/math.sqrt(2))}
    return ans

def main(path):
    people,audit=cohort(pdf_tables(path))
    results={model:evaluate(people,model) for model in MODELS}
    m=results["M2"]; n=m["n"]
    best=min(results["B1"]["mae_W"],results["B2"]["mae_W"])
    gain_m1=100*(1-m["mae_W"]/results["M1"]["mae_W"])
    gain_base=100*(1-m["mae_W"]/best)
    gates={"mape_le_2":m["mape_pct"]<=2, "abs_bias_le_1":abs(m["bias_pct"])<=1,
           "within_2_ge_80pct":m["within_2pct_n"]/n>=.8, "max_le_4":m["max_abs_pct"]<=4,
           "coverage_ge_90pct":m["interval_n"]>0 and m["covered_n"]/m["interval_n"]>=.9,
           "width_le_4pct":m["median_width_pct"] is not None and m["median_width_pct"]<=4,
           "intervals_all":m["interval_n"]==n, "mae_gain_ge_10pct_both":gain_m1>=10 and gain_base>=10}
    return {"status":"exploratory_only","protocol":"v2_provenance_only","sha256":SHA,"audit":audit,
            "repeat_preblock":repeat(people),"models":results,
            "M2_gain_pct_vs_M1":gain_m1,"M2_gain_pct_vs_best_B1_B2":gain_base,"M2_gates":gates}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("pdf", type=Path)
    try:
        result=main(p.parse_args().pdf)
        print(json.dumps(result,sort_keys=True,allow_nan=False,indent=2))
    except Stop as e:
        print(json.dumps({"status":"blocked_before_claim","reason":str(e)}))
        sys.exit(2)
    except Exception:
        # Never disclose PDF row contents through exception traceback.
        print(json.dumps({"status":"blocked_before_claim","reason":"UNEXPECTED_INPUT_OR_ENVIRONMENT_ERROR"}))
        sys.exit(3)
