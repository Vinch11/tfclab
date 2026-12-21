"""Inoue XCO source screening and fixed LOAO temporal transfer; aggregate only."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from scipy.stats import beta
import xlrd

SHA = "ffe63bfa6ce32068c435948d66aefe0407fa4c03343de25a55809d86c3f87118"
# Column indices and expected published column names; no participant records.
HEADERS = {0:"Participants",1:"Group (1 - HIT, 2 - SIT)"}
for suffix,j in [("pre1",0),("pre2",1),("post",2)]:
    for label,base in [("Age_",2),("BM_",5),("Wmax_Abs_",14),("Wmax_Kg_",17),
                       ("LL_Abs_",20),("LL_W.kg_",23),("OBLA_Abs_",26),("OBLA_W.kg_",29),("Sim_T_",32)]:
        HEADERS[base+j]=label+suffix
# Published group means (seconds; PPO, LT, OBLA in W).
TABLE = {
  "pre1":{1:[6074,299.3,227.1,264.9],2:[6142,293.6,215.9,258.3]},
  "pre2":{1:[6109,300.2,221.7,266.3],2:[6144,296.1,215.2,258.9]},
  "post":{1:[5785,323.1,233.7,275.9],2:[5961,310,226.6,269.4]}
}
MODELS = {"B0":(), "B1":None, "B2":(0,), "B3":(1,), "M1":(0,1), "M2":(0,1,2), "M3":(0,1,3)}

def die(message):
    raise SystemExit(message)

def positive(*v):
    return all(isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x) and x>0 for x in v)

def inspect_session(row,j):
    age,mass,ppo,ppokg,lt,ltkg,obla,oblakg,t=[row[b+j] for b in [2,5,14,17,20,23,26,29,32]]
    if not positive(age,mass,ppo,ppokg,lt,ltkg,obla,oblakg,t):
        return None,"numeric"
    if age<18:
        return None,"age"
    if not lt<=obla<=ppo:
        return None,"order"
    if max(abs(x/mass-y) for x,y in [(ppo,ppokg),(lt,ltkg),(obla,oblakg)])>.06:
        return None,"unit"
    # Exact absolute divided by contemporaneous mass to avoid rounding group artifacts.
    return [t,ppo/mass,obla/ppo,lt/ppo,ppo,lt,obla],None

def raw_means_check(rows,j):
    table=TABLE[["pre1","pre2","post"][j]]
    out={}
    for group in [1,2]:
        selected=[r for r in rows if r[1]==group]
        cols=[32+j,14+j,20+j,26+j]
        if not selected or not all(positive(r[k]) for r in selected for k in cols):
            return {"passed":False,"reason":"missing_raw_table_values"}
        means=np.mean([[r[k] for k in cols] for r in selected],axis=0)
        diffs=np.abs(means-np.array(table[group]))
        out[str(group)]={"max_abs_difference_to_published":float(max(diffs)),
                         "fields_within_1":int(np.count_nonzero(diffs<=1))}
    return {"passed":all(x["fields_within_1"]==4 for x in out.values()),"groups":out}

def read(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        die("Source hash mismatch before parsing")
    w=xlrd.open_workbook(path,on_demand=True)
    s=w.sheet_by_index(0)
    if (s.nrows,s.ncols)!=(24,51) or any(s.cell_value(0,i)!=name for i,name in HEADERS.items()):
        die("Source schema mismatch")
    rows=[s.row_values(i) for i in range(1,s.nrows) if s.cell_type(i,0)==xlrd.XL_CELL_NUMBER]
    w.release_resources()
    groups={str(g):sum(r[1]==g for r in rows) for g in (1,2)}
    if len(rows)!=16 or len({r[0] for r in rows})!=16 or groups!={"1":7,"2":9}:
        die("Cohort/group or unique key mismatch")
    consistency={key:raw_means_check(rows,j) for j,key in enumerate(["pre1","pre2","post"])}
    audit={"n_source":len(rows),"groups":groups,"table_check":consistency,
           "excluded_primary":{"numeric":0,"age":0,"order":0,"unit":0},
           "excluded_post":{"numeric":0,"age":0,"order":0,"unit":0}}
    if not consistency["pre1"]["passed"] or not consistency["pre2"]["passed"]:
        die(json.dumps({"score":"not_run","audit":audit}))
    first,second,post,g=[],[],[],[]
    for row in rows:
        a,ae=inspect_session(row,0)
        b,be=inspect_session(row,1)
        if ae or be:
            for reason in set(x for x in (ae,be) if x):
                audit["excluded_primary"][reason]+=1
            continue
        c,ce=inspect_session(row,2)
        if ce:
            audit["excluded_post"][ce]+=1
        first.append(a);second.append(b);post.append(c);g.append(int(row[1]))
    audit["n_primary"]=len(first)
    audit["n_post_eligible"]=sum(x is not None for x in post) if consistency["post"]["passed"] else 0
    if len(first)<12:
        die(json.dumps({"score":"not_run","audit":audit}))
    return np.array(first),np.array(second),post,np.array(g),audit

def fraction(k,n):
    k=int(k);n=int(n)
    return {"count":k,"n":n,"fraction":k/n,"ci95_exact_descriptive":[
        float(beta.ppf(.025,k,n-k+1)) if k else 0.,
        float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]}

def coefficients(x,y,idx,columns):
    if columns is None:
        return None
    d=np.column_stack([np.ones(len(idx)),x[idx][:,columns]])
    if np.linalg.matrix_rank(d)!=d.shape[1]:
        die("Rank deficient design; no post-hoc feature selection")
    return np.linalg.lstsq(d,y[idx],rcond=None)[0]

def forecast(row,cols,coef):
    return float(row[0]) if cols is None else float(np.r_[1.,row[list(cols)]] @ coef)

def loao(x,y,xnext,cols):
    n=len(y);indices=np.arange(n)
    p,pnext,radii=[],[],[]
    for i in indices:
        train=indices[indices!=i]
        coef=coefficients(x,y,train,cols)
        p.append(forecast(x[i],cols,coef))
        pnext.append(forecast(xnext[i],cols,coef))
        residuals=[abs(forecast(x[j],cols,coefficients(x,y,train[train!=j],cols))-y[j]) for j in train]
        rank=min(len(residuals),math.ceil(.90*(len(residuals)+1)))
        radii.append(sorted(residuals)[rank-1])
    return np.array(p),np.array(pnext),np.array(radii)

def metric(y,p,r):
    n=len(y);d=p-y;ae=np.abs(d);rel=d/y*100
    return {"MAE_s":float(np.mean(ae)),"RMSE_s":float(np.sqrt(np.mean(d*d))),
            "bias_s":float(np.mean(d)),"MAPE_pct":float(np.mean(abs(rel))),
            "mean_signed_relative_pct":float(np.mean(rel)),
            "max_abs_relative_pct":float(max(abs(rel))),
            "within_1_4pct":fraction(np.count_nonzero(abs(rel)<=1.4),n),
            "coverage":fraction(np.count_nonzero(ae<=r),n),
            "median_width_s":float(np.median(2*r)),
            "median_width_relative_pct":float(np.median(200*r/y)),
            "nonpositive_predictions":int(np.count_nonzero(p<=0))}

def gains(result,model,baseline):
    x=result[baseline]["MAE_s"];y=result[model]["MAE_s"]
    return {"model":model,"baseline":baseline,"gain_s":x-y,
            "gain_pct":100*(x-y)/x if x else None}

def repeat(a,b,relative,margin):
    d=b-a;ae=abs(d);rel=100*ae/b
    bias=float(np.mean(d));sd=float(np.std(d,ddof=1))
    return {"n":len(d),"MAE":float(np.mean(ae)),"RMSE":float(np.sqrt(np.mean(d*d))),
            "bias_pre2_minus_pre1":bias,"sd_difference":sd,
            "limits_agreement":[bias-1.96*sd,bias+1.96*sd],
            "median_abs_relative_pct":float(np.median(rel)),
            "within_margin":fraction(np.count_nonzero((rel if relative else ae)<=margin),len(d)),
            "margin":margin,"margin_unit":"pct_pre2" if relative else "W"}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    a,b,c,g,audit=read(parser.parse_args().source)
    post_idx=np.array([i for i,row in enumerate(c) if row is not None],dtype=int)
    mpost=audit["n_post_eligible"]>0
    primary,secondary={},{}
    for model,cols in MODELS.items():
        p,pnext,rad=loao(a[:,:4],b[:,0],b[:,:4],cols)
        primary[model]=metric(b[:,0],p,rad)
        if mpost:
            y=np.array([c[i][0] for i in post_idx])
            secondary[model]=metric(y,pnext[post_idx],rad[post_idx])
    best=min(["B0","B1","B2","B3","M1"],key=lambda k:primary[k]["MAE_s"])
    bbest=min(["B0","B1","B2","B3"],key=lambda k:primary[k]["MAE_s"])
    m=primary["M2"];gain=gains(primary,"M2",best)
    gates={"n_12":len(a)>=12,"mape_1_4":m["MAPE_pct"]<=1.4,
           "gain_10":gain["gain_pct"] is not None and gain["gain_pct"]>=10,
           "within_80_pct":m["within_1_4pct"]["fraction"]>=.8,
           "bias_0_7":abs(m["mean_signed_relative_pct"])<=.7,
           "max_2_8":m["max_abs_relative_pct"]<=2.8,
           "coverage_90":m["coverage"]["fraction"]>=.9,
           "width_2_8":m["median_width_relative_pct"]<=2.8}
    repeats={key:repeat(a[:,col],b[:,col],rel,margin) for key,col,rel,margin in
             [("simulation_time_s",0,True,1.4),("PPO_W",4,False,25),("LT_W",5,False,20),("OBLA_W",6,False,20)]}
    print(json.dumps({"source_sha256":SHA,"version":"inoue_mtb_goal_fit_v1",
                      "audit":audit,"primary_pre1_to_pre2":primary,
                      "incremental":[gains(primary,"M1",bbest),gain,gains(primary,"M2","M1"),gains(primary,"M3","M1")],
                      "exploratory_gates":gates,"gates_passed":sum(gates.values()),
                      "temporal_transfer_pre2_to_post_fixed_models":secondary,
                      "post_groups":{str(k):int(np.count_nonzero(g[post_idx]==k)) for k in (1,2)} if mpost else None,
                      "baseline_repeatability":repeats,"candidate":False},indent=2,sort_keys=True))

if __name__=="__main__":
    main()
