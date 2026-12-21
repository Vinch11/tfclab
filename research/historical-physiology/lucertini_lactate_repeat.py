"""Research only. Aggregate paired sampled peak lactate, no model/admission."""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import binomtest
SHA="fe0ba484527a0b040166ac086ecd06ebf2504243d944ef0ac684598330eb8f99"
def num(x):
    return isinstance(x,(int,float)) and math.isfinite(x)
def stats(a,b,minimum):
    a,b=np.asarray(a,dtype=float),np.asarray(b,dtype=float)
    d=b-a; n=len(d)
    if n<minimum:
        return {"n":n,"not_evaluated":"insufficient pairs"}
    def count(t):
        k=int(np.sum(np.abs(d)<=t+1e-10))
        ci=binomtest(k,n).proportion_ci(confidence_level=.95,method="exact")
        return {"n":k,"exact95":[ci.low,ci.high]}
    ma=float(np.mean(abs(d))); bias=float(np.mean(d))
    loa=[bias-1.96*np.std(d,ddof=1),bias+1.96*np.std(d,ddof=1)]
    within1=count(1); within2=count(2)
    gates={"n":n>=15,"mae":ma<=1,"bias":abs(bias)<=.5,"within1":within1["n"]/n>=.8,"loa":min(loa)>=-2 and max(loa)<=2}
    return {"n":n,"mae_mmol_l":ma,"mape_directional":100*float(np.mean(abs(d)/a)),
            "symmetric_relative_mae_pct":100*float(np.mean(2*abs(d)/(a+b))),
            "bias_mmol_l":bias,"loa95_mmol_l":loa,
            "within1":within1,"within2":within2,"gates":gates}
def main(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA: raise ValueError("unexpected source hash")
    w=load_workbook(path,read_only=True,data_only=True)
    rows=list(w["Baseline+PreTrial ass. (Table1)"].values)
    if [rows[0][i] for i in [0,2,8,9,12,13,15,16]]!=["Participant (#)","Age","VO2max","VO2LT","PLR","PWR","ALR","AWR"]: raise ValueError("schema")
    source={}; age_missing=minor=0
    for r in rows[1:]:
        if not isinstance(r[0],int): continue
        if r[0] in source: raise ValueError("duplicate key")
        if not num(r[2]): age_missing+=1; continue
        if r[2]<18: minor+=1; continue
        source[r[0]]=r
    lookup={"ALR":15,"AWR":16,"PLR":12,"PWR":13}
    pairs={}; matched=0
    condition={("DRY","ACTIVE"):"ALR",("H2O","ACTIVE"):"AWR",("DRY","PASSIVE"):"PLR",("H2O","PASSIVE"):"PWR"}
    lact=list(w["Lactate data+Modeling (Fig1,2)"].values)
    if lact[1][4]!="Peak": raise ValueError("schema lactate")
    for r in lact[2:]:
        if not isinstance(r[0],int) or r[0] not in source: continue
        cond=condition.get((r[1],r[2]))
        if cond is None or (r[0],cond) in pairs: raise ValueError("invalid or duplicate peak key")
        if not num(r[4]) or not num(source[r[0]][lookup[cond]]): raise ValueError("missing numeric peak")
        if abs(r[4]-source[r[0]][lookup[cond]])>1e-8: raise ValueError("peak mismatch")
        if r[4]<=0: raise ValueError("nonpositive peak")
        pairs[r[0],cond]=float(r[4]); matched+=1
    for i,r in source.items():
        for cond,j in lookup.items():
            if num(r[j]) != ((i,cond) in pairs): raise ValueError("unmatched peak")
    result={"source_sha256":SHA,"participants":len(source),"missing_age":age_missing,"minors":minor,
            "matched_peak_values":matched,"baseline_aerobic_complete":sum(num(r[8]) and num(r[9]) for r in source.values()),
            "actual_order_available":False,"wingate_power_available":False,"incremental_model":"not evaluated"}
    for x,y,n in [("ALR","AWR",15),("PLR","PWR",8)]:
        keys=[i for i in source if (i,x) in pairs and (i,y) in pairs]
        result[x+"_"+y]=stats([pairs[i,x] for i in keys],[pairs[i,y] for i in keys],n)
    print(json.dumps(result,sort_keys=True,indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("source",type=Path); args=p.parse_args()
    main(args.source)
