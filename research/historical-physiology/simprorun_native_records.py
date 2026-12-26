"""G-Index native CAP separate records component: inputs and per-person output remain local, stdout aggregate only."""
import argparse, collections, hashlib, json, math, pathlib, subprocess
import numpy as np
from scipy.stats import beta, spearmanr
import openpyxl


SHA="6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135"
MODES={"B0":(), "B1":(0,), "B2":(1,), "B3":(0,1)}
NATIVE=("P0","P1","P2")
CUT=np.array([.30,.40,.50,.60])

def dataset(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        raise ValueError("fixed data checksum mismatch")
    book=openpyxl.load_workbook(path,read_only=True,data_only=True)
    if book.sheetnames!=["Sheet 1"]:raise ValueError("schema mismatch")
    rows=iter(book.active.values)
    h=[str(v).strip() for v in next(rows)]
    required=("id","group","v_vo2_max","v_mlss","t_1000","vlamax_abs")
    if any(h.count(k)!=1 for k in required):raise ValueError("schema mismatch")
    j=[h.index(k) for k in required]
    # Only use id, group and fixed numeric fields; do not retain other cells.
    raw=[tuple(r[k] for k in j) for r in rows if any(r[k] is not None for k in j)]
    book.close()
    if len(raw)!=29:raise ValueError("source entrant count mismatch")
    ids=collections.Counter(r[0] for r in raw)
    excluded=collections.Counter()
    X=[]; y=[]; groups=[]; ipc=[]
    for key,group,*values in raw:
        if key is None or ids[key]!=1:
            excluded["missing_or_duplicate_key"]+=1; continue
        if group not in ("sprint","endurance"):
            excluded["group_not_eligible"]+=1; continue
        try:
            a,l,t,g=map(float,values)
            if not all(math.isfinite(z) and z>0 for z in (a,l,t,g)):
                raise ValueError()
        except (TypeError,ValueError):
            excluded["missing_or_invalid_required_field"]+=1; continue
        if l>=a:
            excluded["anchor_order_invalid"]+=1; continue
        if not all(1<=z<=10 for z in (a,l,1000/t)):
            excluded["unit_range_invalid"]+=1;continue
        X.append([l/a,(1000/t-a)/a]); y.append(g); groups.append(group)
        ipc.append({"a":a,"l":l,"t":t})
    return np.array(X),np.array(y),ipc,{
      "entrants":len(raw),"n":len(X),"adult_age_individually_attested":False,
      "excluded":dict(excluded),"groups":dict(collections.Counter(groups)),
      "reference_above_legacy_native_bound_count":int(np.sum(np.array(y)>.9)),
      "reference_below_legacy_native_bound_count":int(np.sum(np.array(y)<.2)),
      "reference_band_counts":np.bincount(ordinal(np.array(y)),minlength=5).tolist()}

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


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("data",type=pathlib.Path);parser.add_argument("native_root",type=pathlib.Path)
    args=parser.parse_args()
    X,y,ipc,meta=dataset(args.data);out={"cohort":meta,"scientific_admission":False,"coaching_permission":False}
    if len(y)<16:
        out["status"]="insufficient eligible participants"
        print(json.dumps(out,indent=2,allow_nan=False));return
    adapter=pathlib.Path(__file__).with_name("simprorunNativeRecordsAdapter.mjs")
    proc=subprocess.run(["node","--experimental-strip-types",str(adapter),str(args.native_root)],input=json.dumps(ipc),text=True,capture_output=True)
    if proc.returncode:
        raise RuntimeError("native adapter failed (private details suppressed)")
    vals=json.loads(proc.stdout)
    if len(vals)!=len(y):raise ValueError("native result count mismatch")
    P={m:np.array([[v[m]["point"],v[m]["low"],v[m]["high"],v[m]["center"],
       -1 if v[m]["stable"] is None else v[m]["stable"],v[m]["raw"]] for v in vals]) for m in NATIVE}
    scores={}
    for m in NATIVE:
        v=P[m]
        if not np.all(np.isfinite(v)) or not np.array_equal(v[:,3],ordinal(v[:,0])):raise ValueError("native ordinal convention mismatch")
        if not np.array_equal(v[:,4],np.where((ordinal(v[:,1])==v[:,3])&(ordinal(v[:,2])==v[:,3]),v[:,3],-1)):raise ValueError("native band mismatch")
        scores[m]=summary(y,*v[:,:3].T,center=v[:,3].astype(int),stable=v[:,4].astype(int))
        scores[m]["native_low_bound_points"]=int((v[:,0]==.20).sum())
        scores[m]["native_high_bound_points"]=int((v[:,0]==.90).sum())
        q=scores[m]["determined"]
        q["exact_over_total"]=q["exact"]/len(y)
        scores[m]["coverage_gate"]=scores[m]["interval_covered"]/len(y)>=.8
        scores[m]["no_nonadjacent_when_determined"]=q["nonadjacent"]==0 and q["n"]>0
    base={m:np.array([predict(X,y,np.delete(np.arange(len(y)),i),i,c) for i in range(len(y))]) for m,c in MODES.items()}
    if not all(np.isfinite(v).all() for v in base.values()):
        print(json.dumps({**out,"status":"rank_or_interval_failure_no_evaluation"},indent=2,allow_nan=False));return
    scores.update({m:summary(y,*v.T) for m,v in base.items()})
    best=min(MODES,key=lambda m:scores[m]["mae"])
    comp={"P1_vs_P0":compare(y,P["P1"][:,0],P["P0"][:,0]),
          "P1_vs_best_baseline":compare(y,P["P1"][:,0],base[best][:,0]),
          "P2_vs_B0":compare(y,P["P2"][:,0],base["B0"][:,0]),
          "P2_vs_B2":compare(y,P["P2"][:,0],base["B2"][:,0])}
    out.update({"status":"exploratory_non_admission","scores":scores,"best_baseline":best,
      "comparisons":comp,
      "record_component":{"unified_branch_precedes_enhanced":sum(v["unifiedFirst"] for v in vals),
        "raw_M3_floor":sum(v["M3LowerStock"] for v in vals),
        "raw_M3_ceiling":sum(v["M3UpperStock"] for v in vals),
        "P1_point_changed":int((P["P1"][:,0]!=P["P0"][:,0]).sum()),
        "P1_center_changed":int((P["P1"][:,3]!=P["P0"][:,3]).sum()),
        "P1_determination_changed":int((P["P1"][:,4]!=P["P0"][:,4]).sum()),
        "P1_median_abs_point_change":float(np.median(abs(P["P1"][:,0]-P["P0"][:,0])))}})
    print(json.dumps(out,indent=2,allow_nan=False))

if __name__=="__main__":main()
