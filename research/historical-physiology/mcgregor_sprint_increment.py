"""CC BY workbook, preregistered phase/athlete split. Outputs aggregates only.
No metabolic inference, prescription or candidate admission."""
import argparse, hashlib, json, math, statistics
from pathlib import Path
import numpy as np
import openpyxl

SHA="62c6c12fb1b050bed10da30992bc5daa77b561a4080d66801fc996d2120b352f"
MODEL={"B1":(0,), "B2":(0,1), "M":(0,1,2), "P":(0,1,3), "S":(0,2)}
PHASE=("PRE","CON","POST")
GROUPS=("8.5% H","7.5% H")

def guard(ok, message):
    if not ok: raise ValueError(message)
def norm(x): return " ".join(str(x or "").upper().split())
def positive(x): return isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x) and x>0
def idkey(x):
    guard(isinstance(x,str) and bool(x.strip()),"missing or invalid source code")
    return norm(x)

def load(path):
    guard(hashlib.sha256(Path(path).read_bytes()).hexdigest()==SHA,"workbook fingerprint mismatch")
    w=openpyxl.load_workbook(path,read_only=True,data_only=True)
    data={t:list(w[t].iter_rows(min_row=1,max_row=23,max_col=34,values_only=True))
          for t in ("ULTRA","TTE","WANT","15-min TT")}
    def val(t,r,c): return data[t][r-1][c-1]
    guard(all(norm(val("ULTRA",r,3))=="AGE" for r in (2,14)),"age header mismatch")
    rows={}
    excluded=0
    # Source integrity addendum: ULTRA groups are reversed; join union by code.
    ages={}
    for off in (0,12):
        for r in range(3+off,10+off):
            k=idkey(val("ULTRA",r,2)); guard(k not in ages,"duplicate age code")
            ages[k]=val("ULTRA",r,3)
    for g,off in zip(GROUPS,(0,12)):
        sheets={}
        for t,prefix,columns,labels in (
            ("TTE","TTE",(2,),("MAXIMUM POWER (W)",)),
            ("WANT","WINGATE",(26,32),("PP (W/KG)","AP (W/KG)")),
            ("15-min TT","15 MIN TT",(2,),("DISTANCE COVERED (KM)",))):
            title=norm(val(t,1+off,1)).removesuffix(" GROUP")
            guard(title==prefix+" "+g,"group label mismatch")
            for c,label in zip(columns,labels):
                guard(norm(val(t,2+off,c))==label,"measurement header mismatch")
                guard(tuple(norm(val(t,3+off,c+i)) for i in range(3))==PHASE,"phase header mismatch")
            mp={}
            for r in range(4+off,11+off):
                k=idkey(val(t,r,1));guard(k not in mp,"duplicate measure code")
                # No post sprint, no post TTE reads.
                mp[k]=tuple(tuple(val(t,r,c+i) for i in range(3 if t=="15-min TT" else 2)) for c in columns)
            guard(set(mp).issubset(ages),"identity mismatch between blocks")
            if sheets: guard(set(mp)==set(sheets["TTE"]),"performance identity mismatch")
            sheets[t]=mp
        for k in sheets["TTE"]:
            age=ages[k]
            guard(k not in rows,"duplicate across groups")
            guard(positive(age) and age>=18,"adult status not attested")
            tt=sheets["15-min TT"][k][0]
            m=sheets["TTE"][k][0]
            pp,ap=sheets["WANT"][k]
            if not all(positive(v) for v in (*tt,*m,*pp,*ap)) or any(p<a for p,a in zip(pp,ap)):
                rows[k]=None;excluded+=1;continue
            rows[k]=(g,[tt[0],m[0],ap[0],pp[0]],tt[1],[tt[1],m[1],ap[1],pp[1]],tt[2])
    guard(len(rows)==14 and set(rows)==set(ages),"announced cohort count mismatch")
    out=[v for v in rows.values() if v is not None]
    guard(len(out)>=12,"insufficient eligible paired participants")
    return out,excluded

def ols(x,y,x_new):
    x=np.asarray(x,float);y=np.asarray(y,float);x_new=np.asarray(x_new,float)
    m=x.mean(axis=0);sd=x.std(axis=0)
    guard(np.all(sd>0),"constant predictor")
    a=np.column_stack((np.ones(len(x)),(x-m)/sd))
    w,_,rank,_=np.linalg.lstsq(a,y,rcond=None)
    guard(rank==a.shape[1],"singular fit")
    result=float(np.r_[1,(x_new-m)/sd]@w)
    guard(math.isfinite(result),"nonfinite prediction")
    return result

def analyze(rows):
    groups=[r[0] for r in rows]
    x_pre=np.array([r[1] for r in rows]);y_con=np.array([r[2] for r in rows])
    x_con=np.array([r[3] for r in rows]);y_post=np.array([r[4] for r in rows])
    n=len(rows);indices=np.arange(n)
    preds={"B0":x_con[:,0].copy()}; widths={"B0":[]}
    # B0 residuals for same inner calibration, no fit.
    for i in indices:
        tr=indices[indices!=i]
        rr=np.sort(abs(y_con[tr]-x_pre[tr,0]))
        widths["B0"].append(float(rr[min(len(rr),math.ceil(.9*(len(rr)+1)))-1]*2))
    for name,cols in MODEL.items():
        p=[];w=[]
        for i in indices:
            tr=indices[indices!=i]
            p.append(ols(x_pre[np.ix_(tr,cols)],y_con[tr],x_con[i,list(cols)]))
            errors=[]
            for j in tr:
                inner=tr[tr!=j]
                pred=ols(x_pre[np.ix_(inner,cols)],y_con[inner],x_pre[j,list(cols)])
                errors.append(abs(pred-y_con[j]))
            errors.sort()
            w.append(2*errors[min(len(errors),math.ceil(.9*(len(errors)+1)))-1])
        preds[name]=np.array(p);widths[name]=w
    summaries={}
    for name,p in preds.items():
        e=p-y_post;abs_e=abs(e);w=np.asarray(widths[name])
        summaries[name]={"mae_km":float(abs_e.mean()),"rmse_km":float(np.sqrt((e**2).mean())),
            "bias_km":float(e.mean()),"max_abs_km":float(abs_e.max()),"within_0_30":int(np.sum(abs_e<=.30)),
            "covered":int(np.sum(abs_e<=w/2)),"median_width_km":float(np.median(w))}
    m=summaries["M"];b=summaries["B2"]
    gain=b["mae_km"]-m["mae_km"]
    guard(b["mae_km"]>0,"zero comparator error")
    gates={"n_at_least_12":n>=12,"mae_at_most_0_30":m["mae_km"]<=.30,
        "relative_gain_at_least_10pct":gain/b["mae_km"]>=.10,"absolute_gain_at_least_0_10":gain>=.10,
        "beats_B0":m["mae_km"]<summaries["B0"]["mae_km"],"beats_B1":m["mae_km"]<summaries["B1"]["mae_km"],
        "within_at_least_75pct":m["within_0_30"]/n>=.75,"coverage_at_least_80pct":m["covered"]/n>=.80,
        "median_width_at_most_0_60":m["median_width_km"]<=.60}
    group_results={}
    for group in GROUPS:
        mask=np.array([g==group for g in groups])
        if sum(mask)==7:
            group_results[group]={k:float(abs(preds[k][mask]-y_post[mask]).mean()) for k in ("B2","M")}
    return {"n":n,"models":summaries,"M_gain_km":gain,"M_relative_gain_pct":100*gain/b["mae_km"],
      "M_better_than_B2_n":int(np.sum(abs(preds["M"]-y_post)<abs(preds["B2"]-y_post))),
      "gates":gates,"passed":sum(gates.values()),"total":len(gates),"groups_mae_descriptive":group_results,
      "scientificCandidate":False,"prescriptionAllowed":False}

def selftest():
    rng=np.random.default_rng(42)
    rows=[]
    for i in range(14):
        x=rng.uniform(1,10,4); y=2+x[0]+x[2]*.3+float(rng.normal(0,.01)); z=rng.uniform(1,10,4); q=2+z[0]+z[2]*.3+float(rng.normal(0,.01))
        rows.append((GROUPS[i//7],x.tolist(),y,z.tolist(),q))
    a=analyze(rows)
    guard(a["n"]==14 and a["models"]["M"]["mae_km"]<a["models"]["B2"]["mae_km"],"synthetic split test failed")
    guard(a["models"]["M"]["mae_km"]<.05 and not a["scientificCandidate"],"synthetic guard failed")
    try:
        ols([[1,1],[1,1],[1,1]],[1,2,3],[1,1])
    except ValueError: pass
    else: raise ValueError("constant predictor not refused")
    return {"synthetic_checks":"passed"}

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("workbook",nargs="?");p.add_argument("--self-test",action="store_true");a=p.parse_args()
    try:
        if a.self_test: result=selftest()
        else:
            rows,excluded=load(a.workbook);result=analyze(rows);result["excluded"]=excluded
        print(json.dumps(result,sort_keys=True,allow_nan=False,indent=2))
    except ValueError as exc:
        # Fixed, non-identifying messages only.
        print(json.dumps({"status":"source_or_analysis_abstention","reason":str(exc)}))
        raise SystemExit(2)
