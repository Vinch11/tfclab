"""Research only. Distinct-trial lactate target, no physiological admission."""
import argparse, json, math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta
from chang_repeated_sprint import load, Stop, IDS, EXPECTED, pos, KEYS

MODELS={"B0":(), "B1":(0,), "B2":(1,), "B3":(2,), "B4":(1,2), "M1":(1,2,3), "M2":(1,2,3,4)}
def source(path):
    # Existing frozen loader verifies source hash, adult IDs, all 48 condition keys,
    # ordered 5 sprints, and same-subject pairing. Only use mechanical fields.
    data=load(path)
    w=load_workbook(path,data_only=True,read_only=True)
    s=w["BLa"]; h=[s.cell(3,c).value for c in range(3,51)]
    if len(set(h))!=48 or set(h)!=KEYS or s.cell(7,2).value!="Post-perf":
        raise Stop("target_schema_mismatch")
    lookup=dict(zip(h,range(3,51)))
    out={}
    for c in ("CON","PLA"):
        r=data[c]; x=np.column_stack([r[:,0],(r[:,0]+4*r[:,4])/5,r[:,2],r[:,4]/r[:,0],r[:,1]])
        y=np.array([pos(s.cell(7,lookup[f"{c}-{i}"]).value) for i in sorted(IDS)])
        if len(y)!=12 or np.any(~np.isfinite(x)) or np.any(x<=0): raise Stop("invalid_inputs")
        out[c]=(np.log(x),np.log(y))
    w.close()
    return out

def predict(x,y,train,test,cols):
    if not cols: return float(np.median(y[train]))
    a=x[train][:,cols]; mu=a.mean(0); sd=a.std(0); sd=np.where(sd>0,sd,1)
    z=(a-mu)/sd; zt=(x[test,list(cols)]-mu)/sd
    ym=y[train].mean()
    coef=np.linalg.solve(z.T@z+np.eye(len(cols)),z.T@(y[train]-ym))
    return float(ym+zt@coef)

def eval_model(x,y,labs,method):
    n=len(y); ids=np.arange(n); pred=[]; radii=[]
    for i in ids:
        train=ids[ids!=i]
        if method=="LAB":
            p=labs[i]
            errors=np.abs(labs[train]-y[train])
        else:
            cols=MODELS[method]
            p=predict(x,y,train,i,cols)
            errors=[abs(predict(x,y,train[train!=j],j,cols)-y[j]) for j in train]
        rank=math.ceil(.9*(len(train)+1))
        q=sorted(errors)[rank-1] if rank<=len(train) else float("nan")
        pred.append(p); radii.append(q)
    return np.asarray(pred),np.asarray(radii)

def ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]

def summarize(y,p,q):
    yy=np.exp(y); pp=np.exp(p); e=100*(pp-yy)/yy; a=np.abs(e); n=len(y)
    within=int((a<=10).sum()); ok=np.isfinite(q); covered=int((np.abs(y-p)<=q).sum())
    sd=e.std(ddof=1); bias=e.mean()
    return {"n":n,"mae_source_unit":float(np.mean(np.abs(pp-yy))),"mape_pct":float(a.mean()),"rmspe_pct":float(np.sqrt(np.mean(e**2))),
      "bias_pct":float(bias),"loa_pct":[float(bias-1.96*sd),float(bias+1.96*sd)],
      "within_10pct":within,"within_CI95":ci(within,n),"covered":covered if ok.all() else None,
      "coverage_CI95":ci(covered,n) if ok.all() else None,"median_width_pct_of_y":float(np.median(100*(np.exp(p+q)-np.exp(p-q))/yy)) if ok.all() else None,
      "abstentions":0},a

def direction(data,src,dst):
    x,labs=data[src]; _,y=data[dst]
    scores={}; errors={}
    for method in (*MODELS,"LAB"):
        p,q=eval_model(x,y,labs,method)
        scores[method],errors[method]=summarize(y,p,q)
    b=min(("B0","B1","B2","B3","B4"),key=lambda k:scores[k]["mape_pct"])
    comparisons={}
    for k in ("M1","M2"):
        a=scores[k]; gain=1-a["mape_pct"]/scores[b]["mape_pct"]; better=int((errors[k]<errors[b]).sum()); n=len(y)
        gates={"mape":a["mape_pct"]<=10,"gain":gain>=.10,"better":better/n>=.7,"within":a["within_10pct"]/n>=.8,
          "coverage":a["covered"] is not None and a["covered"]/n>=.8,"width":a["median_width_pct_of_y"] is not None and a["median_width_pct_of_y"]<=40,
          "no_abstentions":a["abstentions"]==0}
        comparisons[k]={"baseline":b,"relative_improvement":float(gain),"individual_better":better,"gates":gates,"gates_met":sum(gates.values())}
    return {"scores":scores,"comparisons":comparisons}

def main():
    parser=argparse.ArgumentParser(description=__doc__); parser.add_argument("xlsx",type=Path)
    try:
        data=source(parser.parse_args().xlsx)
        out={"source_sha256":EXPECTED,"n":12,"CON_to_PLA":direction(data,"CON","PLA"),"PLA_to_CON":direction(data,"PLA","CON"),
            "admission":False,"chronology_attested":False,"unit_attested":False}
        print(json.dumps(out,indent=2,sort_keys=True,allow_nan=False))
    except (Stop,ValueError,KeyError,OSError,np.linalg.LinAlgError) as e:
        parser.exit(2,"STOP: "+(str(e) if isinstance(e,Stop) else "input_or_fit_failed")+"\n")
if __name__=="__main__":main()
