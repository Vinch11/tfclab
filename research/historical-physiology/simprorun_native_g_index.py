"""G-Index native CAP cross-bout: inputs and per-person output remain local, stdout aggregate only."""
import argparse, collections, hashlib, json, math, pathlib, subprocess
import numpy as np
from scipy.stats import beta, spearmanr
import openpyxl

SHA="6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135"
MODES={"B0":(), "B1":(0,), "B2":(0,1), "B3":(2,), "B4":(3,)}
NATIVE=("P0","P1","P2")
CUT=np.array([.30,.40,.50,.60])

def dataset(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        raise ValueError("fixed data checksum mismatch")
    book=openpyxl.load_workbook(path,read_only=True,data_only=True)
    rows=iter(book.active.values)
    h=[str(v).strip() for v in next(rows)]
    required={"id","group","v_vo2_max","v_mlss","re_mlss","vlamax_abs","t_100"}
    if not required<=set(h) or len(set(h)&required)!=len(required):
        raise ValueError("required source schema absent")
    age="age" in h
    raw=[dict(zip(h,r)) for r in rows if any(v is not None for v in r)]
    ids=collections.Counter(r["id"] for r in raw)
    excluded=collections.Counter()
    X=[]; y=[]; groups=[]; ipc=[]
    for r in raw:
        if r["id"] is None or ids[r["id"]]!=1:
            excluded["missing_or_duplicate_key"]+=1; continue
        if age:
            try: valid=math.isfinite(float(r["age"])) and float(r["age"])>=18
            except (TypeError,ValueError): valid=False
            if not valid:
                excluded["adult_age_not_verified"]+=1; continue
        if r["group"] not in ("sprint","endurance"):
            excluded["group_not_eligible"]+=1; continue
        try:
            a,l,e,g,t=[float(r[k]) for k in ("v_vo2_max","v_mlss","re_mlss","vlamax_abs","t_100")]
            if not all(math.isfinite(z) and z>0 for z in (a,l,e,g,t)) or l>=a:
                raise ValueError()
        except (TypeError,ValueError):
            excluded["missing_or_invalid_required_field"]+=1; continue
        X.append([l/a,e,a,100/t-a]); y.append(g); groups.append(r["group"])
        ipc.append({"a":a,"l":l,"e":e})
    book.close()
    return np.array(X),np.array(y),np.array(groups),ipc,{
      "entrants":len(raw),"n":len(X),"age_field_in_alldata":age,
      "excluded":dict(excluded),"groups":dict(collections.Counter(groups)),
      "reference_above_legacy_native_bound_count":int(np.sum(np.array(y)>.9)),
      "reference_below_legacy_native_bound_count":int(np.sum(np.array(y)<.2))}

def fit(X,y,x,cols):
    if len(y)<8: return None
    if not cols: return float(np.median(y))
    w=X[:,cols]; mu=w.mean(axis=0); sd=w.std(axis=0)
    if np.any(sd<=1e-12): return None
    z=np.column_stack([np.ones(len(y)),(w-mu)/sd])
    if np.linalg.matrix_rank(z)!=z.shape[1]: return None
    b=np.linalg.lstsq(z,y,rcond=None)[0]
    return float(b[0]+((x[list(cols)]-mu)/sd)@b[1:])

def predict(X,y,train,test,cols):
    p=fit(X[train],y[train],X[test],cols)
    if p is None: return (np.nan,np.nan,np.nan)
    residual=[]
    for i in train:
        t=train[train!=i]
        q=fit(X[t],y[t],X[i],cols)
        if q is None: return (p,np.nan,np.nan)
        residual.append(abs(q-y[i]))
    m=len(residual); k=min(m,math.ceil(.8*(m+1)))
    d=sorted(residual)[k-1]
    return p,p-d,p+d

def outer(X,y,groups,mode):
    result={m:np.full((len(y),3),np.nan) for m in MODES}
    for i in range(len(y)):
        train=np.where(np.arange(len(y))!=i)[0] if mode=="athlete" else np.where(groups!=groups[i])[0]
        for m,c in MODES.items(): result[m][i]=predict(X,y,train,i,c)
    return result

def ci(k,n):
    if not n:return None
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]

def ordinal(v): return np.searchsorted(CUT,v,side="right")

def summary(y,p,lo,hi,center=None,stable=None):
    valid=np.isfinite(p); n=int(valid.sum())
    interval=valid&np.isfinite(lo)&np.isfinite(hi)
    yv=y[valid]; pv=p[valid]; d=pv-yv
    ref=ordinal(yv); pc=ordinal(pv) if center is None else center[valid]
    diff=abs(pc-ref)
    matrix=np.zeros((5,5),dtype=int)
    np.add.at(matrix,(ref,pc),1)
    c=int((interval&(lo<=y)&(y<=hi)).sum()); ni=int(interval.sum())
    corr=spearmanr(pv,yv).statistic if n>1 and len(set(pv))>1 and len(set(yv))>1 else None
    result={"n":n,"total":len(y),"abstention":len(y)-n,
       "mae":float(np.mean(abs(d))) if n else None,"rmse":float(np.sqrt(np.mean(d*d))) if n else None,
       "bias":float(np.mean(d)) if n else None,"max_abs":float(np.max(abs(d))) if n else None,
       "spearman":float(corr) if corr is not None and np.isfinite(corr) else None,
       "center_exact":int((diff==0).sum()),"center_adjacent":int((diff==1).sum()),
       "center_nonadjacent":int((diff>=2).sum()),"matrix_ref_rows_prediction_cols":matrix.tolist(),
       "interval_n":ni,"interval_covered":c,"interval_coverage_ci95":ci(c,ni),
       "interval_median_width":float(np.median((hi-lo)[interval])) if ni else None}
    if stable is not None:
        determ=valid&(stable>=0); nd=int(determ.sum()); sd=abs(stable[determ]-ordinal(y[determ]))
        result["determined"]={"n":nd,"fraction_total":nd/len(y),"exact":int((sd==0).sum()),
          "adjacent":int((sd==1).sum()),"nonadjacent":int((sd>=2).sum()),"exact_ci95":ci(int((sd==0).sum()),nd)}
    return result

def compare(y,p,b):
    if not np.all(np.isfinite(p)) or not np.all(np.isfinite(b)):return None
    ep=abs(p-y); eb=abs(b-y); delta=eb-ep
    gain=float(delta.mean()/eb.mean()) if eb.mean()>0 else None
    rng=np.random.default_rng(595); boot=delta[rng.integers(len(y),size=(2000,len(y)))].mean(axis=1)
    return {"relative_gain":gain,"absolute_gain":float(delta.mean()),"gain_abs_ci95":np.quantile(boot,[.025,.975]).tolist(),
     "improved":int((delta>0).sum()),"gain_gate":gain is not None and gain>=.10,
     "improved_gate":float(np.mean(delta>0))>=.70}

def analyze(X,y,groups,P,mode):
    base=outer(X,y,groups,mode)
    scores={m:summary(y,*v.T) for m,v in base.items()}
    for m,v in P.items():
        scores[m]=summary(y,*v[:,:3].T,center=v[:,3].astype(int),stable=v[:,4].astype(int))
        scores[m]["native_modelC_active"]=int(v[:,5].sum())
    available=[m for m in ("B0","B1","B2","B3") if scores[m]["n"]==len(y)]
    comparisons={}
    if available:
        best=min(available,key=lambda m:scores[m]["mae"])
        comparisons={"best_baseline":best,**{m:compare(y,P[m][:,0],base[best][:,0]) for m in ("P1","P2")}}
    d=abs(P["P2"][:,0]-y)-abs(P["P1"][:,0]-y)
    return {"scores":scores,"comparisons":comparisons,
       "P1_P2": {"point_changed":int(np.sum(P["P1"][:,0]!=P["P2"][:,0])),
       "center_changed":int(np.sum(P["P1"][:,3]!=P["P2"][:,3])),
       "determination_changed":int(np.sum(P["P1"][:,4]!=P["P2"][:,4])),
       "P2_lower_abs_error":int((d<0).sum()),"P2_higher_abs_error":int((d>0).sum())}}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("data",type=pathlib.Path);parser.add_argument("native_root",type=pathlib.Path)
    args=parser.parse_args()
    X,y,groups,ipc,meta=dataset(args.data);out={"cohort":meta}
    if len(y)<16:
        out["status"]="insufficient eligible participants"
        print(json.dumps(out,indent=2,allow_nan=False));return
    adapter=pathlib.Path(__file__).with_name("simprorunNativeCapAdapter.mjs")
    proc=subprocess.run(["node","--experimental-strip-types",str(adapter),str(args.native_root)],input=json.dumps(ipc),text=True,capture_output=True)
    if proc.returncode:
        raise RuntimeError("native adapter failed (private details suppressed)")
    vals=json.loads(proc.stdout)
    if len(vals)!=len(y):raise ValueError("native result count mismatch")
    P={m:np.array([[v[m]["point"],v[m]["low"],v[m]["high"],v[m]["center"],
       -1 if v[m]["stable"] is None else v[m]["stable"],int(v[m]["modelC"])] for v in vals]) for m in NATIVE}
    # Verify exact class convention against known fixed cuts, no reclassification if discrepancy.
    for m in NATIVE:
        if not np.array_equal(P[m][:,3],ordinal(P[m][:,0])):raise ValueError("ordinal convention mismatch")
    out["all_athlete"]=analyze(X,y,groups,P,"athlete")
    ix=groups=="endurance"
    if int(ix.sum())>=9:
        out["endurance_athlete"]=analyze(X[ix],y[ix],groups[ix],{m:v[ix] for m,v in P.items()},"athlete")
    group_preds=outer(X,y,groups,"group")
    out["groups_held_out"]={}
    for name in sorted(set(groups)):
        ix=groups==name; scores={m:summary(y[ix],*v[ix].T) for m,v in group_preds.items()}
        for m,v in P.items():
            w=v[ix];scores[m]=summary(y[ix],*w[:,:3].T,center=w[:,3].astype(int),stable=w[:,4].astype(int))
        out["groups_held_out"][name]=scores
    print(json.dumps(out,indent=2,allow_nan=False))

if __name__=="__main__":main()
