#!/usr/bin/env python3
"""Frozen research-only distance contrast analysis. Aggregate outputs only."""
import argparse, collections, hashlib, json, math, pathlib, subprocess, sys
import numpy as np
import openpyxl

SHA="6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135"
ADAPTER="22fb3b715456b1a1ed510278b39d2da38314d295"
COLS=("id","group","v_vo2_max","v_mlss","re_mlss","t_100","t_1000","t_3000","vlamax_abs")
SPEC={"B0":[],"B1":["a","r"],"B2":["a","r","e"],"B3":["a","r","e","s"],
      "M1":["a","r","g1"],"M2":["a","r","e","g2"],"M3":["a","r","e","s","g2"],
      "M4":["a","r","e","s","h"],"M5":["a","r","e","s","h","g2"]}
COMPARE={"M1":["B1"],"M2":["B2"],"M3":["B3"],"M4":["B3"],"M5":["M4","M3"]}

def read(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA: raise ValueError("source checksum")
    book=openpyxl.load_workbook(path,read_only=True,data_only=True)
    if len(book.sheetnames)!=1: raise ValueError("sheet schema")
    it=iter(book.active.values); hdr=list(next(it))
    if any(hdr.count(k)!=1 for k in COLS): raise ValueError("column schema")
    ix=[hdr.index(k) for k in COLS]
    by=collections.defaultdict(list); excluded=collections.Counter()
    for row in it:
        if row[ix[0]] is None: continue
        r=dict(zip(COLS,[row[i] for i in ix]));by[r["id"]].append(r)
    book.close(); out=[]
    for group in by.values():
        if len(group)!=1:
            excluded["duplicate_rows"]+=len(group);continue
        row=group[0]
        if row["group"] not in ("sprint","endurance"):
            excluded["invalid_group"]+=1;continue
        try:
            a,l,e,t,s,z,h=map(float,[row[k] for k in COLS[2:]])
            if not (all(map(math.isfinite,(a,l,e,t,s,z,h))) and 0<l<a and min(e,t,s,z,h)>0): raise ValueError()
        except (ValueError,TypeError):
            excluded["invalid_or_missing"]+=1;continue
        out.append(dict(a=a,l=l,e=e,r=l/a,s=(100/t)/a,y=100*(1-3*s/z),h=h,group=row["group"]))
    return out,dict(entrants=sum(map(len,by.values())),unique_keys=len(by),excluded=dict(excluded))

def native(rows,adapter,root):
    b=adapter.read_bytes()
    if hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()!=ADAPTER: raise ValueError("adapter checksum")
    request=[{k:r[k] for k in ("a","l","e")} for r in rows]
    cp=subprocess.run(["node",str(adapter),str(root)],input=json.dumps(request),text=True,capture_output=True,check=True)
    out=json.loads(cp.stdout)
    if len(out)!=len(rows): raise ValueError("native output size")
    for r,o in zip(rows,out):
        r["g1"]=o["P1"]["point"];r["g2"]=o["P2"]["point"]
        r["g1stable"]=o["P1"]["stable"] is not None;r["g2stable"]=o["P2"]["stable"] is not None
        if not (math.isfinite(r["g1"]) and math.isfinite(r["g2"])): raise ValueError("native nonfinite")

def predict(X,y,train,test):
    if X.shape[1]==0:
        return np.full(len(test),np.median(y[train])),0
    x=X[train]; mu=x.mean(axis=0); sd=x.std(axis=0); sd[sd==0]=1
    design=np.column_stack([np.ones(len(train)),(x-mu)/sd])
    fit,_,rank,_=np.linalg.lstsq(design,y[train],rcond=None)
    return np.column_stack([np.ones(len(test)),(X[test]-mu)/sd])@fit,int(rank)

def loao(X,y):
    n=len(y); ids=np.arange(n); pred=np.empty(n); q=np.empty(n); ranks=[]
    for i in ids:
        tr=ids[ids!=i]; test=np.array([i])
        p,rank=predict(X,y,tr,test);pred[i]=p[0];ranks.append(rank)
        er=[]
        for j in tr:
            pp,_=predict(X,y,tr[tr!=j],np.array([j]));er.append(abs(float(pp[0]-y[j])))
        k=math.ceil(.8*(len(er)+1))
        q[i]=sorted(er)[k-1] if k<=len(er) else np.nan
    return pred,q,ranks

def wilson(k,n):
    if not n:return None
    z=1.959963984540054;p=k/n; den=1+z*z/n
    mid=(p+z*z/(2*n))/den;half=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den
    return [max(0.,mid-half),min(1.,mid+half)]

def summarize(p,q,y,ranks):
    err=p-y;ae=abs(err);n=len(y);valid=np.isfinite(q);hit=int(np.sum((ae<=q)&valid));within=int(np.sum(ae<=3))
    return dict(n=n,mae=float(ae.mean()),rmse=float(np.sqrt(np.mean(err**2))),bias=float(err.mean()),
         max_abs=float(ae.max()),within3=within,within3_wilson95=wilson(within,n),
         intervals=int(valid.sum()),coverage=hit,coverage_wilson95=wilson(hit,n),median_width=float(np.median(2*q[valid])) if valid.any() else None,
         rank_min=min(ranks),rank_max=max(ranks))

def evaluate(rows):
    y=np.array([r["y"] for r in rows]);n=len(y)
    res={}; errors={}
    for m,keys in SPEC.items():
        X=np.array([[r[k] for k in keys] for r in rows]).reshape(n,len(keys))
        p,q,rank=loao(X,y);res[m]=summarize(p,q,y,rank);errors[m]=abs(p-y)
    best=min(("B0","B1","B2","B3"),key=lambda k:res[k]["mae"])
    boot=np.random.default_rng(595).integers(0,n,size=(2000,n))
    comparisons={}
    for m,baselines in COMPARE.items():
        comparisons[m]={}
        for b in dict.fromkeys(baselines+[best]):
            delta=errors[b]-errors[m];gain=float(delta.mean());relative=gain/res[b]["mae"] if res[b]["mae"]>0 else None
            ci=np.quantile(delta[boot].mean(axis=1),[.025,.975]).tolist()
            improved=int(np.sum(delta>1e-12));s=res[m]
            gates=dict(gain=relative is not None and relative>=.1,improved=improved/n>=.7,bootstrap=ci[0]>0,
                       within3=s["within3"]/n>=.8,coverage=s["coverage"]/n>=.8,width=s["median_width"] is not None and s["median_width"]<=6)
            comparisons[m][b]=dict(gain=gain,relative_gain=relative,improved=improved,ci95=ci,gates=gates,exploratory_pass=all(gates.values()))
    groups={}
    for g in ("endurance","sprint"):
        mask=np.array([r["group"]==g for r in rows]);count=int(mask.sum())
        groups[g]=dict(n=count,mae={m:float(e[mask].mean()) for m,e in errors.items()} if count>=5 else None)
    return dict(models=res,comparisons=comparisons,best_standard_descriptive=best,groups=groups,
                native_stable_heuristic={"g1":sum(r["g1stable"] for r in rows),"g2":sum(r["g2stable"] for r in rows)},
                target_negative_count=int((y<0).sum()))

def main():
    p=argparse.ArgumentParser()
    p.add_argument("source",type=pathlib.Path);p.add_argument("adapter",type=pathlib.Path);p.add_argument("native",type=pathlib.Path)
    args=p.parse_args()
    rows,desc=read(args.source)
    result=dict(source_sha256=SHA,n=len(rows),dataset=desc)
    if len(rows)<16:result["status"]="insufficient_n"
    else:
        native(rows,args.adapter,args.native);result.update(evaluate(rows));result["status"]="exploratory"
    print(json.dumps(result,indent=2,allow_nan=False))

if __name__=="__main__":
    try: main()
    except Exception: sys.exit("input/analysis rejected (no participant output)")
