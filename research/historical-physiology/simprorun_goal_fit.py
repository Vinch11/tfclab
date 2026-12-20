#!/usr/bin/env python3
"""SimProRun isolated distance-specific contrast test, aggregate output."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import binomtest

SHA="6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135"
KEYS=["id","group","v_vo2_max","v_mlss","t_100","v_100","asr","vlamax_abs","t_1000","t_2000","t_3000"]
DIST=(1000,2000,3000)
MODELS={"I":[],"B1":[0],"B2":[0,1],"M":[0,1,3],"S2":[0,1,2],"G2":[0,1,4],"Q":[0,3]}

def positive(v):
    return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v) and v>0

def frac(flags):
    hits=int(np.sum(flags)); n=len(flags); ci=binomtest(hits,n).proportion_ci(method="exact")
    return {"hits":hits,"n":n,"fraction":hits/n,"exact95_descriptive":[ci.low,ci.high]}

def design(x,idx,cols):
    return np.column_stack((np.ones(len(idx)), x[idx][:,cols]))

def predict(x,y,train,hold,cols):
    a=design(x,train,cols);h=design(x,hold,cols)
    coef,_,rank,_=np.linalg.lstsq(a,y[train],rcond=None)
    if rank!=a.shape[1]: raise ValueError("Rank deficit")
    pred=h@coef
    if not np.isfinite(pred).all(): raise ValueError("Nonfinite prediction")
    return pred

def evaluate(x,y,cols,tol,intervals):
    n=len(y);idx=np.arange(n);pred=[];bounds=[]
    for h in idx:
        hold=np.array([h]);train=idx[idx!=h]
        pred.append(float(predict(x,y,train,hold,cols)[0]))
        if intervals:
            lo=[];hi=[]
            for c in train:
                inner=train[train!=c]
                a,b=predict(x,y,inner,np.array([c,h]),cols)
                err=abs(a-y[c])
                lo.append(b-err);hi.append(b+err)
            m=len(lo);klo=math.floor((m+1)*.05);khi=math.ceil((m+1)*.95)
            if klo<1 or khi>m: raise ValueError("No finite interval")
            bounds.append([sorted(lo)[klo-1],sorted(hi)[khi-1]])
    e=np.asarray(pred)-y;b=float(e.mean());sd=float(e.std(ddof=1))
    out={"mae":float(np.abs(e).mean()),"rmse":float(np.sqrt(np.mean(e**2))),"bias":b,
         "loa_descriptive":[b-1.96*sd,b+1.96*sd],"max_abs":float(np.abs(e).max()),"within_tolerance":frac(np.abs(e)<=tol)}
    if intervals:
        z=np.asarray(bounds);w=z[:,1]-z[:,0]
        out["coverage_internal"]=frac((z[:,0]<=y)&(y<=z[:,1]))
        out["median_width"]=float(np.median(w));out["max_width"]=float(w.max())
    else: out["interval_status"]="not_available_prespecified_small_n"
    return out, np.asarray(pred)

def all_models(x,ys,intervals):
    out={}
    for j,d in enumerate(DIST):
        scores={};p={}
        for name,cols in MODELS.items():
            try: scores[name],p[name]=evaluate(x,ys[:,j],cols,d/100.,intervals)
            except (ValueError,np.linalg.LinAlgError):scores[name]={"status":"invalid_model_or_interval"}
        out[str(d)]={"models":scores}
        if "M" in p and "S2" in p:
            out[str(d)]["redundant_representations_equivalent"]=bool(np.allclose(p["M"],p["S2"],atol=1e-8,rtol=0.0))
        else: out[str(d)]["redundant_representations_equivalent"]=False
        if all("mae" in scores[k] for k in ("B2","M")):
            b=scores["B2"]["mae"]; gain=b-scores["M"]["mae"]
            out[str(d)]["increment"]={"gain_s":gain,"relative_gain":gain/b if b>0 else None}
    return out

def main(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=SHA: raise ValueError("Source digest mismatch")
    wb=load_workbook(path,read_only=True,data_only=True)
    if wb.sheetnames!=["Sheet 1"]:raise ValueError("Unexpected workbook")
    w=wb["Sheet 1"]
    if (w.max_row,w.max_column)!=(30,40):raise ValueError("Unexpected dimensions")
    rows=iter(w.values);h=next(rows)
    if len(set(h))!=len(h) or not set(KEYS)<=set(h):raise ValueError("Unexpected schema")
    indexes=[h.index(k) for k in KEYS]
    rec=[tuple(row[i] for i in indexes) for row in rows];wb.close()
    if len(rec)!=29 or any(row[0] is None for row in rec) or len({row[0] for row in rec})!=29:
        raise ValueError("Unexpected subject linkage")
    # Retain exact eligible group and rows only; do not export identifiers.
    tt=[r for r in rec if all(positive(v) for v in r[-3:])]
    categories={"sprint","endurance"}
    sp=sum(r[1]=="sprint" for r in tt); endurance=sum(r[1]=="endurance" for r in tt)
    out={"source_sha256":SHA,"entrants":29,"all_three_TT_n":len(tt),"sprint_n":sp,"endurance_n":endurance,
         "scientificCandidate":False,"prescriptionAllowed":False}
    if len(tt)!=20 or sp!=4 or endurance!=16 or any(r[1] not in categories for r in tt):
        out["status"]="cohort_mismatch_no_fit";return out
    common=[r for r in tt if all(positive(v) for v in r[2:])]
    out["common_n"]=len(common)
    out["valid_counts"]=dict(zip(KEYS[2:],[sum(positive(r[j]) for r in tt) for j in range(2,len(KEYS))]))
    if len(common)<20:out["status"]="insufficient_n_no_fit";return out
    e=np.array([r[1]=="endurance" for r in common],bool)
    v=np.asarray([r[2:] for r in common],float)
    del rec,tt,common
    A,L,t100,s_file,c_file,G=v[:,:6].T
    S=100./t100;C=S-A;Y=v[:,6:9]
    speeds=np.asarray(DIST)/Y
    check={"TT_speeds_plausible":bool(np.all((speeds>=1)&(speeds<=10))),
           "aerobic_speeds_plausible":bool(np.all((A>=1)&(A<=10)&(L>=1)&(L<=10))),
           "sprint_matches_file":bool(np.all(np.abs(S-s_file)<=.03)),
           "contrast_matches_file":bool(np.all(np.abs(C-c_file)<=.03))}
    out["units_qc"]=check
    if not all(check.values()):out["status"]="units_qc_failed_no_fit";return out
    X=np.column_stack([A,L,S,C,G])
    out["pooled"]=all_models(X,Y,True)
    if int(e.sum())>=12:out["endurance_only"]=all_models(X[e],Y[e],False)
    else:out["endurance_only"]={"status":"insufficient_n"}
    primary=out["pooled"]["3000"];m=primary["models"]["M"]
    if all("mae" in primary["models"][k] for k in ["I","B1","B2","M"]):
        g=primary["increment"];b1=primary["models"]["B1"];i=primary["models"]["I"]
        out["primary_screen"]={"n_ge_20":len(Y)>=20,"mae_le_15":m["mae"]<=15,
             "gain_ge_3":g["gain_s"]>=3,"gain_ge_10pct":g["relative_gain"] is not None and g["relative_gain"]>=.1,
             "beats_B1":m["mae"]<b1["mae"],"beats_I":m["mae"]<i["mae"],
             "within_30_ge_90pct":m["within_tolerance"]["fraction"]>=.90,
             "coverage_ge_90pct":m["coverage_internal"]["fraction"]>=.90,"median_width_le_60":m["median_width"]<=60}
    else:out["primary_screen"]={"status":"invalid_model_or_interval"}
    out["status"]="evaluated_exploratory"
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("xlsx");args=p.parse_args()
    print(json.dumps(main(args.xlsx),sort_keys=True,indent=2,allow_nan=False))
