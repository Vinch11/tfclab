"""Ramp to later fixed-distance ventilatory-speed exposure: aggregate only."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from denardi_tte_screen import SHA, fail, frac, loao

BLOCKS = {"VT1":(8,9,14,15,46,47),"VT2":(11,12,25,26,57,58)}


def positive(*values):
    return all(isinstance(v,(float,int)) and not isinstance(v,bool)
               and math.isfinite(v) and v>0 for v in values)


def read(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        fail("Source hash mismatch before parsing")
    w=load_workbook(path,data_only=True,read_only=True)
    s=w["Foglio1"]
    if (s.max_row,s.max_column)!=(14,77):
        fail("Shape mismatch")
    for threshold,(speed,vo2,tc,vc,tp,vp) in BLOCKS.items():
        expected={speed:threshold,vo2:"VO2 "+threshold,tc:"Time",vc:"VO2",tp:"Time",vp:"VO2"}
        if any(s.cell(2,i).value!=v for i,v in expected.items()):
            fail("Header mismatch")
        if s.cell(1,tc).value!=f"3000 m {threshold} - CON" or s.cell(1,tp).value!=f"3000 m {threshold} - PBC":
            fail("Condition mismatch")
    if s.cell(2,1).value!="ID" or s.cell(2,2).value!="Age" or s.cell(2,7).value!="VAM":
        fail("Common headers mismatch")
    ids=set()
    rows=list(s.iter_rows(min_row=3,values_only=True))
    for row in rows:
        ident,age,mas,vt1,vt2=[row[i-1] for i in [1,2,7,8,11]]
        match=re.fullmatch(r"(\d{2})-(\d{2})",str(age))
        if ident is None or ident in ids or not match or int(match[1])<18 or int(match[2])<int(match[1]):
            fail("Common ID/adult criterion not met")
        if not positive(mas,vt1,vt2) or not vt1<=vt2<=mas:
            fail("Common anchor order criterion not met")
        ids.add(ident)
    out={}
    for threshold,(speed,vo2,tc,vc,tp,vp) in BLOCKS.items():
        conditions={}
        for name,tcol,vcol in [("CON",tc,vc),("PBC",tp,vp)]:
            numeric, distance=0,0
            values=[]
            for row in rows:
                speedval, prior, t, target=[row[i-1] for i in (speed,vo2,tcol,vcol)]
                if not positive(speedval,prior,t,target):
                    numeric+=1
                    continue
                expected_distance=speedval*t/3.6
                if abs(3000-expected_distance)/expected_distance>.03:
                    distance+=1
                values.append([prior,target])
            conditions[name]={"n":len(rows),"invalid_numeric":numeric,"invalid_distance":distance,
                              "eligible":numeric==distance==0 and len(values)==12,
                              "values":np.array(values)}
        out[threshold]=conditions
    w.close()
    return out


def metrics(y,p,r):
    e=p-y
    ae=np.abs(e)
    n=len(y)
    return {"MAE":float(np.mean(ae)),"RMSE":float(np.sqrt(np.mean(e**2))),
            "bias":float(np.mean(e)),"max_abs":float(np.max(ae)),
            "median_abs_relative_pct":float(100*np.median(ae/y)),
            "within_5":frac(np.count_nonzero(ae<=5),n),
            "coverage":frac(np.count_nonzero(ae<=r),n),
            "median_interval_width":float(np.median(2*r))}


def fit(x,y):
    # Identity requires no fitting, but radii use ONLY the other 11 observations.
    idx=np.arange(len(y))
    r0=np.array([max(abs(x[idx!=i]-y[idx!=i])) for i in idx])
    return {"B0":loao(x[:,None],y,[]),"M0":(x,r0),"M1":loao(x[:,None],y,[0])}


def evaluate(source):
    result={}
    for threshold,conditions in source.items():
        block={}
        for name,data in conditions.items():
            block[name]={k:v for k,v in data.items() if k!="values"}
        if conditions["CON"]["eligible"]:
            x,y=conditions["CON"]["values"].T
            models=fit(x,y)
            primary={k:metrics(y,p,r) for k,(p,r) in models.items()}
            m=primary["M0"]
            gain=100*(primary["B0"]["MAE"]-m["MAE"])/primary["B0"]["MAE"]
            gates={"n_12":len(y)==12,"gain_10":gain>=10,"mae_3":m["MAE"]<=3,
                   "bias_2":abs(m["bias"])<=2,"within_5_10":m["within_5"]["count"]>=10,
                   "max_10":m["max_abs"]<=10,"coverage_11":m["coverage"]["count"]>=11,
                   "width_10":m["median_interval_width"]<=10}
            block["CON"].update({"metrics":primary,"identity_gain_pct":gain,"gates":gates,
                                 "gates_passed":sum(gates.values())})
            if conditions["PBC"]["eligible"]:
                z=conditions["PBC"]["values"][:,1]
                block["PBC"]["fixed_CON_models"]={k:metrics(z,p,r) for k,(p,r) in models.items()}
        result[threshold]=block
    return {"version":"denardi-ventilatory-exposure-v1","source_hash":SHA,"results":result,
            "candidate":False}


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("source",type=Path)
    print(json.dumps(evaluate(read(p.parse_args().source)),indent=2,sort_keys=True))
