#!/usr/bin/env python3
"""Frozen 2026 Chang repeated-sprint experiment. No row or pseudonym output."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta, t

EXPECTED = "f5d1033ac70b1692fb8294bfba3c000c33f4c4056f4da33e3265cffcfc8e175d"
IDS = set(range(1,13))
CONDITIONS = ["CON","PLA","90mmHg","190mmHg"]
KEYS = {f"{c}-{i}" for c in CONDITIONS for i in IDS}
MODELS = {"B0":(), "B1":(0,), "B2":(0,1), "B3":(0,1,2), "M1":(0,1,3), "M2":(0,1,2,3)}

class Stop(ValueError):
    pass

def pos(v):
    if isinstance(v,bool) or not isinstance(v,(float,int)) or not math.isfinite(v) or v<=0:
        raise Stop("missing_or_invalid_numeric_field")
    return float(v)

def load(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=EXPECTED:
        raise Stop("source_hash_mismatch")
    b=load_workbook(path,read_only=True,data_only=True)
    def individual(sheet,first,idcol,valcol):
        out={}
        s=b[sheet]
        for r in range(first,first+12):
            i=pos(s.cell(r,idcol).value)
            if i not in IDS or i in out:
                raise Stop("individual_key_mismatch")
            out[int(i)]=pos(s.cell(r,valcol).value)
        if set(out)!=IDS:
            raise Stop("individual_key_mismatch")
        return out
    def headers(sheet,row,start,check_col,check_label):
        s=b[sheet]
        if check_col and s.cell(row,check_col).value!=check_label:
            raise Stop("header_label_mismatch")
        keys=[s.cell(row,c).value for c in range(start,start+48)]
        if len(set(keys))!=48 or set(keys)!=KEYS:
            raise Stop("condition_key_mismatch")
        return dict(zip(keys,range(start,start+48)))
    ages=individual("age",8,4,5)
    if any(v<18 for v in ages.values()):
        raise Stop("adult_scope_incomplete")
    a=individual("VO2max",9,4,5)
    sn=headers("sprint times",5,3,None,None)
    la=headers("BLa",3,3,None,None)
    pw=headers("Sprint power",6,5,4,"Mean")
    if b["sprint times"].cell(6,2).value!="Sprint times" or b["BLa"].cell(6,2).value!="Post-EPC":
        raise Stop("time_label_mismatch")
    if any(b["Sprint power"].cell(6+j,4).value!=f"S{j}" for j in range(1,6)):
        raise Stop("sprint_order_mismatch")
    out={}
    for c in ["CON","PLA"]:
        rows=[]
        for i in sorted(IDS):
            k=f"{c}-{i}"
            f=pos(b["sprint times"].cell(6,sn[k]).value)
            if not f.is_integer():
                raise Stop("fatigue_count_not_integer")
            l=pos(b["BLa"].cell(6,la[k]).value)
            p=[pos(b["Sprint power"].cell(r,pw[k]).value) for r in range(7,12)]
            rows.append([p[0],f,a[i],l,np.mean(p[1:])])
        out[c]=np.array(rows,dtype=float)
    b.close()
    return out

def predict(train,test,cols):
    n=len(train)
    yy=np.log(train[:,4])
    if not cols:
        resid=yy-np.log(train[:,0])
        center=np.log(test[0])
        radius=t.ppf(.95,n)*np.sqrt(np.mean(resid**2))*np.sqrt(1+1/n)
    else:
        d=np.column_stack([np.ones(n),np.log(train[:,cols])])
        x=np.r_[1.,np.log(test[list(cols)])]
        fit,_,rank,_=np.linalg.lstsq(d,yy,rcond=None)
        if rank!=d.shape[1] or n<=rank:
            raise Stop("train_rank_or_dof")
        residual=yy-d@fit
        df=n-rank
        var=float(np.dot(residual,residual)/df)
        leverage=float(x@np.linalg.solve(d.T@d,x))
        if not math.isfinite(leverage) or leverage<0:
            raise Stop("invalid_leverage")
        center=float(x@fit)
        radius=t.ppf(.95,df)*math.sqrt(var*(1+leverage))
    vals=np.exp([center,center-radius,center+radius])
    if not np.all(np.isfinite(vals)) or vals[1]<=0 or vals[1]>vals[0] or vals[0]>vals[2]:
        raise Stop("invalid_prediction")
    return vals

def ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0,
            float(beta.ppf(.975,k+1,n-k)) if k<n else 1]

def scores(y,pred):
    n=len(y)
    e=100*(pred[:,0]-y)/y
    ae=np.abs(e)
    within=int(np.sum(ae<=5))
    covered=int(np.sum((y>=pred[:,1])&(y<=pred[:,2])))
    return {"n":n,"mape_pct":float(np.mean(ae)),"rmspe_pct":float(np.sqrt(np.mean(e**2))),
      "bias_pct":float(np.mean(e)),"max_abs_pct":float(np.max(ae)),
      "mae_source_unit":float(np.mean(np.abs(pred[:,0]-y))),
      "within_5pct":within,"within_CI95":ci(within,n),
      "covered_90nominal":covered,"coverage_CI95":ci(covered,n),
      "median_interval_width_pct_of_y":float(np.median(100*(pred[:,2]-pred[:,1])/y))},ae

def contrast(s,e,m,b,external=False):
    a,z=s[m],s[b]
    gain=z["mape_pct"]-a["mape_pct"]
    pct=100*gain/z["mape_pct"] if z["mape_pct"] else 0
    better=int(np.sum(e[m]<e[b]))
    gates={"mape_le_5pct":a["mape_pct"]<=5,
      "within_10":a["within_5pct"]>=10,"covered_11":a["covered_90nominal"]>=11,
      "width_le_10pct":a["median_interval_width_pct_of_y"]<=10}
    if external:
        gates["gain_positive"]=bool(gain>0)
    else:
        gates.update(gain_10pct=bool(pct>=10),gain_1point=bool(gain>=1),better_9=better>=9)
    return {"base":b,"model":m,"gain_pp":gain,"gain_pct":pct,"individual_better":better,
            "gates":gates,"gates_met":sum(gates.values())}

def run(path):
    data=load(path)
    con=data["CON"]
    n=len(con)
    predictions={c:{m:[] for m in MODELS} for c in data}
    for i in range(n):
        train=np.delete(con,i,axis=0)
        for c,test in data.items():
            for m,cols in MODELS.items():
                predictions[c][m].append(predict(train,test[i],cols))
    score={};errs={};repeat={}
    for c,rows in data.items():
        score[c]={};errs[c]={}
        y=rows[:,4]
        for m,p in predictions[c].items():
            score[c][m],errs[c][m]=scores(y,np.array(p))
        e=100*(y/rows[:,0]-1)
        repeat[c]={"n":n,"mean_change_pct":float(e.mean()),"mean_absolute_change_pct":float(np.abs(e).mean()),
          "sd_change_pct":float(e.std(ddof=1))}
    comparator=min(("B0","B1","B2","B3"),key=lambda m:score["CON"][m]["mape_pct"])
    comparisons={"primary":contrast(score["CON"],errs["CON"],"M2",comparator),
       "lactate_without_aerobic":contrast(score["CON"],errs["CON"],"M1","B2"),
       "aerobic_without_lactate":contrast(score["CON"],errs["CON"],"B3","B2"),
       "aerobic_with_lactate":contrast(score["CON"],errs["CON"],"M2","M1"),
       "lactate_with_aerobic":contrast(score["CON"],errs["CON"],"M2","B3"),
       "placebo_stress":contrast(score["PLA"],errs["PLA"],"M2",comparator,True)}
    return {"sha256":EXPECTED,"participants":n,"conditions_evaluated":["CON","PLA"],
      "conditions_not_evaluated":["90mmHg","190mmHg"],"scores":score,"comparisons":comparisons,
      "sprint_sequence_change":repeat,"admission":False,"vlamax_evaluated":False}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("xlsx",type=Path)
    try:
        print(json.dumps(run(p.parse_args().xlsx),indent=2,sort_keys=True,allow_nan=False))
    except (Stop,OSError,KeyError,ValueError,np.linalg.LinAlgError) as e:
        # only known aggregate-safe Stop reasons displayed; no source content.
        p.exit(2,"STOP: "+(str(e) if isinstance(e,Stop) else "input_or_fit_failed")+"\n")
if __name__=="__main__":
    main()
