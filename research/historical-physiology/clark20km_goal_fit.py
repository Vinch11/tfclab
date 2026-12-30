"""Research only. Clark 2014 S1 20km TT. No row outputs."""
import hashlib
import json
import math
import re
import subprocess
import sys
from pathlib import Path
import numpy as np

SHA="2645bf86505f32908e43e044095720d30391fa9189b527978b0603ebeae2d2d8"

def require(ok,msg):
    if not ok:
        raise ValueError(msg)

def load(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest()==SHA,"unexpected source hash")
    lines=subprocess.check_output(["pdftotext","-layout",str(path),"-"],encoding="utf-8").splitlines()
    blocks={}
    for i,line in enumerate(lines):
        match=re.fullmatch(r"CRASH (SHORT|LONG)\s*TEST ([24])",line.strip())
        if not match:
            continue
        key=(match[1],int(match[2]))
        require(key not in blocks,"duplicate block")
        header=" ".join(lines[i+2].upper().split()).replace("V02","VO2")
        require(header=="NAME AGE WEIGHT WL FWL PPO PPO/KG VT VT/KG VT HR (OBLA) LIP/KG LIP HR TT PO TIME TT HR RPM 220W EFF VO2 PEAK VE","wrong header")
        rows={}
        for line in lines[i+3:]:
            p=line.split()
            if not p or p[0].upper() in ("AVE","SD"):
                break
            require(len(p)==21 and p[0] not in rows,"row width or duplicate")
            try:
                # Read only requested columns and checks; never emit row values.
                w,ppo,ppokg,obla,oblakg,tt,eff=(float(p[j]) for j in (2,5,6,10,11,13,18))
            except ValueError:
                raise ValueError("non-numeric required field") from None
            require(all(math.isfinite(z) and z>0 for z in (w,ppo,ppokg,obla,oblakg,tt,eff)),"invalid value")
            require(obla<=ppo and eff<100,"unit or reference error")
            require(abs(ppo/w-ppokg)<=.1 and abs(obla/w-oblakg)<=.1,"relative power check failed")
            rows[p[0]]=(tt,ppo,obla,eff)
        blocks[key]=rows
    out=[]; seen=set()
    for arm,n in (("SHORT",9),("LONG",10)):
        a,b=(blocks[(arm,i)] for i in (2,4))
        require(len(a)==n and set(a)==set(b),"unmatched rows")
        require(not seen.intersection(a),"ambiguous key across arms")
        seen.update(a)
        for k,r in a.items():
            out.append((*r,b[k][0]))
    require(len(out)==19,"unexpected n")
    data=np.asarray(out)
    return data[:,:4],data[:,4]

def predict(model,x,y,q):
    if model=="I":
        return float(y.mean())
    if model=="S":
        return float(q[0])
    k={"B":1,"B2":2,"B3":3,"M":4}[model]
    z=x[:,:k]
    mu,sd=z.mean(axis=0),z.std(axis=0)
    require(np.all(sd>0),"zero variance")
    design=np.column_stack((np.ones(len(z)),(z-mu)/sd))
    coef,_,rank,_=np.linalg.lstsq(design,y,rcond=None)
    require(rank==k+1,"rank deficient")
    return float(np.r_[1,(q[:k]-mu)/sd]@coef)

def eval_model(name,x,y):
    idx=np.arange(len(y)); preds=[]; covers=[]; widths=[]
    for h in idx:
        train=idx[idx!=h]
        p=predict(name,x[train],y[train],x[h])
        preds.append(p)
        lows=[]; highs=[]
        for i in train:
            inner=train[train!=i]
            r=abs(predict(name,x[inner],y[inner],x[i])-y[i])
            q=predict(name,x[inner],y[inner],x[h])
            lows.append(q-r); highs.append(q+r)
        m=len(train)
        lo=math.floor((m+1)*.1); hi=math.ceil((m+1)*.9)
        require(1<=lo<=hi<=m,"quantile index")
        l,higher=sorted(lows)[lo-1],sorted(highs)[hi-1]
        require(l<=higher and np.isfinite([p,l,higher]).all(),"bad interval")
        covers.append(l<=y[h]<=higher); widths.append(higher-l)
    err=np.asarray(preds)-y
    bias=float(err.mean()); sd=float(err.std(ddof=1))
    return {"mae_w":float(abs(err).mean()),"mae_rel":float(np.mean(abs(err/y))),
            "rmse_w":float(np.sqrt(np.mean(err**2))),"bias_w":bias,
            "loa_w":[bias-1.96*sd,bias+1.96*sd],
            "within20_n":int(np.sum(abs(err)<=20)),"within40_n":int(np.sum(abs(err)<=40)),
            "covered_n":int(np.sum(covers)),"median_width_w":float(np.median(widths))}

def main():
    require(len(sys.argv)==2,"usage: runner PRIVATE_PDF")
    x,y=load(Path(sys.argv[1])); n=len(y)
    m={k:eval_model(k,x,y) for k in ("I","S","B","B2","B3","M")}
    gains={}
    for base,new in (("B","B2"),("B2","B3"),("B3","M")):
        b,t=m[base]["mae_w"],m[new]["mae_w"]
        gains[base+"_to_"+new]={"w":b-t,"fraction":(b-t)/b if b>0 else None}
    g=gains["B3_to_M"]; t=m["M"]
    gates={"n":n>=25,"mae":t["mae_w"]<=15,"within20":t["within20_n"]/n>=.9,
           "coverage":t["covered_n"]/n>=.9,"width":t["median_width_w"]<=80,
           "gain_w":g["w"]>=3,"gain_rel":g["fraction"] is not None and g["fraction"]>=.1,
           "beat_B":t["mae_w"]<m["B"]["mae_w"],"beat_S":t["mae_w"]<m["S"]["mae_w"],
           "beat_I":t["mae_w"]<m["I"]["mae_w"]}
    print(json.dumps({"version":"clark-20km-v1","source_hash":SHA,"n":n,"models":m,"gains":gains,
                      "gates":gates,"exploratory_pass":all(gates.values()),
                      "admission":False,"prescription_allowed":False},sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
