"""Research-only bounds on aggregate expert ordinal assessments, no personal data.
Input JSON: {"n":10,"plans":[[[median,range_width], ...], ...]}.
No source table embedded. Does not confer scientific acceptance or release rights.
"""
import argparse
from functools import lru_cache
import json
from math import comb,isfinite
from statistics import median

def compositions(n,k):
    if k==1:
        yield (n,)
    else:
        for i in range(n+1):
            for rest in compositions(n-i,k-1):
                yield (i,*rest)

@lru_cache(maxsize=32)
def possible(n,m,w,tolerance=0):
    if type(n) is not int or n<2 or type(m) not in (int,float) or not isfinite(m) or not 0<=m<=5 or type(w) is not int or not 0<=w<=5 or tolerance not in (0,.5):
        raise ValueError('invalid report')
    out=[]
    for h in compositions(n,6):
        occ=[i for i,c in enumerate(h) if c]
        if occ[-1]-occ[0]!=w: continue
        vals=[i for i,c in enumerate(h) for _ in range(c)]
        if abs(median(vals)-m)<=tolerance:
            out.append(h)
    return tuple(out)

def bounds(values):
    return [min(values),max(values)]

def metrics(h):
    n=sum(h)
    na=h[0]; negative=h[1]+h[2]; neutral=h[3]; positive=h[4]+h[5]
    return dict(na=na,negative=negative,neutral=neutral,positive=positive,
                polar_pairs=negative*positive,polar_criterion=int(negative>0 and positive>0),
                unanimous_positive=int(positive==n))

def per_row(n,m,w,tolerance=0):
    hist=possible(n,m,w,tolerance)
    if not hist:
        raise ValueError('no compatible histogram; do not impute')
    rows=[metrics(h) for h in hist]
    return {key:bounds([r[key] for r in rows]) for key in rows[0]}

def assess(data,tolerance=0):
    n=data['n']; plans=data['plans']
    if not plans or not plans[0] or any(len(p)!=len(plans[0]) for p in plans):
        raise ValueError('incompatible criteria')
    rows=[[per_row(n,m,w,tolerance) for m,w in p] for p in plans]
    totals=[]
    for table in rows:
        agg={k:[sum(r[k][i] for r in table) for i in (0,1)] for k in table[0]}
        totals.append(agg)
    # same criteria, bounded differences, not paired rater statistics.
    comparisons=[]
    for i in range(len(rows)):
        for j in range(i):
            diff=[totals[i]['positive'][0]-totals[j]['positive'][1],
                  totals[i]['positive'][1]-totals[j]['positive'][0]]
            strict=sum(a['positive'][0]>b['positive'][1] for a,b in zip(rows[i],rows[j]))
            comparisons.append(dict(new=i+1,old=j+1,positive_count_change_bounds=diff,
                criteria_guaranteed_more_positive=strict))
    return dict(n=n,criteria=len(plans[0]),rating_slots=n*len(plans[0]),
                pair_slots=comb(n,2)*len(plans[0]),tolerance=tolerance,
                plans=totals,comparisons=comparisons)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('input'); p.add_argument('--rounded',action='store_true')
    a=p.parse_args()
    with open(a.input,encoding='utf8') as f: data=json.load(f)
    print(json.dumps(assess(data,.5 if a.rounded else 0),indent=2))
