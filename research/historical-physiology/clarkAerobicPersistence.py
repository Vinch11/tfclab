"""Research only: phase-held-out Clark VO2peak and W4 persistence. Aggregate stdout."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import sys
import numpy as np
import pdfplumber
from clarkTtEconomyPilot import (SHA, GROUPS, LAYOUT, PUBLISHED, Stop, require,
                               read_cell, is_positive, exact_interval)

# Source article Table 1, pre = mean T1/T2; post = T4.
REFERENCE = {"short":{"pre":(4.6,266),"post":(4.7,276)},
             "long":{"pre":(4.7,298),"post":(4.9,306)}}
MODELS={"vo2":("B0","B1","M","B2","M2"),"w4":("B0","B1","B2","M2")}
MARGINS={"vo2":(5,3,1),"w4":(10,10,5)}

def read_source(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest()==SHA,"SOURCE_HASH_MISMATCH")
    tables={}
    with pdfplumber.open(path) as pdf:
        require(len(pdf.pages)==5,"PAGE_COUNT")
        for group, layout in LAYOUT.items():
            n=GROUPS[group]
            for pg,y,v in layout:
                words=pdf.pages[pg].extract_words(x_tolerance=1,y_tolerance=2)
                hdr=" ".join(w["text"].upper() for w in words if abs(w["top"]-y)<=.6)
                abs_hdr="".join(w["text"].upper() for w in words
                                if y-18<w["top"]<y-.6 and 740<=w["x0"]<780)
                require(all(s in hdr for s in ("NAME","AGE","WEIGHT","PPO","TT","(OBLA)"))
                        and ("VO2" in hdr or "V02" in hdr) and abs_hdr=="ABS",
                        "HEADER_MISMATCH")
                rows={}
                for line in range(1,n+1):
                    ws=[w for w in words if abs(w["top"]-(y+15*line))<=.6]
                    keys=[w["text"] for w in ws if w["x0"]<45]
                    require(len(keys)==1 and keys[0] not in rows,"KEY_AMBIGUOUS")
                    age=read_cell(ws,50,85)
                    require(age is not None and age.is_integer(),"AGE_UNREADABLE")
                    rows[keys[0]]={"age":int(age),"mass":read_cell(ws,85,125),
                                  "ppo":read_cell(ws,200,239),"tt":read_cell(ws,520,560),
                                  "w4":read_cell(ws,395,438),"absvo2":read_cell(ws,740,780)}
                tables[group,v]=rows
    return tables

def cohort(tables):
    aud={"source_people":0,"source_visits":0,"excluded_minor":0,
         "excluded_incomplete_or_incoherent":0,"complete":0,"published_checks":0,
         "groups":{}}
    people=[]
    for group,n in GROUPS.items():
        series=[tables[group,v] for v in range(1,5)]
        keys=set(series[0])
        require(len(keys)==n and all(set(s)==keys for s in series),"NONBIJECTIVE_KEYS")
        aud["source_people"]+=n
        aud["source_visits"]+=4*n
        for phase in ("pre","post"):
            t,p=PUBLISHED[group][phase]
            o,w=REFERENCE[group][phase]
            for field,target,tol in (("tt",t,1),("ppo",p,1),("absvo2",o,.1),("w4",w,1)):
                values=[x[field] for j in ((0,1) if phase=="pre" else (3,))
                        for x in series[j].values()]
                require(all(is_positive(x) for x in values),"PUBLISHED_MEAN_MISSING_"+field)
                require(abs(float(np.mean(values))-target)<=tol+1e-10,
                        "PUBLISHED_MEAN_MISMATCH_"+group+"_"+phase+"_"+field)
                aud["published_checks"]+=1
        included=0
        for key in series[0]:
            rows=[s[key] for s in series]
            require(len({x["age"] for x in rows})==1,"AGE_CONFLICT")
            if rows[0]["age"]<18:
                aud["excluded_minor"]+=1
                continue
            if not all(all(is_positive(x[k]) for k in ("mass","ppo","w4","absvo2"))
                   and 20<=x["mass"]<=200 and 0<x["absvo2"]<10 and x["w4"]<x["ppo"]
                   for x in rows):
                aud["excluded_incomplete_or_incoherent"]+=1
                continue
            for x in rows:
                x["vo2"]=1000*x["absvo2"]/x["mass"]
                x["ppokg"]=x["ppo"]/x["mass"]
            people.append(rows)
            included+=1
        aud["groups"][group]=included
    aud["complete"]=len(people)
    require(len(people)>=12,"N_BELOW_12")
    return people,aud

def prediction(target, model, pairs, x):
    if model=="B1":
        return x[target]
    if model=="M":
        require(target=="vo2","MODEL_TARGET_MISMATCH")
        return 7+10.8*x["ppokg"]
    y=np.array([b[target] for a,b in pairs])
    if model=="B0":
        return float(y.mean())
    cols=[target]
    if model=="M2":
        cols.append("ppokg" if target=="vo2" else "ppo")
    X=np.array([[a[c] for c in cols] for a,b in pairs])
    mu=X.mean(0);sd=X.std(0)
    require(np.all(sd>0),"CONSTANT_COLUMN")
    A=np.column_stack([np.ones(len(X)),(X-mu)/sd])
    coef,_,rank,_=np.linalg.lstsq(A,y,rcond=None)
    require(rank==A.shape[1],"RANK_DEFICIENT")
    return float(np.r_[1,(np.array([x[c] for c in cols])-mu)/sd]@coef)

def eval_model(people,target,model):
    es=[]; widths=[]; cover=[]
    margin,_,_=MARGINS[target]
    for i,rs in enumerate(people):
        training=[(r[0],r[1]) for j,r in enumerate(people) if j!=i]
        p=prediction(target,model,training,rs[2])
        require(is_positive(p),"NONPOSITIVE_PREDICTION")
        e=p-rs[3][target]
        es.append(e)
        residues=[]
        for k,(a,b) in enumerate(training):
            h=prediction(target,model,[pair for j,pair in enumerate(training) if j!=k],a)
            require(is_positive(h),"NONPOSITIVE_CALIBRATION_PREDICTION")
            residues.append(abs(h-b[target]))
        rank=math.ceil(.9*(len(residues)+1))
        if rank<=len(residues):
            radius=sorted(residues)[rank-1]
            widths.append(2*radius);cover.append(abs(e)<=radius)
    e=np.array(es);n=len(e);k=int(np.sum(np.abs(e)<=margin));m=len(cover);c=int(sum(cover))
    bias=float(e.mean());sd=float(e.std(ddof=1))
    return {"n":n,"mae":float(np.abs(e).mean()),"rmse":float(np.sqrt(np.mean(e**2))),
            "bias":bias,"loa_descriptive":[bias-1.96*sd,bias+1.96*sd],
            "max_abs":float(np.abs(e).max()),"within_margin_n":k,
            "within_margin_ci95_pct":exact_interval(k,n),"interval_n":m,
            "covered_n":c,"coverage_ci95_pct":exact_interval(c,m),
            "median_width":float(np.median(widths)) if m else None}

def basic_gates(r,target):
    margin,mae,bias=MARGINS[target]
    return {"mae":r["mae"]<=mae,"abs_bias":abs(r["bias"])<=bias,
            "within":r["within_margin_n"]/r["n"]>=.9,
            "coverage":bool(r["interval_n"] and r["covered_n"]/r["interval_n"]>=.9),
            "width":r["median_width"] is not None and r["median_width"]<=2*margin,
            "all_intervals":r["interval_n"]==r["n"]}

def repeat(people,target):
    a,b=np.array([(r[0][target],r[1][target]) for r in people]).T
    return {"n":len(a),"mae":float(np.abs(b-a).mean()),"bias_later_minus_prior":float((b-a).mean()),
            "approx_cv_pct":float(np.std(np.log(b/a),ddof=1)*100/math.sqrt(2))}

def main(path):
    people,aud=cohort(read_source(path))
    out={"status":"exploratory_only","version":"clark_aerobic_persistence_v1","source_hash":SHA,
         "audit":aud,"targets":{}}
    for target,models in MODELS.items():
        r={m:eval_model(people,target,m) for m in models}
        gates={m:basic_gates(v,target) for m,v in r.items()}
        gains={}
        for m,comparators in (("M",("B1","B0")),("M2",("B1","B2"))):
            if m not in r: continue
            gains[m]={c:100*(1-r[m]["mae"]/r[c]["mae"]) if r[c]["mae"] else None
                      for c in comparators}
            gates[m]["gain_10pct_both"]=all(x is not None and x>=10 for x in gains[m].values())
        if target=="w4": gates["B1"]["better_than_B0"]=r["B1"]["mae"]<r["B0"]["mae"]
        out["targets"][target]={"models":r,"gates":gates,"gains_pct":gains,
                                 "preblock_repeat":repeat(people,target)}
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("pdf",type=Path)
    try: print(json.dumps(main(p.parse_args().pdf),sort_keys=True,allow_nan=False,indent=2))
    except Stop as e:
        print(json.dumps({"status":"blocked","reason":str(e)}));sys.exit(2)
    except Exception:
        print(json.dumps({"status":"blocked","reason":"UNEXPECTED_INPUT_OR_ENVIRONMENT_ERROR"}));sys.exit(3)
