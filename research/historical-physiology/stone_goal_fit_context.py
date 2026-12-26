"""Research only: Stone et al. 2017, future 4-km power-bin means."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from carter_context_screen import require, numeric, score

DIGEST="be9027298223e7557a95887aed8adc045510607912f8d6d6aab0548632b1880c"

def load(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest()==DIGEST,"source_hash_mismatch")
    w=load_workbook(path,data_only=True,read_only=True)
    s=w["Participant Information"]
    require(tuple(next(s.values))==(None,"stature","mass","VO2peak"),"participants_schema")
    d={}
    for k,_,mass,vo in list(s.values)[1:11]:
        require(isinstance(k,str) and k not in d and numeric(mass) and mass>0 and numeric(vo) and vo>0,"participant_admission")
        d[k]=vo
    s=w["Ptot"]
    h=list(next(s.values))
    cols=[]
    for name in ("BL","102","105"):
        labels=[f"{name}_{i}" for i in range(10,101,10)]
        require(all(h.count(z)==1 for z in labels),"bin_schema")
        cols.append([h.index(z) for z in labels])
    p={}
    for row in list(s.values)[1:11]:
        k=row[0]
        require(isinstance(k,str) and k not in p,"duplicate_code")
        z=[[row[j] for j in c] for c in cols]
        require(all(numeric(q) and q>0 for a in z for q in a),"incomplete_power_bins")
        p[k]=z
    require(set(p)==set(d) and len(d)==10,"unmatched_participants")
    w.close()
    keys=sorted(d)
    return np.array([p[k] for k in keys],float),np.array([d[k] for k in keys],float)

def affine(x,y,q):
    X=np.column_stack([np.ones(len(x)),x])
    a, _, rank, _=np.linalg.lstsq(X,y,rcond=None)
    require(rank==X.shape[1],"rank_deficient")
    return float(a[0]+a[1:]@q)

def fit(x,y,direct=False):
    idx=np.arange(len(y)); preds=[]; radii=[]
    for i in idx:
        tr=idx[idx!=i]
        preds.append(float(x[i,0]) if direct else affine(x[tr],y[tr],x[i]))
        res=[]
        for j in tr:
            sub=tr[tr!=j]
            q=x[j,0] if direct else affine(x[sub],y[sub],x[j])
            res.append(abs(q-y[j]))
        k=math.ceil(.9*(len(res)+1))
        require(k<=len(res),"unbounded_interval")
        radii.append(sorted(res)[k-1])
    return np.array(preds),np.array(radii)

def experiment(y,x,v,c):
    features={"B1":(x[:,None],True),"M1":(x[:,None],False),
              "M2":(np.column_stack([x,v]),False),
              "M3":(np.column_stack([x,v,c]),False),
              "M4":(np.column_stack([x,c]),False)}
    n=len(y); all_pred={"B0":(sum(y)-y)/(n-1)}
    report={"B0":score(y,all_pred["B0"],20)}
    for k,(z,direct) in features.items():
        p,r=fit(z,y,direct)
        all_pred[k]=p
        report[k]=score(y,p,20,r)
    comparisons={}
    for a,b in (("M3","M2"),("M4","M1"),("M3","B1"),("M2","M1"),("M3","M4")):
        aa,bb=report[a]["mae"],report[b]["mae"]
        comparisons[a+"_vs_"+b]={"mae_gain_fraction":float(1-aa/bb) if bb>0 else None,
                                 "fewer_abs_errors_n":int(np.sum(abs(all_pred[a]-y)<abs(all_pred[b]-y)))}
    m=report["M3"]
    gates={"n":n==10,"mae":m["mae"]<=20,"within":m["within_tolerance_n"]/n>=.8,
           "bias":abs(m["bias"])<=10,
           "incremental_vs_B1_and_M2":m["mae"]<=.9*report["B1"]["mae"] and m["mae"]<=.9*report["M2"]["mae"],
           "coverage":m["covered_n"]/n>=.9,"width":m["median_width"]<=40}
    return {"scores":report,"comparisons":comparisons,"M3_gates":gates,"M3_failed":sum(not v for v in gates.values())}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    args=parser.parse_args()
    p,v=load(args.source)
    x=p[:,0,:].mean(axis=1)
    c=p[:,0,5:].mean(axis=1)-p[:,0,:5].mean(axis=1)
    res={"version":"stone-goal-fit-context-v1","source_hash":DIGEST,"n":len(p),
         "strict_predecessor_protocol":True,"age_individually_verified":False,
         "primary_102":experiment(p[:,1,:].mean(axis=1),x,v,c),
         "secondary_105":experiment(p[:,2,:].mean(axis=1),x,v,c),
         "candidate":False,"activation_allowed":False}
    print(json.dumps(res,sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
