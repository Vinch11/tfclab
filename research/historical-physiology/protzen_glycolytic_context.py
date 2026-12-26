"""Research-only Protzen 2020 context contrast. Output aggregate; no score or identity."""
import argparse, hashlib, json, math
from collections import Counter
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

EXPECTED = "6e14542fbb427e8e50873be3308f013322535005e1a97e9724561d6fd642c594"
MODELS = {"B0": (), "B1r": (0,), "B2": (1,), "B3": (2,), "B4r": (0,1), "M1r": (0,1,2)}
LAYOUT = {115:(7,8,11,15), 130:(17,18,21,25), 170:(28,29,32,36)}
LABELS = ("Aerobic","Anaerobic Lactic","Anaerobic Alactic")
class Stop(Exception): pass

def numeric(v):
    return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)
def parse(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=EXPECTED: raise Stop("source_hash_mismatch")
    w=load_workbook(path,data_only=True,read_only=True)
    s=w["Plan1"]; rows=list(s.values)
    if s.max_row!=83 or s.max_column!=43 or rows[0][0]!="Students" or rows[42][0]!="Athletes":
        raise Stop("schema_mismatch")
    seen=set(); excluded=Counter(); cohorts=Counter(); out=[]
    for group, starts in (("students",range(1,41,5)),("athletes",range(43,83,5))):
        for start in starts:
            block=rows[start:start+5]; row=block[0]; ident,age,mass,_,vo2=row[:5]
            if not numeric(ident) or int(ident)!=ident or (group,int(ident)) in seen:
                raise Stop("id_not_unique_or_missing")
            seen.add((group,int(ident))); cohorts[group]+=1
            if not numeric(age) or age<18: excluded["adult_not_attested"]+=1; continue
            if not all(numeric(v) and v>0 for v in (mass,vo2)): excluded["anchor_invalid"]+=1; continue
            contexts={}; reason=None
            for pct,(rep,powr,sys,frac) in LAYOUT.items():
                # Destination mechanical observations are NOT used in complete case
                # selection or features. Only source mechanical measurements are required.
                if pct!=170 and (not numeric(row[rep-1]) or row[rep-1]<=0 or not numeric(row[powr-1]) or row[powr-1]<=0):
                    reason="source_mechanics_invalid"; break
                values={}
                for lin in block:
                    tag=lin[sys-1]
                    if tag in LABELS:
                        if tag in values: reason="fraction_duplicate"; break
                        values[tag]=lin[frac-1]
                if reason: break
                if set(values)!=set(LABELS) or not all(numeric(v) and 0<=v<=100 for v in values.values()):
                    reason="fraction_missing_or_invalid"; break
                if abs(sum(values.values())-100)>1.0: reason="fraction_sum_invalid"; break
                contexts[pct] = {"la":float(values["Anaerobic Lactic"])}
                if pct!=170:
                    contexts[pct]["x"]=[float(row[powr-1]/mass),float(vo2),float(row[rep-1])]
            if reason: excluded[reason]+=1; continue
            out.append((group,contexts))
    w.close()
    return out,{"entrants":sum(cohorts.values()),"entrants_by_group":dict(cohorts),"admissible":len(out),"admissible_by_group":dict(Counter(g for g,_ in out)),"exclusions":dict(excluded),"strict_PPO_GXT_available":False,"strict_fit":False}

def point(x,y,train,i,cols):
    if not cols: return float(np.median(y[train]))
    a=x[train][:,cols]; mu=a.mean(0); sd=a.std(0); sd=np.where(sd>0,sd,1)
    z=(a-mu)/sd; zt=(x[i,list(cols)]-mu)/sd
    y0=y[train].mean(); coef=np.linalg.solve(z.T@z+np.eye(len(cols)),z.T@(y[train]-y0))
    return float(np.clip(y0+zt@coef,0,100))
def predict(x,y,lab,train,i,name):
    if name=="LAB":
        p=lab[i]; errors=np.abs(lab[train]-y[train])
    else:
        cols=MODELS[name]; p=point(x,y,train,i,cols)
        errors=[abs(point(x,y,train[train!=j],j,cols)-y[j]) for j in train]
    rank=math.ceil(.9*(len(train)+1))
    q=sorted(errors)[rank-1] if rank<=len(train) else None
    return p,q

def ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]
def summarize(y,p,q):
    p=np.asarray(p); e=p-y; a=np.abs(e); n=len(y); bias=e.mean(); sd=e.std(ddof=1)
    inside=int((a<=10).sum())
    if all(v is not None for v in q):
        q=np.array(q); lo=np.maximum(0,p-q); hi=np.minimum(100,p+q)
        covered=int(((lo<=y)&(y<=hi)).sum()); width=float(np.median(hi-lo)); cover_ci=ci(covered,n)
    else: covered=width=cover_ci=None
    return {"n":n,"mae_pp":float(a.mean()),"rmse_pp":float(np.sqrt(np.mean(e**2))),"bias_pp":float(bias),
        "loa_pp":[float(bias-1.96*sd),float(bias+1.96*sd)],"within_10pp":inside,"within_CI95":ci(inside,n),
        "covered":covered,"coverage_CI95":cover_ci,"median_width_pp":width,"abstentions":0},a

def evaluate(data,source,held=None):
    x=np.array([v[source]["x"] for _,v in data]); y=np.array([v[170]["la"] for _,v in data]); lab=np.array([v[source]["la"] for _,v in data]); ids=np.arange(len(y))
    g=np.array([k for k,_ in data])
    test=ids if held is None else ids[g==held]
    if held and (len(test)<5 or len(ids)-len(test)<8):
        return {"status":"insufficient_group_size","n_test":len(test),"n_train":len(ids)-len(test),"scores":None}
    result={}; errors={}
    for name in (*MODELS,"LAB"):
        preds=[]; bands=[]
        for i in test:
            train=ids[ids!=i] if held is None else ids[g!=held]
            p,q=predict(x,y,lab,train,i,name); preds.append(p); bands.append(q)
        result[name],errors[name]=summarize(y[test],preds,bands)
    b=min(MODELS.keys()-{"M1r"},key=lambda k:(result[k]["mae_pp"], k))
    m=result["M1r"]; baseline=result[b]["mae_pp"]; gain=1-m["mae_pp"]/baseline if baseline>0 else None
    n=len(test); better=int((errors["M1r"]<errors[b]).sum())
    gates={"mae":m["mae_pp"]<=10,"gain":gain is not None and gain>=.10,"better":better/n>=.7,
           "within":m["within_10pp"]/n>=.8,"coverage":m["covered"] is not None and m["covered"]/n>=.8,
           "width":m["median_width_pp"] is not None and m["median_width_pp"]<=20,"no_abstentions":m["abstentions"]==0}
    l=result["LAB"]; return {"status":"exploratory","scores":result,"comparison":{"baseline":b,"relative_improvement":gain,
       "individual_better":better,"gates":gates,"gates_met":sum(gates.values())},
       "lab_transport":{"mae_pass":l["mae_pp"]<=10,"within_pass":l["within_10pp"]/n>=.8}}

def main():
    parser=argparse.ArgumentParser(description=__doc__); parser.add_argument("xlsx",type=Path); arg=parser.parse_args()
    try:
        data, qc=parse(arg.xlsx); out={"sha256":EXPECTED,"qc":qc,"admission":False,"chronology_attested":False,
            "sprint_max_fresh":False,"target":"indirect_glycolytic_energy_fraction_context_specific"}
        if len(data)<10: out["status"]="insufficient_admissible_pairs"
        else:
            out["status"]="exploratory_only"
            out["primary_130_to_170"]=evaluate(data,130); out["sensitivity_115_to_170"]=evaluate(data,115)
            out["held_group_130_to_170"]={g:evaluate(data,130,held=g) for g in ("students","athletes")}
        print(json.dumps(out,indent=2,sort_keys=True,allow_nan=False))
    except (Stop,ValueError,KeyError,OSError,np.linalg.LinAlgError) as e:
        parser.exit(2,"STOP: "+(str(e) if isinstance(e,Stop) else "input_or_fit_failed")+"\n")
if __name__=="__main__": main()
