#!/usr/bin/env python3
"""Step 86: frozen individual cross-visit comparisons; aggregate output only."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from statistics import mean, stdev
from scipy.stats import beta
import openpyxl

SHA="5470393bace2ac3f901ef07920ba486bbe7e283bbb9e3a7f27aa15b2822a8ce7"
HEAD={1:"Subject",2:"Body mass (Kg)",26:"R-VO2max N",27:"R-VO2max P",
      34:"R-PO N",35:"R-PO P",46:"V-RVO2 N",47:"V-RVO2 P"}

def require(ok,msg):
    if not ok: raise ValueError(msg)

def binom(k,n):
    if n==0: return {"k":k,"n":n,"ci95":None}
    return {"k":k,"n":n,"ci95":[0.0 if k==0 else float(beta.ppf(.025,k,n-k+1)),
        1.0 if k==n else float(beta.ppf(.975,k+1,n-k))]}

def stats(e,margin):
    n=len(e)
    if n==0: return {"n":0}
    b=mean(e)
    sd=stdev(e) if n>1 else None
    return {"n":n,"mae":mean(abs(x) for x in e),"rmse":math.sqrt(mean(x*x for x in e)),
        "bias":b,"loa95":None if sd is None else [b-1.96*sd,b+1.96*sd],
        "max_abs":max(map(abs,e)),"within_margin":binom(sum(abs(x)<=margin+1e-10 for x in e),n)}

def compared(rows,target):
    # All measurements are tabulated relative peaks. Only normal session predictors.
    e=[(7+10.8*r[34]/r[2])-r[target] for r in rows]
    b=[r[26]-r[target] for r in rows]
    v=[r[46]-r[target] for r in rows]
    se,sb,sv=stats(e,5),stats(b,5),stats(v,5)
    n=len(e)
    wins=sum(abs(x)<abs(y)-1e-10 for x,y in zip(e,b))
    ties=sum(abs(abs(x)-abs(y))<=1e-10 for x,y in zip(e,b))
    return {"mechanical":se,"prior_ramp":sb,"prior_verification":sv,
        "mechanical_vs_prior_ramp":{"better":wins,"tied":ties,"worse":n-wins-ties},
        "mechanical_screen":{"11_pairs":n==11,"mae_le_3":n>0 and se["mae"]<=3,
            "absolute_bias_le_1":n>0 and abs(se["bias"])<=1,
            "at_least_90pct_within_5":n==11 and se["within_margin"]["k"]>=10,
            "beats_prior_ramp":n>0 and se["mae"]<sb["mae"]},
        "prediction_interval_coverage":None}

def evaluate(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest()==SHA,"archive hash mismatch")
    w=openpyxl.load_workbook(path,data_only=True,read_only=True)
    s=w["Basic+Gas_variable+Bla"]
    it=iter(s.values); h=next(it)
    require(all(h[k-1].strip()==v for k,v in HEAD.items()),"header mismatch")
    rows=[]; ids=set(); exclusions=0
    for line in it:
        if type(line[0]) not in (int,float): continue
        require(line[0] not in ids,"duplicate participant")
        ids.add(line[0])
        r={k:line[k-1] for k in HEAD if k!=1}
        if not all(type(v) in (int,float) and math.isfinite(v) and v>0 for v in r.values()):
            exclusions+=1
            continue
        require(10<=r[2]<=150 and all(10<=r[k]<=150 for k in (26,27,46,47))
            and all(150<r[k]<=8500 for k in (34,35)),"unexpected unit scale")
        rows.append(r)
    require(len(ids)==11,"unexpected participant count")
    w.close()
    # Intra-session verification disagreement is expressed relative to that ramp;
    # neither visit-specific mass needs to be recovered for this ratio.
    n=[100*(r[46]-r[26])/r[26] for r in rows]
    p=[100*(r[47]-r[27])/r[27] for r in rows]
    nc=[abs(x)<=3+1e-10 for x in n]
    pc=[abs(x)<=3+1e-10 for x in p]
    return {"participants":len(ids),"complete":len(rows),"excluded":exclusions,
        "source_sha256":SHA,"affine_trinity":"not_run_archive_unavailable",
        "primary_primed_verification":compared(rows,47),
        "secondary_primed_ramp":compared(rows,27),
        "secondary_power_persistence":stats([r[34]-r[35] for r in rows],25),
        "intra_visit_verification_percent_difference":{"normal":stats(n,3),"primed":stats(p,3),
            "both_within":sum(x and y for x,y in zip(nc,pc)),
            "normal_only":sum(x and not y for x,y in zip(nc,pc)),
            "primed_only":sum(y and not x for x,y in zip(nc,pc)),
            "neither":sum(not x and not y for x,y in zip(nc,pc))}}

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("xlsx",type=Path)
    print(json.dumps(evaluate(p.parse_args().xlsx),indent=2,sort_keys=True,allow_nan=False))
