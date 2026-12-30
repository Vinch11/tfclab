#!/usr/bin/env python3
"""Frozen Poffé native inverse test. No row-level output; native IPC private."""
import argparse, hashlib, subprocess, math, json
from pathlib import Path
from collections import Counter
import numpy as np
from scipy.stats import beta
SHA="2ce3b5b0443f00c23087cfce2510408265b71a6b167e775c3113a779062f1953"
SPANS=dict(id=(0,8),group=(8,24),age=(24,29),mass=(29,36),pre=(109,117),post=(117,126),duration=(126,131),talac=(131,137),vo2=(148,155),target=(163,170),mlss=(170,175))
FIELDS=("age","mass","pre","post","duration","talac","vo2","target","mlss")
GROUPS=("Kleinschmidt","Weber")
MODELS={"B0":(),"B1":(0,),"B2":(1,),"B3":(2,),"B4":(1,2)}
def acquire(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=SHA: raise ValueError("source hash mismatch")
    lines=[x for x in subprocess.check_output(["pdftotext","-layout",str(path),"-"],text=True).splitlines() if x.strip()]
    if len(lines)!=33 or not all(k in lines[0].split() for k in ("Subject","Dataset","Age","Bmass","BLC_pre","BLC_Post","T_15","Talac","VO2max_rel","vLAmax","MLSS")): raise ValueError("unexpected source structure")
    rows={}; conflicted=set(); current=None
    for line in lines[1:]:
        data={k:line[a:b].strip() for k,(a,b) in SPANS.items()}
        if data["id"]:
            if not data["id"].isdigit() or data["group"] not in GROUPS: raise ValueError("unrecognized key")
            current=(data["group"],data["id"])
            if current in rows: raise ValueError("duplicate key")
            rows[current]=data
        elif current is None: raise ValueError("orphan continuation")
        else:
            for k,v in data.items():
                if v and rows[current][k] and rows[current][k]!=v: conflicted.add(current)
                elif v: rows[current][k]=v
    if len(rows)!=31: raise ValueError("unexpected participant count")
    inputs=[]; exclusions={g:Counter() for g in GROUPS}; counts=Counter()
    for key,v in rows.items():
        group=key[0]; counts[group]+=1
        if key in conflicted: exclusions[group]["conflicting_required_cell"]+=1; continue
        try: d={k:float(v[k].replace(",",".")) for k in FIELDS}
        except ValueError: exclusions[group]["missing_or_nonnumeric_required_field"]+=1; continue
        if not all(map(math.isfinite,d.values())): exclusions[group]["nonfinite"]+=1; continue
        if not (d["age"]>=18 and d["mass"]>0 and 10<=d["vo2"]<=100 and d["mlss"]>0 and d["target"]>0 and d["post"]>=d["pre"]>=0 and 0<=d["talac"]<d["duration"]):
            exclusions[group]["ineligible_age_or_measurement"]+=1; continue
        inputs.append({"group":group,**d})
    return inputs,dict(counts),{g:dict(c) for g,c in exclusions.items()}
def stats(y,p):
    e=p-y; a=abs(e); c=np.searchsorted([.35,.55,.75],p,side="right"); r=np.searchsorted([.35,.55,.75],y,side="right")
    dist=abs(c-r); matrix=np.zeros((4,4),int)
    np.add.at(matrix,(r,c),1)
    return dict(mae=float(a.mean()),rmse=float(np.sqrt(np.mean(e**2))),bias=float(e.mean()),max_abs=float(a.max()),ordinal=[int(sum(dist==0)),int(sum(dist==1)),int(sum(dist>=2))],matrix=matrix.tolist())
def ci(k,n):
    if n==0:return None
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]
def baseline(x,y,tr,te,cols):
    if not cols:return np.full(sum(te),np.median(y[tr]))
    m=x[:,cols]; xt=m[tr]
    mu=xt.mean(axis=0); sd=xt.std(axis=0)
    if np.any(sd==0):raise ValueError("constant baseline")
    z=(m-mu)/sd
    design=np.column_stack([np.ones(len(z)),z])
    coef,_,rank,_=np.linalg.lstsq(design[tr],y[tr],rcond=None)
    if rank!=len(cols)+1:raise ValueError("rank-deficient baseline")
    return design[te]@coef
def study(rows,counts,exclusions,native_root):
    g=np.array([r["group"] for r in rows]); y=np.array([r["target"] for r in rows])
    out={"source_counts":counts,"exclusions":exclusions,"included":{k:int(sum(g==k)) for k in GROUPS},"groups":{}}
    if not len(rows):return {**out,"stop":"no eligible rows"}
    inputs=[{k:r[k] for k in ("mlss","vo2","mass")} for r in rows]
    completed=subprocess.run(["node",str(Path(__file__).with_name("poffeNativeMlssAdapter.mjs")),str(native_root)],input=json.dumps(inputs),text=True,stdout=subprocess.PIPE,check=True)
    native=np.array(json.loads(completed.stdout),float)
    if native.shape!=(len(y),4) or not np.isfinite(native).all():raise ValueError("native output shape")
    mlss=np.array([r["mlss"] for r in rows]); mass=np.array([r["mass"] for r in rows]); vo2=np.array([r["vo2"] for r in rows])
    vo2abs=vo2*mass/1000; fraction=mlss/(vo2abs*20.9*1000/60*.23); x=np.column_stack([mlss/mass,vo2abs,fraction])
    duration=np.array([r["duration"] for r in rows]); talac=np.array([r["talac"] for r in rows]); delta=np.array([r["post"]-r["pre"] for r in rows])
    for group in GROUPS:
        te=g==group; tr=~te; n=int(sum(te)); nt=int(sum(tr))
        if not n:continue
        ref=y[te]; raw,p,lo,hi=native[te].T
        cover=(lo<=ref)&(hi>=ref); cat=lambda z:np.searchsorted([.35,.55,.75],z,side="right")
        keep=cat(lo)==cat(hi); dist=abs(cat(p)-cat(ref)); k=int(sum(keep)); kex=int(sum(keep&(dist==0)))
        a=abs(p-ref); t={"n":n,"train_n":nt,"qa":{"nominal_15_within_0.1":int(sum(te&(abs(duration-15)<=.10000001))),"published_rate_within_0.02_actual":int(sum(te&(abs(delta/(duration-talac)-y)<=.02))),"published_rate_within_0.02_fixed15":int(sum(te&(talac<15)&(abs(np.divide(delta,15-talac,out=np.full_like(delta,np.inf),where=talac<15)-y)<=.02))),"fraction_outside_native_domain":int(sum(te&((fraction<.45)|(fraction>.95))))},"P":{**stats(ref,p),"raw_mae":float(np.mean(abs(raw-ref))),"native_raw_bounds":int(sum((raw==.1)|(raw==1.2))),"effective_bounds":int(sum((p==.2)|(p==1.05))),"covered":int(sum(cover)),"coverage_ci95":ci(int(sum(cover)),n),"median_width":float(np.median(hi-lo)),"determined":k,"determined_ordinal":[kex,int(sum(keep&(dist==1))),int(sum(keep&(dist>=2)))],"determined_exact_ci95":ci(kex,k),"ref_outside_effective_bounds":int(sum((ref<.2)|(ref>1.05)))}}
        if min(n,nt)>=8:
            errors={}
            for name,cols in MODELS.items():
                b=baseline(x,y,tr,te,cols); t[name]=stats(ref,b); errors[name]=abs(b-ref)
            best=min(MODELS,key=lambda b:(t[b]["mae"],b)); gain=1-t["P"]["mae"]/t[best]["mae"] if t[best]["mae"]>0 else None
            improved=int(sum(a<errors[best]))
            t.update(best=best,gain=gain,improved=improved,gates={"gain":gain is not None and gain>=.1,"individual":improved/n>=.7,"coverage":bool(sum(cover)/n>=.8),"no_determined_nonadjacent":int(sum(keep&(dist>=2)))==0})
        else:t["stop_baselines"]="fewer than 8 in either group"
        out["groups"][group]=t
    return out
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("pdf");p.add_argument("native_root"); a=p.parse_args()
    print(json.dumps(study(*acquire(a.pdf),a.native_root),sort_keys=True,indent=2,allow_nan=False))
