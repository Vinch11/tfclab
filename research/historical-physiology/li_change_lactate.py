#!/usr/bin/env python3
"""Exploratory paired change, not forecasting or new independent validation.
Private input only; outputs aggregated statistics. See li_change_lactate_protocol.md.
"""
import argparse
import json
from collections import Counter
import math
import numpy as np
from li_lee_lactate_qc import LI_HASH, workbook, blocks, positive, predict_fold, cp_ci, stats

def read_pairs(path):
    w=workbook(path,LI_HASH)
    a,p,s=(blocks(w[n]) for n in ("Bacis info.","physiological test","strength&power test"))
    if not set(a)==set(p)==set(s):
        raise ValueError("keys disagree")
    counts=Counter(k[0] for k in a)
    if counts!={"CPX":10,"HRT":9,"CON":9}:
        raise ValueError("unexpected group counts")
    rows=[]; excluded=Counter()
    for k in sorted(a):
        if not positive(a[k][1]) or a[k][1]<18:
            excluded["age"]+=1; continue
        v0,v1,la0,la1=p[k][1],p[k][12],p[k][10],p[k][21]
        t50a,t50b,t5a,t5b=s[k][6],s[k][14],s[k][7],s[k][15]
        if not all(map(positive,(v0,v1,la0,la1,t50a,t50b,t5a,t5b))):
            excluded["incomplete"]+=1; continue
        rows.append((k[0],100*math.log(t5a/t5b),100*math.log(v1/v0),
                     100*math.log(t50a/t50b),la1-la0))
    return rows,{"keys":len(a),"included":len(rows),"groups":dict(Counter(r[0] for r in rows)),
                 "excluded":dict(excluded)}

def evaluate(rows):
    g=np.array([r[0] for r in rows])
    z=np.array([r[1:] for r in rows],dtype=float)
    X=z[:,:3]; y=z[:,3]; n=len(y)
    if n<9:return {"reason":"insufficient total cases"}
    models={"B0":[],"B1":[0],"B2":[1],"B3":[0,1],"M1":[0,1,2],"LAB0":None}
    a=np.arange(n)
    splits={"LOAO":[(a[a!=i],np.array([i])) for i in a]}
    result={}
    for group in ("CPX","HRT","CON"):
        tr=np.flatnonzero(g!=group);te=np.flatnonzero(g==group)
        if len(tr)>=8 and len(te)>=5:
            splits["heldout_"+group]=[(tr,te)]
        else:
            result["heldout_"+group]={"reason":"insufficient cases","test_n":len(te)}
    for mode,folds in splits.items():
        yy=y[np.concatenate([te for _,te in folds])]
        predictions={}
        for name,cols in models.items():
            pp=[];rr=[]
            for tr,te in folds:
                if cols is None:
                    p=np.zeros(len(te))
                    residual=sorted(abs(y[tr]))
                    q=residual[min(len(tr),math.ceil((len(tr)+1)*.9))-1]
                    r=np.full(len(te),q)
                else:
                    p,r=predict_fold(X,y,tr,te,cols)
                pp.extend(p);rr.extend(r)
            predictions[name]=(np.array(pp),np.array(rr))
        ss={name:stats(p,r,yy) for name,(p,r) in predictions.items()}
        for name,(p,r) in predictions.items():
            ss[name]["rmse"]=float(np.sqrt(np.mean((p-yy)**2)))
        best=min((k for k in models if k!="M1"),key=lambda k:(ss[k]["mae"],k))
        v=ss["M1"]; base=ss[best]; m=len(yy)
        gain=(base["mae"]-v["mae"])/base["mae"] if base["mae"]>0 else None
        improved=int(np.sum(abs(predictions["M1"][0]-yy)<abs(predictions[best][0]-yy)))
        gates={"mae":v["mae"]<=1,"gain":gain is not None and gain>=.15,
               "improved":improved/m>=2/3,"bias":abs(v["bias"])<=.5,
               "within_1":v["within_1"]/m>=.8,"coverage":v["covered"]/m>=.8,
               "width":v["median_width"]<=4}
        result[mode]={"models":ss,"best_baseline":best,"gain":gain,"strictly_improved":improved,
                      "gates":gates,"gates_met":sum(gates.values())}
    return result

def control(rows):
    z=np.array([r[1:] for r in rows if r[0]=="CON"],dtype=float)
    if len(z)<5:return {"reason":"too few controls","n":len(z)}
    return {"n":len(z),"absolute_changes":{name:{"median":float(np.median(abs(z[:,i]))),
       "p90":float(np.quantile(abs(z[:,i]),.9))} for i,name in enumerate(("v5km_log_pct","vo2_log_pct","v50m_log_pct","BLa16_mmol_L"))}}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--li",required=True)
    arg=ap.parse_args()
    rows,qc=read_pairs(arg.li)
    result={"version":"secondary-change-v1","source_sha256":LI_HASH,
            "qc":qc,"experiments":evaluate(rows),"control_descriptive":control(rows),
            "admission":False,"scope":"paired change only; previously evaluated cohort, not glycolytic reference"}
    print(json.dumps(result,sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":main()
