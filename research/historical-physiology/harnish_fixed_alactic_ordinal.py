#!/usr/bin/env python3
"""Aggregate-only repeatability analysis, frozen Harnish A1 pairs; no fit."""
import hashlib
import json
import math
import random
import re
import sys
from collections import defaultdict
from decimal import Decimal as D
from pathlib import Path
from statistics import mean

SHA = "ead57eee77c02665cbb662050be07ff737576b61f7f5efe4c6477dcb6e805a78"
CUTS = tuple(map(D, ("0.35", "0.55", "0.75")))
M = D(".06")
def cat(x):
    return sum(x >= c for c in CUTS)

def bounds(x, m):
    return set(range(cat(x-m), cat(x+m)+1))

def wilson(k, n):
    if not n:
        return None
    z = 1.959963984540054
    p = k / n
    den = 1 + z*z/n
    mid = (p+z*z/(2*n))/den
    half = z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den
    return [max(0.,mid-half),min(1.,mid+half)]

def parse(raw):
    if hashlib.sha256(raw).hexdigest() != SHA:
        raise ValueError("unexpected source checksum")
    pairs = defaultdict(dict)
    for line in raw.decode().splitlines():
        f = [v.strip() for v in re.sub(r"^L\d+:\s*", "", line).split("|")]
        if len(f) != 14:
            raise ValueError("unexpected schema")
        key, visit = int(f[0]), int(f[3])
        pre, peak, h, t = map(D, (f[4], f[5], f[7], f[8]))
        if not all(x.is_finite() for x in (pre,peak,h,t)) or not (peak>=pre>=0 and h>=0 and 0<=t<15):
            raise ValueError("invalid input")
        if visit not in (1,2) or visit in pairs[key]:
            raise ValueError("duplicate or invalid visit")
        delta = peak-pre
        if abs(h-delta/(15-t)) > D(".1")/(15-t)+D(".0005"):
            raise ValueError("reference not reconstructable")
        pairs[key][visit] = (h,delta/D("11.5"))
    if len(pairs)!=30 or any(set(p)!={1,2} for p in pairs.values()):
        raise ValueError("incomplete pairs")
    return [pairs[k] for k in sorted(pairs)]

def metrics(pairs, col):
    vals=[(p[1][col],p[2][col]) for p in pairs]
    diff=[float(b-a) for a,b in vals]
    absolute=list(map(abs,diff))
    matrix=[[0]*4 for _ in range(4)]
    retained=[]
    rounded_stable=0
    err=D(".0005") if col==0 else D(".1")/D("11.5")
    for a,b in vals:
        matrix[cat(a)][cat(b)]+=1
        if len(bounds(a,M))==1:
            retained.append(cat(a)==cat(b))
        rounded_stable += len(bounds(a,err))==1 and len(bounds(b,err))==1 and cat(a)==cat(b)
    n=len(vals)
    exact=sum(matrix[i][i] for i in range(4))
    nonadj=sum(matrix[i][j] for i in range(4) for j in range(4) if abs(i-j)>=2)
    hit=sum(abs(b-a)<=M for a,b in vals)
    mae=mean(absolute)
    ordinal=sum(abs(i-j)*matrix[i][j] for i in range(4) for j in range(4))/n
    return dict(n=n,mae=mae,rmse=math.sqrt(mean(x*x for x in diff)),bias=mean(diff),max_abs=max(absolute),
      normalized_mae=mae/mean(float((a+b)/2) for a,b in vals),hit=hit,hit_wilson95=wilson(hit,n),interval_width=.12,
      exact=exact,adjacent=n-exact-nonadj,nonadjacent=nonadj,ordinal_mae=ordinal,
      exact_wilson95=wilson(exact,n),nonadjacent_wilson95=wilson(nonadj,n),matrix=matrix,
      visit1_distribution=[sum(row) for row in matrix],visit2_distribution=[sum(row[j] for row in matrix) for j in range(4)],
      retained=len(retained),retained_exact=sum(retained),abstained=n-len(retained),rounding_certified_exact=rounded_stable)

def evaluate(pairs):
    h,f=metrics(pairs,0),metrics(pairs,1)
    errors=[(abs(p[2][0]-p[1][0]),abs(p[2][1]-p[1][1])) for p in pairs]
    improvements=sum(b<a for a,b in errors)
    rng=random.Random(595)
    boot=sorted(float(mean(errors[i][0]-errors[i][1] for i in rng.choices(range(len(pairs)),k=len(pairs)))) for _ in range(2000))
    n=len(pairs)
    gain=(h["mae"]-f["mae"])/h["mae"]
    conventions=[]
    for visit in (1,2):
        a=[p[visit] for p in pairs]
        conventions.append(dict(visit=visit,nominal_discordant=sum(cat(x)!=cat(y) for x,y in a),
          definitely_discordant=sum(not bounds(x,D(".0005")) & bounds(y,D(".1")/D("11.5")) for x,y in a),
          h_rounding_ambiguous=sum(len(bounds(x,D(".0005")))>1 for x,y in a),
          f_rounding_ambiguous=sum(len(bounds(y,D(".1")/D("11.5")))>1 for x,y in a)))
    exact_comparison=[[0,0],[0,0]]
    for p in pairs:
        exact_comparison[int(cat(p[1][0])==cat(p[2][0]))][int(cat(p[1][1])==cat(p[2][1]))]+=1
    gates=dict(mae_gain=gain>=.1,improved=improvements/n>=.7,exact=f["exact"]/n>=.8,
          nonadjacent=f["nonadjacent"]/n<=.05,coverage=f["hit"]/n>=.8)
    return dict(input_sha256=SHA,H=h,F=f,relative_mae_gain=gain,improved=improvements,tied=sum(a==b for a,b in errors),
      mae_gain_bootstrap95=[boot[49],boot[1949]],conventions=conventions,exact_comparison=exact_comparison,
      gates=gates,exploratory_conjunction=all(gates.values()))

if __name__=="__main__":
    try:
        if len(sys.argv)!=2:
            raise ValueError("pass local A1 file path")
        print(json.dumps(evaluate(parse(Path(sys.argv[1]).read_bytes())),indent=2))
    except (ValueError, ArithmeticError, OSError):
        sys.exit("input/analysis rejected (no individual output)")
