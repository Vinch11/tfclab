#!/usr/bin/env python3
"""Step 85 – Egger published primary PDF; aggregate output only.
Requires pdftotext and scipy. No network, no TFCL production imports."""
import argparse
import hashlib
import json
import re
import subprocess
from collections import Counter
from decimal import Decimal as D
from pathlib import Path
from statistics import mean, stdev
from math import sqrt
from scipy.stats import beta

EXPECTED = "770da9a85fbd6df3cbf6ad089522bf240c039aa77b2648f1ade33ed881c3e1df"
IDS = set(range(1, 16))
D1 = D("1")
def require(ok, label):
    if not ok:
        raise ValueError(label)  # No participant data in errors.

def table(pages, n, columns, centers=None):
    rows = {}
    for line in pages[n-1].splitlines():
        if not re.match(r"^\s*\d+\s+", line):
            continue
        tokens = list(re.finditer(r"\S+", line))
        idx = int(tokens[0].group())
        require(idx in IDS and idx not in rows, f"page {n}: duplicate or invalid ID")
        vals = [None] * columns
        if centers is None:
            require(len(tokens) == columns, f"page {n}: incomplete row")
            vals = [D(t.group().replace(",", ".")) for t in tokens]
        else:
            for t in tokens:
                c = (t.start() + t.end() - 1) / 2
                j = min(range(columns), key=lambda x: abs(c-centers[x]))
                require(abs(c-centers[j]) <= 4 and vals[j] is None, f"page {n}: ambiguous column")
                vals[j] = D(t.group().replace(",", "."))
        rows[idx] = vals
    require(set(rows) == IDS, f"page {n}: incomplete table")
    return rows

def binom(k,n):
    if n == 0:
        return {"k":k,"n":n,"ci95":None}
    return {"k":k,"n":n,"ci95":[0.0 if k==0 else float(beta.ppf(.025,k,n-k+1)),
        1.0 if k==n else float(beta.ppf(.975,k+1,n-k))]}

def stats(errors):
    es = [float(e) for e in errors]
    if not es:
        return {"n": 0}
    b = mean(es)
    sd = stdev(es) if len(es)>1 else None
    return {"n":len(es),"mae":mean(map(abs,es)),"rmse":sqrt(mean(e*e for e in es)),
        "bias":b,"loa95":None if sd is None else [b-1.96*sd,b+1.96*sd]}

def stable(row):
    return None if row[2] is None or row[7] is None else row[7]-row[2] < D1

def evaluate(pdf):
    require(hashlib.sha256(pdf.read_bytes()).hexdigest()==EXPECTED,"source SHA256 mismatch")
    pages = subprocess.check_output(["pdftotext","-layout",str(pdf),"-"],encoding="utf-8").split("\f")
    require(len(pages)>=21,"page count mismatch")
    gxt=table(pages,2,12)
    wp=[table(pages,i,11) for i in [3,6,9,12]]
    # p19/20 incomplete by design, retain explicit missing minute cells.
    uppw=table(pages,19,11,[4,16,30,45,59,74,89,103,117,132,144])
    bp=[table(pages,i,9) for i in [4,7,10,13]]
    uppb=table(pages,20,9,[4,16,30,45,60,74,89,100,116])
    counts=Counter()
    bracket=[]
    repeated=[]
    for i in sorted(IDS):
        loads=[table_[i][1] for table_ in wp]
        x=gxt[i][-1]
        upper=uppw[i][1]
        require(all(v is not None and v>0 for v in [*loads,x,upper]),"missing source power")
        require(loads[0]<loads[1]<loads[2] and upper>loads[2],"incoherent load order")
        flags=[stable(t[i]) for t in bp]
        upflag=stable(uppb[i])
        counts["upper_complete_10_60"]+=upflag is not None
        counts["upper_missing_60"]+=uppb[i][7] is None
        counts["upper_instability_observed_60"]+=upflag is False
        counts["lower_three_stable"]+=all(f is True for f in flags[:3])
        if loads[2]==loads[3]:
            a,b=bp[2][i][-1],bp[3][i][-1]
            if a is not None and b is not None:
                repeated.append((i,loads[2],a,b))
            if flags[2] is not None and flags[3] is not None:
                counts["repeat_classifiable"]+=1
                counts["repeat_agreement"]+=flags[2]==flags[3]
                counts["first_stable_second_unstable"]+=flags[2] is True and flags[3] is False
                counts["first_unstable_second_stable"]+=flags[2] is False and flags[3] is True
                counts["both_stable"]+=flags[2] is True and flags[3] is True
                counts["both_unstable"]+=flags[2] is False and flags[3] is False
        if loads[2]==loads[3] and all(f is True for f in flags) and upflag is False:
            bracket.append((x,loads[2],upper))
    allerr=[b-a for _,_,a,b in repeated]
    same=[abs(e)<=D1 for e in allerr]
    baseline=[]; paired=[]
    for i,p,a,b in repeated:
        peers=[float(v) for j,q,v,_ in repeated if j!=i and p==q]
        if len(peers)>=3:
            baseline.append(float(b)-mean(peers))
            paired.append(float(b-a))
    err=[x-l for x,l,u in bracket]
    compatible=sum(x<=l for x,l,u in bracket)
    incompatible=sum(x>=u for x,l,u in bracket)
    return {
        "source_sha256":EXPECTED,"participants":15,"counts":dict(sorted(counts.items())),
        "primary":{"eligible":len(bracket),"W4_available":False,
            "IAT_vs_L":stats(err),"compatible":binom(compatible,len(bracket)),
            "incompatible":binom(incompatible,len(bracket)),"indeterminate":len(bracket)-compatible-incompatible,
            "distance_to_bracket":stats([max(l-x,x-u,D(0)) for x,l,u in bracket]),
            "width_W":stats([u-l for x,l,u in bracket]),"screen_pass":len(bracket)==15 and incompatible==0 and compatible>=14},
        "secondary":{"mean_lactate_repeat":stats(allerr),"within_1":binom(sum(same),len(same)),
            "mean_screen_pass":len(same)==15 and sum(same)>=14 and stats(allerr)["mae"]<=.5,
            "class_agreement":binom(counts["repeat_agreement"],counts["repeat_classifiable"]),
            "class_screen_pass":counts["repeat_classifiable"]==15 and counts["repeat_agreement"]>=14,
            "same_load_loao":stats(baseline),"same_cases_persistence":stats(paired)}
    }

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("pdf",type=Path)
    print(json.dumps(evaluate(p.parse_args().pdf),sort_keys=True,indent=2,allow_nan=False))
