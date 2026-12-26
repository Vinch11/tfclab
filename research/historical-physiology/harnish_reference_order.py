#!/usr/bin/env python3
"""Frozen threshold-free reference ordering; aggregate only."""
import hashlib, json, re, sys, random
from collections import Counter, defaultdict
from decimal import Decimal as D
from itertools import combinations
from pathlib import Path
SHA = "ead57eee77c02665cbb662050be07ff737576b61f7f5efe4c6477dcb6e805a78"
TOL = (D(".001"), D(".2"), D(".1"))
def parse(raw):
    if hashlib.sha256(raw).hexdigest()!=SHA:
        raise ValueError("checksum")
    pairs=defaultdict(dict)
    sexes={}
    for line in raw.decode().splitlines():
        f=[x.strip() for x in re.sub(r"^L\d+:\s*","",line).split("|")]
        if len(f)!=14: raise ValueError("schema")
        k,s,v=int(f[0]),f[1],int(f[3])
        pre,peak,h,p=map(D,(f[4],f[5],f[7],f[12]))
        if s not in ("M","F") or v not in (1,2) or v in pairs[k] or sexes.get(k,s)!=s:
            raise ValueError("pair key")
        if not all(x.is_finite() for x in (pre,peak,h,p)) or not (peak>=pre>=0 and h>=0 and p>0) or p.as_tuple().exponent!=-1:
            raise ValueError("measurement")
        pairs[k][v]=(h,peak-pre,p)
        sexes[k]=s
    if len(pairs)!=30 or any(set(p)!={1,2} for p in pairs.values()) or Counter(sexes.values())!=dict(M=18,F=12):
        raise ValueError("pair count")
    return [(sexes[k],pairs[k][1],pairs[k][2]) for k in sorted(pairs)]
def order(x, tol):
    return 0 if abs(x)<=tol else (1 if x>0 else -1)
def matrix(data,a,b):
    mat={}
    for i,j in combinations(range(len(data)),2):
        s=order(data[i][1][a]-data[j][1][a],TOL[a])
        t=order(data[i][2][b]-data[j][2][b],TOL[b])
        mat[i,j]=0 if not s or not t else (1 if s==t else -1)
    return mat
def counts(pairs, mat):
    n=Counter(mat[min(i,j),max(i,j)] for i,j in pairs if i!=j)
    return n[1],n[-1],n[0]
def summary(c):
    good,bad,ind=c
    total=good+bad+ind
    return dict(pairs=total,concordant=good,discordant=bad,indeterminate=ind,
                concordance_determined=good/(good+bad) if good+bad else None,
                concordance_all=good/total,indeterminate_fraction=ind/total,
                exploratory_gate=good/total>=.8 and ind/total<=.2)
def evaluate(data):
    groups=[[i for i,row in enumerate(data) if row[0]==s] for s in ("M","F")]
    output={}
    for label,a,b in (("H1_H2",0,0),("D1_D2",1,1),("P1_H2",2,0)):
        mat=matrix(data,a,b)
        cs=[counts(combinations(g,2),mat) for g in groups]
        rng=random.Random(595)
        boot=[]
        for _ in range(2000):
            n=[counts(combinations(rng.choices(g,k=len(g)),2),mat) for g in groups]
            good,bad,_=[sum(x) for x in zip(*n)]
            if good+bad: boot.append(good/(good+bad))
        boot.sort()
        output[label]=dict(M=summary(cs[0]),F=summary(cs[1]),within=summary(tuple(map(sum,zip(*cs)))),
             all_subjects=summary(counts(combinations(range(len(data)),2),mat)),
             bootstrap95_determined=[boot[int(.025*len(boot))],boot[int(.975*len(boot))-1]],
             n_bootstrap=len(boot))
    return dict(input_sha256=SHA,n=30,results=output)
if __name__=="__main__":
    try:
        if len(sys.argv)!=2: raise ValueError("argument")
        print(json.dumps(evaluate(parse(Path(sys.argv[1]).read_bytes())),indent=2))
    except (ValueError,ArithmeticError,OSError):
        sys.exit("input/analysis rejected (no individual output)")
