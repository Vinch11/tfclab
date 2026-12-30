"""Research-only, Carter 2019 S1: no individual rows or coaching output."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

DIGEST = "7d177b9e21982634253e93dae58266056038e41981600b4aa26c71a0f6c38df8"

def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def numeric(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)

def load(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest() == DIGEST, "source_hash_mismatch")
    w = load_workbook(path, data_only=True)
    s = w["Subject Demographic"]
    require(tuple(s.cell(1,j).value for j in range(21,26)) ==
            ("Subject","Age (years)","Height (cm)","Weight (kg)","VO2max (mL min-1 kg-1)"), "demographic_schema")
    d = {}
    for i in range(2,14):
        k, age, _, _, vo = [s.cell(i,j).value for j in range(21,26)]
        require(type(k) is int and k not in d and numeric(age) and age >=18 and numeric(vo) and vo>0, "demographic_admission")
        d[k] = vo
    def sheet(name, headers):
        s=w[name]
        require(tuple(s.cell(1,j).value for j in range(1,len(headers)+1))==headers,"measurement_schema")
        z={}
        for i in range(2,14):
            k=s.cell(i,1).value
            require(type(k) is int and k not in z,"nonunique_code")
            z[k]=[s.cell(i,j).value for j in (2,3)]
        require(set(z)==set(d),"unmatched_codes")
        return z,s
    p,_=sheet("MAX Power",("Subject","Normoxia","Hypoxia"))
    v,_=sheet("MAX VO2max",("Subject","Normoxia","Hypoxia"))
    t,ts=sheet("TT Mean Power",("Subject","P N","P H","S H"))
    require(all(numeric(q) and q>0 for z in [p,v] for a in z.values() for q in a),"incomplete_ramp")
    require(all(abs(v[k][0]-d[k])<0.1 for k in d),"relative_vo2_unit_not_confirmed")
    # Primary requires known identity of incomplete TT. Source has no explicit
    # completion field; do not score TT or infer completion from finite power.
    n_numeric=sum(all(numeric(q) and q>0 for q in t[k]) for k in d)
    require(n_numeric==12,"TT_schema_changed_re_review_preregistered_protocol")
    audit={"ramp_pairs":len(d),"TT_pairs_positive":n_numeric,"TT_completed_article":11,
           "TT_scored":0,"TT_comment_cells":sum(c.comment is not None for row in ts for c in row),
           "TT_hidden_rows":sum(bool(r.hidden) for r in ts.row_dimensions.values()),
           "primary_status":"blocked_completion_not_attested",
           "VO2_normoxia_relative_unit_matches":sum(abs(v[k][0]-d[k])<0.1 for k in d)}
    w.close()
    keys=sorted(d)
    return audit,np.array([p[k] for k in keys],float),np.array([v[k] for k in keys],float)

def affine(x,y,query):
    X=np.column_stack([np.ones(len(x)),x])
    a, _, rank, _=np.linalg.lstsq(X,y,rcond=None)
    require(rank==2,"rank_deficient")
    return float(a[0]+a[1]*query)

def fit(x,y):
    idx=np.arange(len(y))
    pred=[]; radii=[]
    for i in idx:
        tr=idx[idx!=i]
        pred.append(affine(x[tr],y[tr],x[i]))
        residual=[]
        for j in tr:
            sub=tr[tr!=j]
            residual.append(abs(affine(x[sub],y[sub],x[j])-y[j]))
        k=math.ceil(.9*(len(residual)+1))
        require(k<=len(residual),"unbounded_interval")
        radii.append(sorted(residual)[k-1])
    return np.array(pred),np.array(radii)

def ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,
            float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]

def score(y,p,t,r=None):
    e=p-y; a=np.abs(e); n=len(y); k=int(np.sum(a<=t))
    z={"n":n,"mae":float(np.mean(a)),"rmse":float(np.sqrt(np.mean(e**2))),
       "bias":float(np.mean(e)),"max_abs_error":float(np.max(a)),
       "within_tolerance_n":k,"within_tolerance_exact95":ci(k,n)}
    if r is not None:
        c=int(np.sum(a<=r))
        z.update(covered_n=c,coverage_exact95=ci(c,n),median_width=float(np.median(2*r)))
    return z

def analyze(z,t,bias,width):
    x,y=z.T; n=len(y)
    require(n>=10,"insufficient_pairs")
    group=(sum(y)-y)/(n-1)
    pred,r=fit(x,y)
    base=score(y,group,t); mod=score(y,pred,t,r); obs=score(y,x,t)
    gates={"n":n>=10,"mae":mod["mae"]<=t,"within":mod["within_tolerance_n"]/n>=.8,
           "bias":abs(mod["bias"])<=bias,"gain":mod["mae"]<=.9*base["mae"],
           "coverage":mod["covered_n"]/n>=.9,"width":mod["median_width"]<=width}
    return {"report_normoxia":obs,"group_history_free":base,"affine_internal":mod,
            "affine_better_than_group_n":int(np.sum(abs(pred-y)<abs(group-y))),
            "affine_better_than_report_n":int(np.sum(abs(pred-y)<abs(x-y))),
            "gates":gates,"failed_gates":sum(not v for v in gates.values()),
            "tolerance":t,"bias_tolerance":bias,"width_tolerance":width}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    args=parser.parse_args()
    audit,p,v=load(args.source)
    result={"version":"carter-context-v1","source_hash":DIGEST,"audit":audit,
            "PPO_W":analyze(p,25,10,50),"VO2peak_ml_kg_min":analyze(v,5,2,10),
            "chronological_validation":False,"external_validation":False,
            "candidate":False,"activation_allowed":False}
    print(json.dumps(result,sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
