#!/usr/bin/env python3
"""Research-only: transport of shortened reference window, aggregate stdout."""
import argparse, collections, json, math, sys
from pathlib import Path
import numpy as np
import simprorun_native_raw_sprint as base

def data(root):
    original,meta=base.dataset(root)
    l,_=base.unique(base.read(root/'alldata.xlsx',base.LAB))
    s,_=base.unique(base.read(root/'spr.xlsx',base.SPR))
    out=[]
    for key,r in l.items():
        z=s.get(key)
        if z is None:continue
        try:
            a,b,e,v,f,g=[float(r[k]) for k in base.LAB[2:]]
            if not np.all(np.isfinite([a,b,e,v,f,g])) or not (0<b<a and min(e,v,g)>0 and 0<f<=1) or r['group'] not in ('sprint','endurance'):
                raise ValueError()
            la=np.array([float(z[k]) for k in base.SPR[1:]])
            if not np.all(np.isfinite(la)) or np.any(la<0) or np.any(la>25):raise ValueError()
        except (ValueError,TypeError):continue
        out.append(dict(a=a,l=b,e=e,v=v,f=f,g=g,y=float(max(la[1:])-la[0]),group=r['group'],
                        y3=float(max(la[1:5])-la[0]),single=float(la[4]-la[0]),peak=int(np.argmax(la[1:]))))
    if len(out)!=len(original) or (original and [{k:r[k] for k in original[0]} for r in out]!=original):
        raise ValueError('cohort mismatch')
    return out,meta

def window(short,full):
    d=short-full;n=len(d)
    if np.any(d>1e-10):raise ValueError('subwindow outside full')
    w=int((abs(d)<=1).sum())
    return dict(n=n,mae=float(abs(d).mean()),rmse=float(np.sqrt(np.mean(d*d))),bias=float(d.mean()),
                max_abs=float(abs(d).max()),within1=w,within1_wilson95=base.wilson(w,n),
                underestimate_gt1=int((d< -1).sum()),underestimate_gt2=int((d< -2).sum()),
                ordering=base.ordering(full,short),
                exploratory_pass=bool(abs(d).mean()<=1 and w/n>=.8 and not (d< -2).any()))

def main():
    p=argparse.ArgumentParser();p.add_argument('data',type=Path);p.add_argument('native',type=Path)
    args=p.parse_args()
    rows,meta=data(args.data);n=len(rows)
    if n<16:
        print(json.dumps(dict(cohort=meta,status='insufficient_n')));return
    y10=np.array([r['y'] for r in rows]);y3=np.array([r['y3'] for r in rows]);single=np.array([r['single'] for r in rows])
    peak=np.array([r['peak'] for r in rows])
    native=base.call_native(rows,args.native)
    X=np.array([[r['a'],r['l']/r['a'],r['e'],r['v'],r['f'],z['P1']['point'],z['P2']['point']] for r,z in zip(rows,native)])
    # Existing LOAO engine, but train only shortened reference, score only full reference.
    ids=np.arange(n)
    result=base.evaluate(X,y3,[np.array([j]) for j in ids])
    keys=('B0','B2','B3','M2')
    result={k:result[k] for k in keys}
    scores={k:base.summary(y10,*v) for k,v in result.items()}
    best=min((k for k in keys[:3] if scores[k]['n']==n),key=lambda k:scores[k]['mae'])
    comparisons={}
    for b in dict.fromkeys(('B3',best)):
        c=base.compare(y10,result,scores,'M2',b)
        if 'gates' in c:
            c['gates']['bootstrap_ci_positive']=bool(c['gain_abs_ci95'][0]>0)
            c['exploratory_pass']=all(c['gates'].values())
        comparisons[b]=c
    print(json.dumps(dict(cohort=meta,status='exploratory',window3=window(y3,y10),single3=window(single,y10),
                          first_peak_at_or_before3=int((peak<=3).sum()),first_peak_after3=int((peak>3).sum()),
                          first_peak_at10=int((peak==10).sum()),transport=scores,best_standard=best,
                          comparisons=comparisons),indent=2,allow_nan=False))

if __name__=='__main__':
    try: main()
    except Exception:sys.exit('input/analysis rejected (no participant output)')
