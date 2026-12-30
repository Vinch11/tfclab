#!/usr/bin/env python3
"""Li 2019 held-out lactate response control and Lee 2024 acquisition QC.
Only aggregate output; do not write rows or participant keys.
"""
import argparse
import hashlib
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

LI_HASH = "e8492908eb48fc45b2d3bbd5103a4903424c9b0ac9e82ddb4bb2cafb88dadd99"
LEE_HASH = "c8329d57639c4c000f8d56d672abf1752eea4164385903536ce4d54c60d3b2c3"

def workbook(path, digest):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
        raise ValueError("source hash mismatch")
    return load_workbook(path, read_only=True, data_only=True)

def positive(v):
    return type(v) in (float,int) and math.isfinite(v) and v > 0

def blocks(sheet):
    out = {}
    g = None
    for row in sheet.iter_rows(min_row=3, values_only=True):
        if all(v is None for v in row):
            continue
        if isinstance(row[0], str):
            label = row[0].removesuffix(" (No.)")
            if label not in ("CPX","HRT","CON") or any(v is not None for v in row[1:]):
                raise ValueError("unexpected group label")
            g = label
        elif type(row[0]) is int and g is not None:
            k = (g,row[0])
            if k in out:
                raise ValueError("duplicate key")
            out[k] = row
        else:
            raise ValueError("unexpected source row")
    return out

def load_li(path):
    w = workbook(path,LI_HASH)
    a,p,s = (blocks(w[n]) for n in ("Bacis info.","physiological test","strength&power test"))
    if not set(a)==set(p)==set(s):
        raise ValueError("source keys disagree")
    counts = dict(Counter(k[0] for k in a))
    if counts != {"CPX":10,"HRT":9,"CON":9}:
        raise ValueError("unexpected group counts")
    rows = []
    exclusions = Counter()
    for k in sorted(a):
        age = a[k][1]
        if not positive(age) or age<18:
            exclusions["age"] += 1
            continue
        v,la0,y,t50,t5 = p[k][1],p[k][10],p[k][21],s[k][6],s[k][7]
        if not all(map(positive,(y,t50,t5))):
            exclusions["incomplete_mechanical_or_reference"]+=1
            continue
        if not positive(v):
            v = np.nan
        rows.append((k[0],5000/t5,v,50/t50,la0 if positive(la0) else np.nan,y))
    qc = {"unique_common_keys":len(a),"group_counts":counts,"exclusions":dict(exclusions),
          "mechanical_complete":len(rows),"vo2_complete":sum(math.isfinite(r[2]) for r in rows),
          "lab_persistence_complete":sum(math.isfinite(r[4]) for r in rows)}
    return rows,qc

def load_lee(path):
    w = workbook(path,LEE_HASH)
    data = {}
    for name,n in (("sprint_jump",10),("BLC_VAS",3)):
        sheet=w[name]
        h=next(sheet.values)
        if tuple(h[:3])!=("subject","condition","time"):
            raise ValueError("schema mismatch")
        ctr=Counter()
        keys=set()
        c=defaultdict(set)
        for row in sheet.iter_rows(min_row=2,values_only=True):
            if all(v is None for v in row): continue
            subject,cond,t=row[:3]
            if cond not in ("active","passive") or subject is None or t is None:
                raise ValueError("bad condition")
            key=(subject,cond,t)
            if key in keys: raise ValueError("duplicate key")
            keys.add(key);ctr[cond]+=1;c[(subject,cond)].add(t)
        complete={k[0] for k in c if all(len(c.get((k[0],v),()))==n for v in ("active","passive"))}
        data[name]={"n_rows":sum(ctr.values()),"condition_counts":dict(ctr),"complete_keys":len(complete),"keys":complete}
    both=data["sprint_jump"]["keys"] & data["BLC_VAS"]["keys"]
    for v in data.values(): del v["keys"]
    return {"schema":data,"structural_pairs":len(both),"explicit_adult_pairs":0,"admissible":0,"reason":"age criterion not individually attested; no fit"}

def fit(x,y,xt):
    if x.shape[1]==0: return np.full(len(xt),np.median(y))
    mu=x.mean(axis=0);sd=x.std(axis=0)
    sd=np.where(sd==0,1,sd)
    z=(x-mu)/sd
    coeff=np.linalg.solve(z.T@z+np.eye(z.shape[1]),z.T@(y-y.mean()))
    return y.mean()+((xt-mu)/sd)@coeff

def predict_fold(X,y,train,test,cols):
    x=X[:,cols]
    pred=fit(x[train],y[train],x[test])
    resid=[]
    for i in train:
        inner=train[train!=i]
        yp=fit(x[inner],y[inner],x[[i]])[0]
        resid.append(abs(yp-y[i]))
    q=sorted(resid)[min(len(resid),math.ceil((len(resid)+1)*.9))-1]
    return pred,np.full(len(test),q)

def cp_ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,
            float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]

def stats(pred,rad,y):
    err=pred-y; ae=abs(err);n=len(y)
    cov=int(sum(ae<=rad));within=int(sum(ae<=1))
    return {"n":n,"mae":float(ae.mean()),"bias":float(err.mean()),"within_1":within,
            "covered":cov,"coverage_ci95":cp_ci(cov,n),"median_width":float(np.median(2*rad))}

def evaluation(rows, full):
    g=np.array([r[0] for r in rows])
    z=np.array([r[1:] for r in rows],dtype=float)
    X=z[:,:3];y=z[:,4];lab=z[:,3]; n=len(y)
    if n<8:return {"n":n,"reason":"fewer than eight admissible"}
    models={"B0":[],"B1":[0]}
    if full: models.update(B2=[1],B3=[0,1],M1=[0,1,2])
    else: models["M0"]=[0,2]
    candidate="M1" if full else "M0"
    if np.isfinite(lab).all(): models["LAB"]=None
    out={}
    splits={"LOAO":[(np.flatnonzero(np.arange(n)!=i),np.array([i])) for i in range(n)]}
    for group in ("CPX","HRT","CON"):
        train=np.flatnonzero(g!=group);test=np.flatnonzero(g==group)
        if len(train)>=8 and len(test)>=5:
            splits["heldout_"+group]=[(train,test)]
        else:
            out["heldout_"+group]={"n":len(test),"reason":"insufficient group samples"}
    for mode,folds in splits.items():
        predictions={}
        indices=np.concatenate([te for _,te in folds])
        yy=y[indices]
        for name,cols in models.items():
            pp=[];rr=[]
            for tr,te in folds:
                if cols is None:
                    p=lab[te]
                    resid=abs(lab[tr]-y[tr])
                    q=sorted(resid)[min(len(resid),math.ceil((len(resid)+1)*.9))-1]
                    r=np.full(len(te),q)
                else:
                    p,r=predict_fold(X,y,tr,te,cols)
                pp.extend(p);rr.extend(r)
            predictions[name]=(np.array(pp),np.array(rr))
        ss={name:stats(p,r,yy) for name,(p,r) in predictions.items()}
        best=min((k for k in models if k.startswith("B")),key=lambda k:(ss[k]["mae"],k))
        v=ss[candidate];base=ss[best];m=len(yy)
        gain=(base["mae"]-v["mae"])/base["mae"] if base["mae"]>0 else None
        improved=int(np.sum(abs(predictions[candidate][0]-yy)<abs(predictions[best][0]-yy)))
        gates={"mae":v["mae"]<=1,"gain":gain is not None and gain>=.15,
               "improved":improved/m>=2/3,"bias":abs(v["bias"])<=.5,
               "within_1":v["within_1"]/m>=.8,"coverage":v["covered"]/m>=.8,
               "width":v["median_width"]<=4}
        out[mode]={"models":ss,"best_baseline":best,"gain":gain,"strictly_improved":improved,
                   "gates":gates,"gates_met":sum(gates.values())}
    return out

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--li",required=True);ap.add_argument("--lee",required=True)
    arg=ap.parse_args()
    lee=load_lee(arg.lee)
    rows,qc=load_li(arg.li)
    complete=[r for r in rows if math.isfinite(r[2])]
    result={"li_qc":qc,"lee_qc":lee,"full":evaluation(complete,True),
            "mechanical_fallback":evaluation(rows,False) if len(complete)<len(rows) else {"reason":"all VO2 available; not run"},
            "admission":"not evaluated: submaximal lactate response is not a glycolytic reference"}
    print(json.dumps(result,sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
