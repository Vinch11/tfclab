"""Research-only, no identifying output; Falk Neto S1 repeat sprint MPP."""
import hashlib
import json
import math
import sys
from pathlib import Path
import numpy as np
from scipy.stats import beta
import openpyxl

SHA="98f12107d9c8d4be884de63018dd436bf53d27f78f90955f2d27eb1b9218c2ca"
HEADER=("Study_ID","Sex","MPP_Baseline","MPP2_Baseline","MPP3_Baseline","MPP1_D1","MPP2_D1","MPP1_D2","MPP2_D2","MPP1_D3","MPP2_D3")

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def load(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest()==SHA,"unexpected source hash")
    wb=openpyxl.load_workbook(path,read_only=True,data_only=True)
    require(len(wb.worksheets)==1,"sheet count")
    rows=list(wb.worksheets[0].values)
    wb.close()
    require(tuple(rows[0])==HEADER and len(rows)==28,"schema mismatch")
    ids=[r[0] for r in rows[1:]]
    require(None not in ids and len(set(ids))==27,"identifier uniqueness")
    data=[r[2:] for r in rows[1:]]
    require(all(type(v) in (float,int) and math.isfinite(v) and v>0 for row in data for v in row),"invalid numeric cells")
    return np.array(data,dtype=float)

def counts(ok):
    n=len(ok); k=int(np.sum(ok))
    return {"n":k,"fraction":k/n,"exact95":[float(beta.ppf(.025,k,n-k+1)) if k else 0.,float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]}

def summarize(p,y):
    err=p-y; rel=np.abs(err/y)
    sd=float(np.std(err,ddof=1))
    bias=float(np.mean(err))
    return {"mae_w":float(np.mean(abs(err))),"mae_rel":float(np.mean(rel)),
            "rmse_w":float(np.sqrt(np.mean(err**2))),"bias_w":bias,
            "sd_difference_w":sd,"loa_w":[bias-1.96*sd,bias+1.96*sd],
            "within5pct":counts(rel<=.05),"within10pct":counts(rel<=.10)}

def ops(x):
    return {"first":x[:,0],"max":x.max(axis=1),"mean":x.mean(axis=1)}

def evaluate(x):
    n=len(x)
    if n<2:
        return {"n":n,"models":None,"repeat":None,"gates":None}
    a,b,c=(ops(x[:,i:i+2]) for i in [3,5,7])
    models={}; repeat={}
    for name in a:
        p,y=b[name],c["max"]
        d=summarize(p,y)
        res=abs((a[name]-b["max"])/a[name])
        m=n-1; order=math.ceil((m+1)*.9)
        if order<=m:
            q=np.array([np.sort(np.delete(res,i))[order-1] for i in range(n)])
            lo=np.maximum(0,p*(1-q)); hi=p*(1+q)
            d["interval"]={"coverage":counts((lo<=y)&(y<=hi)),
                           "median_width_w":float(np.median(hi-lo)),
                           "median_width_fraction":float(np.median((hi-lo)/p))}
        else:
            d["interval"]=None
        models[name]=d
        r=summarize(b[name],c[name])
        r["typical_error_w"]=r["sd_difference_w"]/math.sqrt(2)
        repeat[name]=r
    first,aug=models["first"],models["max"]
    gain=first["mae_rel"]-aug["mae_rel"]
    frac=gain/first["mae_rel"] if first["mae_rel"]>0 else None
    interv=aug["interval"]
    gates={"n":n>=20,"mae_rel":aug["mae_rel"]<=.03,
           "within5pct":aug["within5pct"]["fraction"]>=.90,
           "coverage":interv is not None and interv["coverage"]["fraction"]>=.90,
           "width":interv is not None and interv["median_width_fraction"]<=.10,
           "gain_point":gain>=.01,"gain_relative":frac is not None and frac>=.10}
    return {"n":n,"models":models,"repeat":repeat,"gain_rel_point":gain,"gain_fraction":frac,
            "gates":gates,"exploratory_pass":all(gates.values())}

def main():
    require(len(sys.argv)==2,"usage: falk_mpp_repeat.py PRIVATE_XLSX")
    x=load(Path(sys.argv[1]))
    suspected=np.abs(x-(x.sum(axis=1,keepdims=True)-x)/8)<=1
    clean=~suspected.any(axis=1)
    result={"version":"falk-mpp-repeat-v1","source_hash":SHA,"source_rows":len(x),
            "suspected_cells":int(suspected.sum()),"suspected_rows":int((~clean).sum()),
            "all_published_descriptive":evaluate(x),"suspect_removed_sensitivity":evaluate(x[clean]),
            "actual_imputation_mask_verified":False,"scientific_admission":False,"prescription_allowed":False}
    print(json.dumps(result,sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
