"""Research only. Aggregate paired long-sprint outcomes; no identifiers emitted."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

SHA = "f83f5392e186de1442e6ebd2de93189bc75255c91ef3bf9442a44e61ef220849"
SHEET = "Sprint tests and lactate"

def number(value, lower, strict=False):
    return type(value) in (float, int) and math.isfinite(value) and (value > lower if strict else value >= lower)

def exact(k, n):
    return [float(beta.ppf(.025, k, n-k+1)) if k else 0.,
            float(beta.ppf(.975, k+1, n-k)) if k < n else 1.]

def metrics(p, y, tol):
    e = np.asarray(p) - np.asarray(y)
    n = len(e)
    k = int(np.sum(np.abs(e) <= tol))
    return dict(n=n, mae=float(np.mean(abs(e))), rmse=float(np.sqrt(np.mean(e**2))),
                bias=float(np.mean(e)), max_abs=float(np.max(abs(e))),
                within=k, tolerance=tol, exact95=exact(k,n))

def design(x):
    return np.column_stack((np.ones(len(x)), x))

def predict(x, y, xnew):
    a = design(x)
    if np.linalg.matrix_rank(a) != a.shape[1]:
        raise ValueError("rank deficient; no positive gate")
    return float((design(xnew) @ np.linalg.lstsq(a, y, rcond=None)[0])[0])

def loao(x, y):
    p, lo, hi = [], [], []
    n = len(y)
    for i in range(n):
        xt, yt = np.delete(x,i,axis=0), np.delete(y,i)
        xv = x[i:i+1]
        p.append(predict(xt,yt,xv))
        low, high = [], []
        for j in range(len(yt)):
            xj,yj = np.delete(xt,j,axis=0),np.delete(yt,j)
            err = abs(predict(xj,yj,xt[j:j+1])-yt[j])
            pred = predict(xj,yj,xv)
            low.append(pred-err); high.append(pred+err)
        m = len(yt)
        lower = min(m,max(1,math.floor((m+1)*.10)))
        upper = min(m,max(1,math.ceil((m+1)*.90)))
        lo.append(sorted(low)[lower-1]); hi.append(sorted(high)[upper-1])
    out = metrics(p,y,1.)
    hits=int(np.sum((np.asarray(lo)<=y)&(y<=np.asarray(hi))))
    out.update(covered=hits, coverage=hits/n, coverage_exact95=exact(hits,n),
               mean_width=float(np.mean(np.asarray(hi)-lo)))
    return out

def analyze(rows, fit):
    if not rows:
        return {"n":0,"model":"not evaluated"}
    t0,t1,l0,l1=np.asarray(rows).T
    time=metrics(t0,t1,1.); lactate=metrics(l0,l1,2.)
    ct=t1-t0; cl=l1-l0
    out={"n":len(rows),"time_persistence":time,"sampled_peak_persistence":lactate,
         "median_change_seconds":float(np.median(ct)),
         "median_change_sampled_peak_mM":float(np.median(cl)),
         "directions":{"faster_lower":int(np.sum((ct<0)&(cl<0))),
                       "slower_higher":int(np.sum((ct>0)&(cl>0))),
                       "faster_higher":int(np.sum((ct<0)&(cl>0))),
                       "slower_lower":int(np.sum((ct>0)&(cl<0))),
                       "ties_either":int(np.sum((ct==0)|(cl==0)))}}
    if not fit or len(rows)<9:
        out["model"]="outdoor descriptive only" if not fit else "n<9; not evaluated"
        return out
    try:
        m1=loao(t0[:,None],t1)
        m2=loao(np.column_stack((t0,l0)),t1)
    except ValueError:
        out["model"]="rank deficient; no positive gate"
        return out
    gates={"n":len(rows)>=9, "no_abstention":m2["n"]==len(rows),
           "mae":m2["mae"]<=1., "bias":abs(m2["bias"])<=.5,
           "within":m2["within"]/len(rows)>=.8,
           "gain_b0_and_m1":m2["mae"]<=.9*time["mae"] and m2["mae"]<=.9*m1["mae"],
           "coverage":m2["coverage"]>=.8, "width":m2["mean_width"]<=4.}
    out.update(model="internal LOAO only",m1=m1,m2=m2,gates=gates)
    return out

def main(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        raise SystemExit("source SHA256 mismatch")
    w=load_workbook(path,read_only=True,data_only=True)
    s=w[SHEET]
    header=next(s.values)
    expected={0:"Number of participant",2:"T300 round 1 (s)",4:"T300 round 2 (s)",
              30:"Blood [La] (mM) (recovery minute 1) round 1",
              33:"Blood [La] (mM) (min 22) round 1",
              38:"Blood [La] (mM) (recovery minute 1) round 2",
              41:"Blood [La] (mM) (min 22) round 2"}
    if any(header[i]!=v for i,v in expected.items()):
        raise SystemExit("schema mismatch")
    groups={"indoor_to_indoor":[],"indoor_to_outdoor":[]}
    seen=set()
    excluded=0
    for r in list(s.values)[1:]:
        if type(r[0]) is not int:
            continue
        if r[0] in seen:
            raise SystemExit("duplicate code")
        seen.add(r[0])
        if not (number(r[2],0,True) and number(r[4],0,True)
                and all(number(v,0) for v in (*r[30:34],*r[38:42]))
                and isinstance(r[3],str) and "indoor 200m track" in r[3]
                and isinstance(r[5],str)):
            excluded+=1; continue
        if "indoor 200m track" in r[5]:
            group="indoor_to_indoor"
        elif "outdoor 400m track" in r[5]:
            group="indoor_to_outdoor"
        else:
            excluded+=1; continue
        groups[group].append((r[2],r[4],max(r[30:34]),max(r[38:42])))
    w.close()
    if len(seen)!=23 or sum(map(len,groups.values()))+excluded!=23:
        raise SystemExit("denominator mismatch")
    result={"version":"sprinter-longitudinal-lactate-v1", "source_sha256":SHA,
            "source_participants":len(seen),"excluded_incomplete_or_context":excluded,
            "strata":{g:analyze(rows,g=="indoor_to_indoor") for g,rows in groups.items()},
            "scientific_admission":False,"prescriptive_use":False}
    print(json.dumps(result,sort_keys=True,allow_nan=False,indent=2))

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("source",type=Path)
    main(p.parse_args().source)
