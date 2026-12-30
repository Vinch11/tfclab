#!/usr/bin/env python3
"""Train2Adapt research-only prospective retrospective pilot; aggregate output."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
import pandas as pd
import rdata
from scipy.stats import binomtest

PRE_SHA = "6835e3fa96100e164ad6da8f1ce8c3088734c520ca9ce36a4ca7d66dfda2ca4e"
POST_SHA = "b128fecba377b6cd56bf682820533f93d3d98126aca4865c76d8b63fba87a583"
PRE_COLS = ["code", "TT_power", "weight", "Wingate_peak_power", "Maxtest_PO_VO2max"]
POST_COLS = ["code", "TT_power", "weight"]
MIN_N = 22
TOL = 0.30

def load_frame(path, digest, columns, expected_shape):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
        raise ValueError("Source digest mismatch")
    objects = rdata.read_rda(path)
    if set(objects) != {"ML_dataframe"}:
        raise ValueError("Unexpected R workspace objects")
    raw = objects["ML_dataframe"]
    if tuple(raw.shape) != expected_shape or not raw.columns.is_unique or not set(columns) <= set(raw.columns):
        raise ValueError("Unexpected schema")
    frame = raw.loc[:,columns].copy()
    del objects, raw
    if frame.code.isna().any() or not frame.code.is_unique:
        raise ValueError("Invalid pseudocode linkage")
    if not all(pd.api.types.is_numeric_dtype(frame[c]) for c in columns[1:]):
        raise ValueError("Non-numeric physiological column")
    return frame

def finite_positive(x):
    return np.isfinite(x) & (x > 0)

def frac(ok):
    n=len(ok); hits=int(np.sum(ok)); ci=binomtest(hits,n).proportion_ci(method="exact")
    return {"hits":hits,"n":n,"fraction":hits/n,"exact95_descriptive":[ci.low,ci.high]}

def predict(X,y,train,hold,cols):
    if cols is None:
        return X[hold,0]
    A=np.column_stack((np.ones(len(train)),X[train][:,cols]))
    H=np.column_stack((np.ones(len(hold)),X[hold][:,cols]))
    c,_,rank,_=np.linalg.lstsq(A,y[train],rcond=None)
    if rank != A.shape[1]:
        raise ValueError("Rank deficient fit")
    pred=H@c
    if not np.isfinite(pred).all():
        raise ValueError("Nonfinite prediction")
    return pred

def evaluate(X,y,cols):
    n=len(y); ids=np.arange(n); pred=[]; bounds=[]
    for h in ids:
        train=ids[ids!=h]
        pred.append(float(predict(X,y,train,np.array([h]),cols)[0]))
        lo=[];hi=[]
        for c in train:
            inner=train[train!=c]
            a,b=predict(X,y,inner,np.array([c,h]),cols)
            e=abs(a-y[c])
            lo.append(b-e);hi.append(b+e)
        m=len(lo)
        klo=math.floor((m+1)*.05); khi=math.ceil((m+1)*.95)
        if klo<1 or khi>m:
            raise ValueError("No finite interval")
        bounds.append([sorted(lo)[klo-1],sorted(hi)[khi-1]])
    e=np.asarray(pred)-y; z=np.asarray(bounds); w=z[:,1]-z[:,0]
    bias=float(e.mean()); sd=float(e.std(ddof=1))
    return {"mae":float(np.abs(e).mean()),"rmse":float(np.sqrt(np.mean(e**2))),
            "bias":bias,"loa_descriptive":[bias-1.96*sd,bias+1.96*sd],
            "max_abs":float(np.abs(e).max()),"within_0_30":frac(np.abs(e)<=TOL),
            "coverage_internal":frac((z[:,0]<=y)&(y<=z[:,1])),
            "median_width":float(np.median(w)),"max_width":float(w.max())}

def main(pre_path,post_path):
    a=load_frame(pre_path,PRE_SHA,PRE_COLS,(27,49))
    b=load_frame(post_path,POST_SHA,POST_COLS,(27,214))
    if set(a.code)!=set(b.code):
        raise ValueError("Unmatched pseudocodes")
    joined=a.merge(b,on="code",how="inner",validate="one_to_one",suffixes=("_pre","_post"))
    cols=["TT_power_pre","weight_pre","Wingate_peak_power","Maxtest_PO_VO2max","TT_power_post","weight_post"]
    v=joined.loc[:,cols].to_numpy(dtype=float,na_value=np.nan)
    del joined,a,b
    valid=finite_positive(v); common=np.all(valid,axis=1)
    out={"dataset":{"doi":"10.5281/zenodo.15115940","pre_sha256":PRE_SHA,"post_sha256":POST_SHA,"entrants":34,"completers":27,
                    "valid_counts":dict(zip(cols,[int(x) for x in valid.sum(axis=0)])), "common_n":int(common.sum())},
         "scientificCandidate":False,"prescriptionAllowed":False}
    valid_tt=valid[:,0]&valid[:,1]; valid_wing=valid[:,2]&valid[:,1]; valid_map=valid[:,3]
    if not valid_tt.any() or not valid_wing.any() or not valid_map.any():
        out["status"]="units_qc_failed"; return out
    tmean=float(np.mean(v[valid_tt,0]/v[valid_tt,1]))
    smean=float(np.mean(v[valid_wing,2]/v[valid_wing,1]))
    check={"pre_TT_mean_Wkg":tmean,"pre_Wingate_mean_Wkg":smean,
           "TT_matches_published":abs(tmean-4.09)<=.03,"Wingate_matches_published":abs(smean-12.83)<=.05,
           "map_power_order_of_magnitude":bool(np.all((v[valid_map,3]>=50)&(v[valid_map,3]<=1000)))}
    out["units_qc"]=check
    if not all(check[k] for k in ["TT_matches_published","Wingate_matches_published","map_power_order_of_magnitude"]):
        out["status"]="units_qc_failed";return out
    if common.sum()<MIN_N:
        out["status"]="insufficient_n";return out
    v=v[common];T=v[:,0]/v[:,1];A=v[:,3]/v[:,1];S=v[:,2]/v[:,1];R=S/A;Y=v[:,4]/v[:,5]
    X=np.column_stack([T,A,S,R])
    if not np.isfinite(X).all() or not np.isfinite(Y).all():
        out["status"]="nonfinite_derived";return out
    specs={"I":None,"B1":[0],"B2":[0,1],"M":[0,1,3],"S2":[0,1,2],"Q":[1,3],"L":[1]}
    results={}
    for name,cols in specs.items():
        try:
            results[name]=evaluate(X,Y,cols)
        except (ValueError,np.linalg.LinAlgError):
            results[name]={"status":"invalid_model_or_interval"}
    out["models"]=results
    if all("mae" in results[k] for k in ["I","B1","B2","M"]):
        M=results["M"];B2=results["B2"];gain=B2["mae"]-M["mae"];rel=gain/B2["mae"] if B2["mae"]>0 else None
        screen={"n_ge_22":len(Y)>=22,"mae_le_0_15":M["mae"]<=.15,"gain_ge_0_03":gain>=.03,
                "gain_ge_10pct":rel is not None and rel>=.10,"beats_B1":M["mae"]<results["B1"]["mae"],
                "beats_I":M["mae"]<results["I"]["mae"],"within_0_30_ge_90pct":M["within_0_30"]["fraction"]>=.90,
                "coverage_ge_90pct":M["coverage_internal"]["fraction"]>=.90,"median_width_le_0_60":M["median_width"]<=.60}
        out["primary_increment"]={"gain_Wkg":gain,"relative_gain":rel,"screen":screen}
    else: out["primary_increment"]={"status":"invalid_model_or_interval"}
    out["status"]="evaluated_exploratory"
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("pre");p.add_argument("post");args=p.parse_args()
    print(json.dumps(main(args.pre,args.post),sort_keys=True,indent=2,allow_nan=False))
