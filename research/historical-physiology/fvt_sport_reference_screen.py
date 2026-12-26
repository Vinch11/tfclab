#!/usr/bin/env python3
"""Exploratory paired reference screens; no scientific admission or prescriptions."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import binomtest

FVT_SHA = "1e04640a4ec6240f47d59ec8cc0da0c5ca570fa1942d189676ceb85e65ba2b36"
SPORT_SHA = "f97bbafdca31f77ca977bbbddf6bc11c9f03a5c61b4e34cbe2979d5981034b25"

def wb(path, digest):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
        raise ValueError("Source digest mismatch")
    return load_workbook(path, read_only=True, data_only=True)

def numeric(v):
    return type(v) in (float,int) and math.isfinite(v)

def bounded(v, lo, hi):
    return numeric(v) and lo <= v <= hi

def check(ok, label):
    if not ok:
        raise ValueError(label)

def frac(mask):
    n=len(mask)
    hits=int(np.sum(mask))
    ci=binomtest(hits,n).proportion_ci(method="exact")
    return {"n":n,"hits":hits,"fraction":hits/n,"exact95_descriptive":[ci.low,ci.high]}

def stats(p,y):
    e=p-y
    b=float(e.mean())
    sd=float(e.std(ddof=1))
    return {"mae":float(np.abs(e).mean()),"rmse":float(np.sqrt(np.mean(e**2))),
            "bias":b,"loa_descriptive":[b-1.96*sd,b+1.96*sd],
            "max_abs":float(np.max(np.abs(e))),"typical_error_descriptive":sd/np.sqrt(2),
            "n":len(e)}

def intervals(p,y,relative):
    residual=np.abs(p-y)
    if relative:
        residual=residual/p
    radii=[]
    for i in range(len(p)):
        cal=np.delete(residual,i)
        k=math.ceil((len(cal)+1)*.9)
        check(k<=len(cal),"insufficient interval calibration")
        radii.append(float(np.sort(cal)[k-1]))
    q=np.array(radii)
    rad=q*p if relative else q
    low=np.maximum(0,p-rad)
    high=p+rad
    width=high-low
    out={"coverage_internal":frac((low<=y)&(y<=high)),"median_width":float(np.median(width)),
         "max_width":float(width.max()),"median_radius":float(np.median(rad))}
    if relative:
        out["median_width_relative"]=float(np.median(width/p))
        out["max_width_relative"]=float(np.max(width/p))
    return out

def baseline(y):
    return np.array([np.delete(y,i).mean() for i in range(len(y))])

def fvt(path):
    w=wb(path,FVT_SHA)
    try:
        check(w.sheetnames==["03_only_variables_Bland_Altman"],"FVT sheets")
        sheet=w.active
        check((sheet.max_row,sheet.max_column)==(22,20),"FVT dimensions")
        rows=list(sheet.values)
        h=rows.pop(0)
        keys=["NORD","Chron_Age","FVT_M1_OPP","FVT_M2_OPP","FVT_M1_Orpm","FVT_M2_Orpm"]
        check(all(h.count(k)==1 for k in keys),"FVT columns")
        i=[h.index(k) for k in keys]
        r=[tuple(row[j] for j in i) for row in rows]
        check(len(r)==21 and all(numeric(row[0]) for row in r) and len({row[0] for row in r})==21,"FVT cohort")
        check(all(bounded(row[1],18,35.999999) and all(bounded(x,100,3000) for x in row[2:4]) and
                  all(bounded(x,30,300) for x in row[4:6]) for row in r),"FVT age or units")
        p,y,c1,c2=np.asarray([row[2:] for row in r],float).T
    finally:
        w.close()
    s=stats(p,y)
    s["mean_relative_abs"]=float(np.mean(np.abs(p-y)/y))
    s["within_5pct"]=frac(np.abs(p-y)/y<=.05)
    s["within_10pct"]=frac(np.abs(p-y)/y<=.10)
    s.update(intervals(p,y,relative=True))
    b=stats(baseline(y),y)
    gates={"n20":len(y)>=20,"relative_mae_le3pct":s["mean_relative_abs"]<=.03,
           "within5_ge90pct":s["within_5pct"]["fraction"]>=.9,
           "coverage_ge90pct":s["coverage_internal"]["fraction"]>=.9,
           "width_le10pct":s["median_width_relative"]<=.1,
           "beats_baseline":s["mae"]<b["mae"]}
    return {"status":"evaluated_exploratory_cohort_conflict","source_sha256":FVT_SHA,
            "reported_n":22,"available_n":len(y),"abstentions":0,"primary_OPP_W":s,
            "baseline_LOAO":b,"secondary_cadence_rpm":stats(c1,c2),"gates":gates}

def sport_sheet(w,name):
    s=w[name]
    check((s.max_row,s.max_column)==(19,26),"sport dimensions")
    r=list(s.values)
    check(r[1][1]=="Age" and r[1][6]=="VO2max (mL/kg/min)","sport headers")
    records={}
    for row in r[2:16]:
        k,age,v=row[0],row[1],row[6]
        check(numeric(k) and int(k)==k and k not in records,"sport linkage")
        check(bounded(age,18,79.999999) and bounded(v,10,100),"sport age/unit")
        records[int(k)]=(age,v)
    check(len(records)==14,"sport cohort")
    check(all(not numeric(row[0]) for row in r[16:]),"sport additional numeric codes")
    return records

def direction(p,y):
    s=stats(p,y)
    s["within_5"]=frac(np.abs(p-y)<=5)
    s.update(intervals(p,y,relative=False))
    b=stats(baseline(y),y)
    gates={"mae_le3":s["mae"]<=3,"bias_abs_le1":abs(s["bias"])<=1,
           "within5_ge90pct":s["within_5"]["fraction"]>=.9,"beats_baseline":s["mae"]<b["mae"],
           "coverage_ge90pct":s["coverage_internal"]["fraction"]>=.9,"half_width_le5":s["median_radius"]<=5}
    return {"identity":s,"baseline_LOAO":b,"gates_exploratory":gates}

def sport(path):
    w=wb(path,SPORT_SHA)
    try:
        check(w.sheetnames==["Running","Cycle ergometer"],"sport sheet names")
        run=sport_sheet(w,"Running");bike=sport_sheet(w,"Cycle ergometer")
        check(set(run)==set(bike),"sport code agreement")
        check(all(run[k][0]==bike[k][0] for k in run),"sport age agreement")
        keys=sorted(run)
        a=np.array([run[k][1] for k in keys],float)
        b=np.array([bike[k][1] for k in keys],float)
    finally:
        w.close()
    return {"status":"evaluated_exploratory_no_temporal_order","source_sha256":SPORT_SHA,
            "paired_n":len(a),"abstentions":0,"primary_run_to_bike":direction(a,b),
            "secondary_bike_to_run":direction(b,a)}

def main(fvtpath,sportpath):
    out={"scientificCandidate":False,"prescriptionAllowed":False,"testWaiverAllowed":False}
    for key,fn,path in [("A",fvt,fvtpath),("B",sport,sportpath)]:
        try:
            out[key]=fn(path)
        except (ValueError,OSError) as exc:
            # Print only fixed diagnostic codes (never fields or paths).
            out[key]={"status":"not_evaluated","reason":str(exc) if isinstance(exc,ValueError) else "file_unavailable"}
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("fvt_xlsx")
    p.add_argument("sport_xlsx")
    a=p.parse_args()
    print(json.dumps(main(a.fvt_xlsx,a.sport_xlsx),sort_keys=True,indent=2,allow_nan=False))
