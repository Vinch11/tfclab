"""Research only: fixed adult group-transfer experiment, aggregates only."""
import argparse
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from scipy.stats import beta
from openpyxl import load_workbook

SHA = "7465fd321957e6a7e7173bbfe8aae3c9684d371c878df187b345022484f89806"
METHODS = {"B0": (), "B1": (0,), "B2": (1,), "B3": (0,1), "M1": (0,1,2)}
ZHAO = {
"peerj-14-21682-s001.xlsx":"ba7183e8d8145eef312961db362224f6ca88e6b37b60892f12fc7c44187a3c50",
"peerj-14-21682-s002.xlsx":"4331570381425d7237a8a96e8150f25cc945f5eda2b88aaa59f97b3d08661656",
"peerj-14-21682-s003.xlsx":"f71dea80c807719505ffd2c7f6b79bdc494c25b2816cd03fc8e7ff2938b3434a"}
def verify(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError("checksum mismatch: " + path.name)
def finite(x):
    return type(x) in (float,int) and math.isfinite(x)
def read(path):
    verify(path,SHA)
    w=load_workbook(path,read_only=True,data_only=True)
    try: rows=list(w["Arkusz1"].values)
    finally: w.close()
    h=rows[0]
    required={5:"Subject_NR",6:"Group",7:"Age  (years)",23:"RTW",24:"RPP",25:"FI",28:"LA WIN at rest [mmol/L]",29:"LA WIN post [mmol/L)",30:"LA WIN Delta"}
    assert all(h[i-1]==v for i,v in required.items())
    assert rows[1][22:25]==("J.kg-1","W.kg-1","Fatigue index (%)")
    rows=[r for r in rows[2:] if r[4] is not None]
    ids=Counter(r[4] for r in rows)
    groups=Counter(r[5] for r in rows)
    assert len(rows)==32 and sorted(groups.values())==[13,19]
    names={key: ("source_n13" if n==13 else "source_n19") for key,n in groups.items()}
    exclusions=Counter();g=[];x=[];y=[]
    for r in rows:
        key, group, age, work, peak, fi, rest, post, delta=(r[i-1] for i in [5,6,7,23,24,25,28,29,30])
        if ids[key]!=1 or group not in names:
            exclusions["ambiguous_key_or_group"]+=1;continue
        if not finite(age) or age<18:
            exclusions["adult_not_attested"]+=1;continue
        if not all(finite(v) for v in (work,peak,fi,rest,post,delta)):
            exclusions["missing_nonfinite"]+=1;continue
        if not (work>0 and peak>0 and 0<=fi<=100 and work/30<=1.01*peak):
            exclusions["invalid_mechanical"]+=1;continue
        if abs(delta-(post-rest))>.05+1e-12:
            exclusions["delta_inconsistent"]+=1;continue
        g.append(names[group]);x.append([peak,work,fi]);y.append(delta)
    return np.array(x,float).reshape(-1,3), np.array(y,float),np.array(g),{
        "acquired":len(rows),"admitted":len(y),"excluded":dict(exclusions),
        "group_sizes":dict(Counter(g))}
def zhao_qc(root):
    out={}
    for i,(name,sha) in enumerate(ZHAO.items(),1):
        p=root/name;verify(p,sha)
        wb=load_workbook(p,read_only=True,data_only=True)
        try:
            rows=list(wb.active.values)
            header=[str(v).strip().lower() for v in rows[0] if v is not None]
            data=[r for r in rows[1:] if any(v is not None for v in r)]
            result={"sha256":sha,"rows":len(data),"age_column":any("age"==v or v.startswith("age ") for v in header),
                    "participant_id_column":any(v in {"id","participant","subject","subject_nr","participant_id","subject_id"} for v in header)}
            if i<3:
                assert rows[0][0]=="groups"
                result["group_counts"]=sorted(Counter(r[0] for r in data).values())
                result["unique_group_codes"]=len(set(r[0] for r in data))
            out[name]=result
        finally: wb.close()
    return {"files":out,"eligible_pairs":0,"reason":"no age column; no normative adult criterion; no athlete identifier outside group for joins; no fit"}
def predict(x,y,xt,method):
    cols=METHODS[method]
    if not cols: return np.full(len(xt),np.median(y))
    a=x[:,cols];b=xt[:,cols]
    mean=a.mean(axis=0);sd=a.std(axis=0);sd=np.where(sd==0,1.,sd)
    a=(a-mean)/sd;b=(b-mean)/sd
    ym=y.mean()
    coef=np.linalg.solve(a.T@a+np.eye(len(cols)),a.T@(y-ym))
    return ym+b@coef
def width_radius(x,y,method):
    n=len(y);rank=math.ceil(.9*(n+1))
    if rank>n:return None
    errs=[]
    for i in range(n):
        mask=np.arange(n)!=i
        errs.append(abs(predict(x[mask],y[mask],x[i:i+1],method)[0]-y[i]))
    return float(np.sort(errs)[rank-1])
def cp(k,n):
    if n==0:return None
    return [0. if k==0 else float(beta.ppf(.025,k,n-k+1)),1. if k==n else float(beta.ppf(.975,k+1,n-k))]
def assess(x,y,splits):
    n=sum(len(te) for tr,te in splits)
    pred={m:[] for m in METHODS};rad={m:[] for m in METHODS};truth=[]
    for tr,te in splits:
        assert not set(tr)&set(te)
        truth.extend(y[te])
        for method in METHODS:
            pred[method].extend(predict(x[tr],y[tr],x[te],method))
            radius=width_radius(x[tr],y[tr],method)
            rad[method].extend([radius]*len(te))
    truth=np.array(truth);assert len(truth)==n
    metrics={};errors={}
    for method in METHODS:
        err=np.array(pred[method])-truth;ae=np.abs(err);errors[method]=ae
        near=int(np.sum(ae<=1))
        m={"n":n,"mae":float(ae.mean()),"rmse":float(np.sqrt(np.mean(err**2))),
           "bias":float(err.mean()),"median_abs_error":float(np.median(ae)),
           "within_1":near,"within_1_ci95":cp(near,n)}
        if any(z is None for z in rad[method]):
            m.update({"covered":None,"coverage_ci95":None,"median_width":None})
        else:
            rr=np.array(rad[method]);k=int(np.sum(ae<=rr))
            m.update({"covered":k,"coverage_ci95":cp(k,n),"median_width":float(np.median(2*rr))})
        metrics[method]=m
    baseline=min(("B0","B1","B2","B3"),key=lambda m:metrics[m]["mae"])
    m=metrics["M1"];base=metrics[baseline]["mae"];gain=1-m["mae"]/base if base>0 else None
    improved=int(np.sum(errors["M1"]<errors[baseline]))
    passed={"mae":m["mae"]<=1,"gain":gain is not None and gain>=.15,
      "individual_improvement":improved/n>=2/3,"bias":abs(m["bias"])<=.5,
      "within_1":m["within_1"]/n>=.8,
      "coverage":m["covered"] is not None and m["covered"]/n>=.8,
      "width":m["median_width"] is not None and m["median_width"]<=4}
    return {"methods":metrics,"best_baseline":baseline,"gain":gain,"improved":improved,"criteria":passed,"criteria_count":sum(passed.values())}
def run(path,zhao_root):
    x,y,g,qc=read(path);n=len(y)
    out={"source_sha256":SHA,"qc":qc,"experiments":{},"zhao_qc":zhao_qc(zhao_root)}
    if n>=12:
        idx=np.arange(n);out["experiments"]["LOAO"]=assess(x,y,[(idx[idx!=i],idx[idx==i]) for i in idx])
    else: out["experiments"]["LOAO"]={"not_evaluable":"n<12"}
    for src,dst in (("source_n13","source_n19"),("source_n19","source_n13")):
        tr=np.flatnonzero(g==src);te=np.flatnonzero(g==dst)
        key=src+"_to_"+dst
        out["experiments"][key]=assess(x,y,[(tr,te)]) if len(tr)>=8 and len(te)>=5 else {"not_evaluable":"train<8 or test<5","train":len(tr),"test":len(te)}
    return out
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("s1",type=Path);p.add_argument("zhao_root",type=Path)
    a=p.parse_args();print(json.dumps(run(a.s1,a.zhao_root),sort_keys=True,indent=2,allow_nan=False))
