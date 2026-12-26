"""Haller 2018: aggregate-only eligibility/ordered context pilot, not G-Index validation."""
import hashlib
import json
import math
import sys
from pathlib import Path
from collections import defaultdict
import numpy as np
import openpyxl

SHA = "1e7e22dcf776f8faef0951bb280add27ddf166923947a8b205b5feffca6ca816"

def num(x):
    return isinstance(x, (int, float)) and math.isfinite(x)

def ridge(x, y, target):
    mean = x.mean(axis=0)
    sd = x.std(axis=0)
    sd[sd == 0] = 1
    z = (x - mean) / sd
    z0 = (target - mean) / sd
    weights = np.linalg.solve(z.T @ z + np.eye(z.shape[1]), z.T @ (y - y.mean()))
    return float(y.mean() + z0 @ weights)

def cv(x, y, kind):
    predictions = []
    n = len(y)
    for i in range(n):
        mask = np.arange(n) != i
        predictions.append(float(np.median(y[mask])) if kind == "median" else ridge(x[mask], y[mask], x[i]))
    return np.array(predictions)

def metrics(y, prediction):
    e = prediction - y
    a = abs(e)
    return dict(mae=float(a.mean()), rmse=float(np.sqrt((e**2).mean())),
                bias=float(e.mean()), within_1=int((a<=1).sum()),
                interval_90_coverage=None, interval_90_width=None)

def paired(e, tolerance):
    a=abs(e)
    return dict(n=len(a), median_absolute=float(np.median(a)), mae=float(np.mean(a)),
                within_tolerance=int((a<=tolerance).sum()))

def main(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise SystemExit("Data hash mismatch; no analysis")
    sheet = openpyxl.load_workbook(path, read_only=True, data_only=True)["Sprint_data_1"]
    rows = list(sheet.values)
    h = rows[0]
    required = ("participant","age","group","pause type","time point_kap","lactate","t_at10m","t_at30m","t_at40m")
    if any(k not in h for k in required):
        raise SystemExit("Schema mismatch")
    ix = {k:h.index(k) for k in required}
    people = defaultdict(list)
    for r in rows[1:]:
        if r[ix["participant"]] is not None:
            people[r[ix["participant"]]].append(r)
    first, fifth_complete, excluded = [], 0, 0
    for records in people.values():
        ages = {r[ix["age"]] for r in records}
        groups = {r[ix["group"]] for r in records}
        if len(ages)!=1 or not all(num(a) and a>=18 for a in ages) or len(groups)!=1:
            excluded+=1; continue
        grp=next(iter(groups))
        if grp not in ("a","b"):
            excluded+=1; continue
        blocks={}
        for condition in ("long","short"):
            for endpoint in ("spr1","spr5"):
                rr=[r for r in records if r[ix["pause type"]]==condition and r[ix["time point_kap"]]==endpoint]
                if len(rr)==1: blocks[(condition,endpoint)]=rr[0]
        if len(blocks)!=4:
            excluded+=1; continue
        def v(c,t,k):
            return blocks[c,t][ix[k]]
        if all(num(v(c,t,"t_at40m")) and v(c,t,"t_at40m")>0 for c,t in [("long","spr1"),("long","spr5")]) and num(v("short","spr5","lactate")) and v("short","spr5","lactate")>=0:
            fifth_complete+=1
        src,dst=("long","short") if grp=="a" else ("short","long")
        observed=[]
        for c in (src,dst):
            t10,t30,t40,la=(v(c,"spr1",k) for k in ["t_at10m","t_at30m","t_at40m","lactate"])
            if not all(num(q) for q in (t10,t30,t40,la)) or not (0<t10<t30<t40 and la>=0):
                break
            observed.extend([40/t40,10/(t40-t30),la])
        if len(observed)!=6:
            excluded+=1; continue
        first.append(observed)
    n=len(first)
    result=dict(source_sha=SHA, unique_athletes=len(people), fifth_primary_complete=fifth_complete,
                first_complete=n, first_excluded=excluded, fifth_fit=False, first_fit=False)
    if fifth_complete>=8:
        raise SystemExit("Unexpected fifth-sprint eligibility; separate frozen analysis required")
    if n<8:
        print(json.dumps(result,sort_keys=True));return
    a=np.array(first)
    y=a[:,5]
    preds={"B0_median":cv(a[:,0:1],y,"median"),"B1_mean":cv(a[:,0:1],y,"ridge"),
           "B2_mean_terminal":cv(a[:,0:2],y,"ridge"),"LAB_prior_lactate":a[:,2]}
    stats={k:metrics(y,p) for k,p in preds.items()}
    # A finite nominal 90% train-only conformal rank is impossible with n=9.
    rank=math.ceil(n*.9)
    if rank<=n-1:
        raise SystemExit("Unexpected sample size: implement separate interval protocol")
    best=min(stats["B0_median"]["mae"],stats["B1_mean"]["mae"])
    improvement=(best-stats["B2_mean_terminal"]["mae"])/best if best else None
    result.update(first_fit=True,metrics=stats,interval_rank=rank,interval_training_count=n-1,
                  candidate_gain=improvement, criteria={"gain":improvement is not None and improvement>=.1,
                  "within":stats["B2_mean_terminal"]["within_1"]/n>=.8,
                  "coverage":None,"width":None},
                  mean_speed_relative_pct=paired(100*(a[:,3]-a[:,0])/a[:,0],2),
                  lactate_difference=paired(a[:,5]-a[:,2],1))
    print(json.dumps(result,sort_keys=True,allow_nan=False))

if __name__=="__main__":
    main(Path(sys.argv[1]))
