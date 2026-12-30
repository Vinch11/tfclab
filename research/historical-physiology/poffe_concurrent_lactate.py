#!/usr/bin/env python3
"""Poffé same-sprint lactate screen; no raw output or historical validation."""
import argparse, hashlib, subprocess, re, math, json
from pathlib import Path
from collections import Counter
import numpy as np
from scipy.stats import beta
SHA="2ce3b5b0443f00c23087cfce2510408265b71a6b167e775c3113a779062f1953"
SPANS = dict(id=(0,8),group=(8,24),age=(24,29),mass=(29,36),map=(64,74),peak=(85,93),mean=(93,101),pre=(109,117),post=(117,126),duration=(126,133))
MODELS={"B0":(), "B1":(1,), "B2":(0,), "B3":(3,), "B4":(0,2), "M1":(0,2,1)}
def load(path, nominal=False):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=SHA: raise ValueError("source hash mismatch")
    lines=[x for x in subprocess.check_output(["pdftotext","-layout",str(path),"-"],text=True).splitlines() if x.strip()]
    if len(lines)!=33 or not all(k in lines[0].split() for k in ["Subject","Dataset","Age","Bmass","MAP_Ramp","Pmax_15","Pavg_15","BLC_pre","BLC_Post","T_15"]): raise ValueError("unexpected source structure")
    rows={}; conflicted=set(); current=None
    for line in lines[1:]:
        data={k:line[a:b].strip() for k,(a,b) in SPANS.items()}
        if data["id"]:
            if not data["id"].isdigit() or data["group"] not in ("Weber","Kleinschmidt"): raise ValueError("unrecognized key")
            current=(data["group"],data["id"])
            if current in rows: raise ValueError("duplicate key")
            rows[current]=data
        elif current is None: raise ValueError("orphan continuation")
        else:
            for k,v in data.items():
                if v and rows[current][k] and rows[current][k]!=v: conflicted.add(current)
                elif v: rows[current][k]=v
    if len(rows)!=31: raise ValueError("unexpected participant count")
    inputs=[]; exclusions=Counter(); source_counts=Counter()
    for key,v in rows.items():
        group=key[0]; source_counts[group]+=1
        if key in conflicted: exclusions["contradictory_wrapped_cell"]+=1; continue
        try:
            age,mass,map_,peak,mean,pre,post,duration=(float(v[k].replace(",",".")) for k in ("age","mass","map","peak","mean","pre","post","duration"))
        except ValueError: exclusions["missing_or_nonnumeric_required_field"]+=1; continue
        if not all(map(math.isfinite,(age,mass,map_,peak,mean,pre,post,duration))): exclusions["nonfinite"]+=1; continue
        if age<18 or duration<=0 or (not nominal and duration!=15) or min(mass,map_,peak,mean)<=0 or peak<mean or pre<0 or post<pre:
            exclusions["ineligible_age_duration_or_measurement"]+=1; continue
        inputs.append((group,[peak/mass,mean/mass,map_/mass,(peak-map_)/mass],post-pre))
    return inputs,dict(exclusions),dict(source_counts)
def pred(X,y,cols,tr,te):
    mu=y[tr].mean()
    if not cols:return np.full(len(te),mu)
    x=X[:,cols]; xm=x[tr].mean(axis=0); sd=x[tr].std(axis=0)
    if np.any(sd==0):raise ValueError("constant feature")
    z=(x[tr]-xm)/sd
    co=np.linalg.solve(z.T@z+np.eye(len(cols)),z.T@(y[tr]-mu))
    return mu+(x[te]-xm)/sd@co
def eval_(rows,exclusions,counts):
    g=np.array([r[0] for r in rows]); X=np.array([r[1] for r in rows]); y=np.array([r[2] for r in rows]); n=len(y)
    out={"n":n,"source_counts":counts,"included":dict(Counter(g)),"excluded":exclusions,"scope":"same-bout blood lactate rise; no longitudinal or independent-effort validation"}
    if any(sum(g==k)<9 for k in ("Weber","Kleinschmidt")):return {**out,"stop":"fewer than nine complete adults per source"}
    ids=np.arange(n); errors={}; stats={}
    for m,c in MODELS.items():
        p=np.zeros(n); q=np.zeros(n)
        for group in ("Weber","Kleinschmidt"):
            test=ids[g==group]; tr=ids[g!=group]
            p[test]=pred(X,y,c,tr,test)
            residuals=sorted(abs(pred(X,y,c,tr[tr!=j],np.array([j]))[0]-y[j]) for j in tr)
            q[test]=residuals[math.ceil(.9*(len(tr)+1))-1]
        e=p-y; a=abs(e); errors[m]=a; covered=int(sum(a<=q))
        stats[m]={"mae":float(a.mean()),"rmse":float(np.sqrt(np.mean(e**2))),"bias":float(e.mean()),"max_error":float(a.max()),"within_1":int(sum(a<=1)),"covered":covered,"coverage_ci95_descriptive":[float(beta.ppf(.025,covered,n-covered+1)) if covered else 0.,float(beta.ppf(.975,covered+1,n-covered)) if covered<n else 1.],"median_width":float(np.median(2*q)),"source_mae":{k:float(a[g==k].mean()) for k in ("Weber","Kleinschmidt")}}
    best=min((m for m in MODELS if m!="M1"),key=lambda m:(stats[m]["mae"],m))
    m,b=stats["M1"],stats[best]; gain=1-m["mae"]/b["mae"] if b["mae"] else None; improved=int(sum(errors["M1"]<errors[best]))
    return {**out,"models":stats,"best_baseline":best,"gain":gain,"strictly_improved":improved,"gates":{"mae":m["mae"]<=1,"bias":abs(m["bias"])<=.5,"within_1":m["within_1"]/n>=.8,"gain":gain is not None and gain>=.15,"improvement":improved/n>=2/3,"coverage":m["covered"]/n>=.8,"width":m["median_width"]<=4}}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("pdf");p.add_argument("--nominal",action="store_true")
    args=p.parse_args(); result=eval_(*load(args.pdf,args.nominal)); result["duration_rule"]="nominal 15 s" if args.nominal else "exactly 15 s"; print(json.dumps(result,indent=2,sort_keys=True,allow_nan=False))
