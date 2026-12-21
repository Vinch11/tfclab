"""Exploratory, aggregate-only replay, frozen protocol 02f8184d.
Usage: python research/historical-physiology/miyagi_g_index_reference.py <S1.xlsx>
No row, key, prediction or individual reference is emitted.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook

HASH = "f97bbafdca31f77ca977bbbddf6bc11c9f03a5c61b4e34cbe2979d5981034b25"
SPORTS = ("Running", "Cycle ergometer")
N_MIN = 12
METHODS = {"B0": (), "B1": (0, 1), "M2": (0, 1, 2), "B2": (2,)}

def wilson(k, n):
    z = 1.959963984540054
    p = k / n
    center = (p + z*z/(2*n))/(1+z*z/n)
    half = z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/(1+z*z/n)
    return [center-half, center+half]

def fit(x, y, xp, cols):
    if not cols:
        return np.full(len(xp), y.mean())
    x, xp = x[:, cols], xp[:, cols]
    mu, sd = x.mean(axis=0), x.std(axis=0)
    sd = np.where(sd==0, 1., sd)
    x, xp = (x-mu)/sd, (xp-mu)/sd
    beta = np.linalg.solve(x.T@x + np.eye(len(cols)), x.T@(y-y.mean()))
    return y.mean() + xp@beta

def loo(x, y, cols):
    return np.array([fit(np.delete(x, i, 0), np.delete(y, i), x[i:i+1], cols)[0]
                     for i in range(len(y))])

def bands(x, y, cols):
    radii=[]
    for i in range(len(y)):
        xt, yt = np.delete(x,i,0), np.delete(y,i)
        rank = math.ceil(.9*(len(yt)+1))
        radii.append(float(np.sort(np.abs(loo(xt,yt,cols)-yt))[rank-1])
                     if rank<=len(yt) else math.nan)
    return np.array(radii)

def metric(y,p,r):
    e=p-y; a=np.abs(e); good=int(sum(a<=3))
    ok=np.isfinite(r)
    covered=int(sum((a<=r)&ok))
    return dict(n=len(y), mae=float(a.mean()), rmse=float(np.sqrt((e**2).mean())),
                bias=float(e.mean()), median_abs=float(np.median(a)), within3=good,
                within3_wilson=wilson(good,len(y)),
                covered=covered, interval_n=int(sum(ok)), coverage_wilson=wilson(covered,int(sum(ok))) if any(ok) else None,
                median_width=float(np.median(2*r[ok])) if any(ok) else None)

def analyze(x,y):
    ps={k:loo(x,y,v) for k,v in METHODS.items()}
    out={k:metric(y,p,bands(x,y,METHODS[k])) for k,p in ps.items()}
    base=min(("B0","B1"),key=lambda k:out[k]["mae"])
    m=out["M2"]; b=out[base]
    gain=1-m["mae"]/b["mae"] if b["mae"]>0 else None
    improved=int(sum(np.abs(ps["M2"]-y)<np.abs(ps[base]-y)))
    n=len(y)
    gates={"mae_le3":m["mae"]<=3,
           "gain_ge10pct":gain is not None and gain>=.1,
           "improved_ge70pct":improved/n>=.7,
           "within_ge80pct":m["within3"]/n>=.8,
           "coverage_ge80pct":m["interval_n"]==n and m["covered"]/n>=.8,
           "width_le6":m["median_width"] is not None and m["median_width"]<=6}
    return dict(models=out,comparator=base,gain=gain,improved=improved,gates=gates,passed=sum(gates.values()))

def read(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=HASH:
        raise ValueError("unexpected source hash")
    w=load_workbook(path,data_only=True)
    records={}; counts={}
    for sport in SPORTS:
        s=w[sport]
        expected="iVO2max (km/h)" if sport=="Running" else "iVO2max (W)"
        if [s.cell(2,c).value for c in (2,6,7,10,15,17)] != ["Age",expected,"VO2max (mL/kg/min)","[La]peak (mM)","Delta Lactate (mM)","E[La] (mL/kg)"] or "F1:J1" not in list(map(str,s.merged_cells.ranges)):
            raise ValueError("unexpected header/protocol")
        rec={}; reasons={"under18":0,"missing_or_nonphys":0,"delta_inconsistent":0}
        seen=set()
        for row in s.iter_rows(min_row=3,max_row=16,values_only=True):
            ident=row[0]
            if not isinstance(ident,int) or ident in seen:
                raise ValueError("missing or duplicate pseudonym")
            seen.add(ident)
            age,vo2,i,la,delta,target=(row[j] for j in (1,6,5,9,14,16))
            if not isinstance(age,(int,float)) or not math.isfinite(age):
                reasons["missing_or_nonphys"]+=1; continue
            if age<18:
                reasons["under18"]+=1; continue
            if any(not isinstance(v,(int,float)) or not math.isfinite(v) or v<=0 for v in (vo2,i,la,delta,target)):
                reasons["missing_or_nonphys"]+=1; continue
            if abs(target-3*delta)>.15+1e-10:
                reasons["delta_inconsistent"]+=1; continue
            rec[ident]=(age, np.array([vo2,i,la]),target)
        counts[sport]=dict(source_rows=len(seen),eligible=len(rec),exclusions=reasons)
        records[sport]=rec
    keys=sorted(set(records[SPORTS[0]])&set(records[SPORTS[1]]))
    if any(records[SPORTS[0]][k][0]!=records[SPORTS[1]][k][0] for k in keys):
        raise ValueError("paired age mismatch")
    return records,keys,counts

def main(path):
    rec,keys,counts=read(path)
    out={"source_sha256":HASH,"qc":counts,"paired":len(keys),"admission":False,"pilot":{}}
    if len(keys)<N_MIN:
        out["stop"]="fewer than 12 adult eligible pairs"
        return out
    ys=[]
    for sport in SPORTS:
        x=np.stack([rec[sport][k][1] for k in keys]); y=np.array([rec[sport][k][2] for k in keys])
        ys.append(y); out["pilot"][sport]=analyze(x,y)
    d=ys[1]-ys[0]; a=np.abs(d); k=int(sum(a<=3)); sd=d.std(ddof=1)
    out["cross_sport_cycle_minus_run"]=dict(n=len(d),mae=float(a.mean()),bias=float(d.mean()),loa=[float(d.mean()-1.96*sd),float(d.mean()+1.96*sd)],within3=k,within3_wilson=wilson(k,len(d)),exploratory_equivalence_signal=bool(a.mean()<=3 and k/len(d)>=.8))
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("xlsx")
    print(json.dumps(main(p.parse_args().xlsx),indent=2,sort_keys=True,allow_nan=False))
