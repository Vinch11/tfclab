#!/usr/bin/env python3
"""Stage 90 - isolated G-Index mechanical contrast temporal pilot.
No individual outputs. Protocol-specific Wpeak/Wmax-after-load is not APR/VLamax.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import binomtest
from cycle_anchor_persistence import XLS_SHA, READ_SHA, positive

COLS=(45,78,185,215)  # 0-based exact source pre peak/max and post peak/max.
MIN_N=20

def fraction(flags):
    hits=int(np.sum(flags)); n=len(flags)
    ci=binomtest(hits,n).proportion_ci(method="exact")
    return {"hits":hits,"n":n,"fraction":hits/n,"exact95_descriptive":[ci.low,ci.high]}

def errors_metrics(pred,y,tol=None):
    e=pred-y
    if not np.isfinite(e).all():
        raise ValueError("Nonfinite error")
    b=float(e.mean()); sd=float(e.std(ddof=1))
    out={"n":len(e),"mae":float(np.abs(e).mean()),"rmse":float(np.sqrt(np.mean(e**2))),
         "bias":b,"loa_descriptive":[b-1.96*sd,b+1.96*sd],"max_abs":float(np.abs(e).max())}
    if tol is not None:
        out["within_tolerance"]=fraction(np.abs(e)<=tol)
    return out

def design(X,cols):
    return np.column_stack((np.ones(len(X)),X[:,cols]))

def predict(X,y,train,hold,cols,anchor):
    if cols is None:
        return X[hold,anchor]
    A=design(X[train],cols)
    coef,_,rank,_=np.linalg.lstsq(A,y[train],rcond=None)
    if rank!=A.shape[1]:
        raise ValueError("Rank deficient design, no substitution")
    return design(X[hold],cols)@coef

def evaluate(X,y,anchor,other,tol):
    n=len(y)
    specs={"identity":None,"anchor_affine":[anchor],"ratio_affine":[2],
           "anchor_ratio":[anchor,2],"anchor_other":[anchor,other]}
    output={}
    all_idx=np.arange(n)
    for name,cols in specs.items():
        try:
            pred=[]; bounds=[]
            for t in all_idx:
                train=all_idx[all_idx!=t]
                hold=np.array([t])
                pred.append(float(predict(X,y,train,hold,cols,anchor)[0]))
                lo=[];hi=[]
                for c in train:
                    inner=train[train!=c]
                    held=np.array([c,t])
                    a,b=predict(X,y,inner,held,cols,anchor)
                    err=abs(a-y[c])
                    lo.append(b-err);hi.append(b+err)
                m=len(lo)
                klo=math.floor((m+1)*.05)
                khi=math.ceil((m+1)*.95)
                if klo<1 or khi>m:
                    raise ValueError("Nonfinite conformal order statistic")
                bounds.append([sorted(lo)[klo-1],sorted(hi)[khi-1]])
            p=np.array(pred); z=np.array(bounds); w=z[:,1]-z[:,0]
            m=errors_metrics(p,y,tol)
            output[name]={"point":m,"jackknife_plus_internal":{
                "coverage":fraction((z[:,0]<=y)&(y<=z[:,1])),
                "median_width":float(np.median(w)),"max_width":float(w.max())}}
        except ValueError:
            output[name]={"status":"invalid_model_or_interval"}
    return output

def compare_ratio(X,Y):
    r0=X[:,0]/X[:,1]; r1=Y[:,0]/Y[:,1]
    direct=errors_metrics(r0,r1)
    direct["mean_absolute_relative_error"]=float(np.mean(np.abs(r0-r1)/r1))
    direct["mean_relative_signed_error"]=float(np.mean((r0-r1)/r1))
    reversed_order=0; consistent=0; ties=0
    for i in range(len(r0)):
        for j in range(i+1,len(r0)):
            p=np.sign(r0[i]-r0[j]);q=np.sign(r1[i]-r1[j])
            if p==0 or q==0:
                ties+=1
            elif p==q:
                consistent+=1
            else:
                reversed_order+=1
    direct["pair_order_descriptive"]={"reversed":reversed_order,"same":consistent,"ties_either":ties}
    return direct

def main(xls,readme):
    data=Path(xls).read_bytes(); read=Path(readme).read_bytes()
    if hashlib.sha256(data).hexdigest()!=XLS_SHA or hashlib.sha256(read).hexdigest()!=READ_SHA:
        raise ValueError("Unexpected original digest")
    if "Licenses placed on the data: CC BY 4.0" not in read.decode("utf-8-sig"):
        raise ValueError("License missing")
    wb=load_workbook(xls,read_only=True,data_only=True)
    s=wb["Ark1"]; rows=iter(s.values)
    h0,h1,h2=next(rows),next(rows),next(rows)
    if h0[0]!="ID" or h0[147]!="Post test " or h1[4]!="Group":
        raise ValueError("Header mismatch")
    if any(h0[c]!="Peak power in a 7-s isokinetic sprint" for c in (45,185)):
        raise ValueError("Wpeak header mismatch")
    if any(h1[c]!='Maximal aerobic power output "Wmax"' for c in (78,215)):
        raise ValueError("Wmax header mismatch")
    if any(h2[c]!="W" for c in COLS):
        raise ValueError("Unit mismatch")
    rec=[r for r in rows if type(r[0]) is int]
    wb.close()
    if len(rec)!=24 or len(set(r[0] for r in rec))!=24:
        raise ValueError("Unexpected subject linkage")
    if sum(str(r[4]).lower()=="c" for r in rec)!=12 or sum(str(r[4]).lower()=="i" for r in rec)!=12:
        raise ValueError("Unexpected groups")
    nvalid=[sum(positive(r[c]) for r in rec) for c in COLS]
    # Only numbers needed by the protocol leave local row iteration.
    vals=np.array([[r[c] for c in COLS] for r in rec if all(positive(r[c]) for c in COLS)],float)
    del rec
    n=len(vals)
    out={"dataset_sha256":XLS_SHA,"readme_sha256":READ_SHA,"entrants":30,"completers":24,
         "valid_by_col_pre_peak_max_post_peak_max":nvalid,"common_n":n,
         "deployment_allowed":False,"scientific_candidate":False}
    if n<MIN_N:
        out["status"]="insufficient_n"
        return out
    X=np.column_stack((vals[:,:2],vals[:,0]/vals[:,1]))
    Y=vals[:,2:]
    out["Wmax_primary"]=evaluate(X,Y[:,1],1,0,25.)
    out["Wpeak_secondary"]=evaluate(X,Y[:,0],0,1,None)
    out["ratio_persistence_descriptive"]=compare_ratio(X,Y)
    res=out["Wmax_primary"]
    if all("point" in res[k] for k in ("anchor_affine","anchor_ratio","identity")):
        m=res["anchor_ratio"];b=res["anchor_affine"]["point"]["mae"];i=res["identity"]["point"]["mae"]
        p=m["point"]; j=m["jackknife_plus_internal"]
        gain=b-p["mae"]; rel=gain/b if b>0 else None
        out["primary_increment"]={"gain_W":gain,"relative_gain":rel,
          "screen":{"n_ge_20":n>=20,"mae_le_12_5":p["mae"]<=12.5,
                    "gain_ge_2_5":gain>=2.5,"gain_ge_10pct":rel is not None and rel>=.1,
                    "beats_identity":p["mae"]<i,
                    "within_25_ge_90pct":p["within_tolerance"]["fraction"]>=.9,
                    "coverage_ge_90pct":j["coverage"]["fraction"]>=.9,
                    "median_width_le_50":j["median_width"]<=50}}
    else:
        out["primary_increment"]={"status":"no_screen_invalid_fit"}
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("xlsx");p.add_argument("readme")
    args=p.parse_args()
    print(json.dumps(main(args.xlsx,args.readme),indent=2,sort_keys=True,allow_nan=False))
