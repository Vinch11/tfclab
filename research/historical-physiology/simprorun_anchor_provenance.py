"""Research only: compare two independently defined threshold anchors on same cases.
No participant-level outputs. Inputs remain outside Git."""
import argparse
import collections
import hashlib
import json
import math
from pathlib import Path
import subprocess
import numpy as np
import openpyxl

DATA='6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135'
DICT='8cd80b1b668d892ae405037e4a7a9c9d80a19221f782cf463d77e285668d2eab'
ADAPTER='a3cf4798b6b731e161013421dbd5377e826e33ff'
CUTS=np.array([.3,.4,.5,.6])
COLS=['id','group','v_vo2_max','v_mlss','v_obla','vlamax_abs']

def digest(p, kind='sha256'):
    b=p.read_bytes()
    if kind=='blob':
        return hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()
    return hashlib.sha256(b).hexdigest()

def load(data,dictionary):
    if digest(data)!=DATA or digest(dictionary)!=DICT:
        raise ValueError('frozen original checksum mismatch')
    book=openpyxl.load_workbook(data,read_only=True,data_only=True)
    if len(book.sheetnames)!=1:
        raise ValueError('unexpected workbook structure')
    it=iter(book.active.values)
    h=list(next(it))
    if any(h.count(k)!=1 for k in COLS):
        raise ValueError('unexpected columns')
    raw=[dict(zip(COLS,[row[h.index(k)] for k in COLS])) for row in it if row[h.index('id')] is not None]
    book.close()
    if len(raw)!=29:
        raise ValueError('expected 29 published keys')
    counts=collections.Counter(r['id'] for r in raw)
    excluded=collections.Counter()
    rows=[]
    for r in raw:
        if counts[r['id']]!=1:
            excluded['duplicate_key']+=1
            continue
        if r['group'] not in ('sprint','endurance'):
            excluded['group_invalid']+=1
            continue
        try:
            a,l,o,g=[float(r[k]) for k in COLS[2:]]
        except (ValueError,TypeError):
            excluded['missing_or_non_numeric']+=1
            continue
        if not np.all(np.isfinite([a,l,o,g])) or min(a,l,o,g)<=0 or not(l<a and o<a):
            excluded['invalid_values_or_anchor_order']+=1
            continue
        rows.append(dict(a=a,l=l,o=o,g=g,group=r['group']))
    return rows,dict(excluded)

def native(rows,root,adapter):
    if digest(adapter,'blob')!=ADAPTER:
        raise ValueError('frozen adapter mismatch')
    inp=json.dumps([{k:r[k] for k in ('a','l','o')} for r in rows],allow_nan=False)
    p=subprocess.run(['node',str(adapter),str(root)],input=inp,text=True,capture_output=True)
    if p.returncode:
        raise ValueError('native source or input rejected')
    out=json.loads(p.stdout)
    if len(out)!=len(rows):
        raise ValueError('native row count mismatch')
    return out

def wilson(k,n):
    if not n:return None
    z=1.959963984540054;p=k/n;d=1+z*z/n
    m=(p+z*z/(2*n))/d
    u=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
    return [max(0,m-u),min(1,m+u)]

def ordinal(x,y):
    d=np.asarray(y)-np.asarray(x);n=len(d)
    m=np.zeros((5,5),dtype=int)
    for i,j in zip(x,y):m[i,j]+=1
    k=int((d==0).sum());j=int((np.abs(d)>=2).sum())
    return dict(n=n,exact=k,adjacent=int((np.abs(d)==1).sum()),nonadjacent=j,
        exact_Wilson95=wilson(k,n),nonadjacent_Wilson95=wilson(j,n),
        up=int((d>0).sum()),down=int((d<0).sum()),ordinal_MAE=float(np.mean(abs(d))) if n else None,
        matrix=m.tolist())

def cats(x):
    return np.searchsorted(CUTS,x,side='right')

def fit_predict(x,y,train,test,method):
    if method=='median': return float(np.median(y[train]))
    xt=x[train]
    if np.ptp(xt)<=1e-12:return math.nan
    center=xt.mean()
    slope=float(np.dot(xt-center,y[train]-y[train].mean())/np.dot(xt-center,xt-center))
    return float(y[train].mean()+slope*(x[test]-center))

def baseline(x,y,method):
    n=len(y);p=np.full(n,np.nan);q=np.full(n,np.nan);ids=np.arange(n)
    for i in ids:
        tr=ids[ids!=i]
        p[i]=fit_predict(x,y,tr,i,method)
        errs=[abs(fit_predict(x,y,tr[tr!=j],j,method)-y[j]) for j in tr]
        rank=math.ceil(.8*(len(tr)+1))
        if rank<=len(errs) and np.all(np.isfinite(errs)):
            q[i]=sorted(errs)[rank-1]
    return p,p-q,p+q

def metrics(y,p,lo,hi):
    ok=np.isfinite(p);cover=ok&np.isfinite(lo)&np.isfinite(hi)
    e=p[ok]-y[ok];n=int(ok.sum())
    hits=int(((y>=lo)&(y<=hi)&cover).sum())
    return dict(n=n,MAE=float(np.mean(abs(e))) if n else None,
        RMSE=float(np.sqrt(np.mean(e**2))) if n else None,
        bias=float(np.mean(e)) if n else None,
        max_abs=float(np.max(abs(e))) if n else None,
        coverage_n=int(cover.sum()),coverage_hits=hits,coverage_Wilson95=wilson(hits,int(cover.sum())),
        width_median=float(np.median((hi-lo)[cover])) if cover.any() else None,
        ordinal=ordinal(cats(y[ok]),cats(p[ok])))

def compare(y,p,b):
    ok=np.isfinite(p)&np.isfinite(b);n=int(ok.sum())
    if not n:return dict(n=0)
    a=abs(y[ok]-p[ok]);base=abs(y[ok]-b[ok]);improved=int((a<base).sum())
    gain=float(1-a.mean()/base.mean()) if base.mean()>0 else None
    return dict(n=n,gain=gain,improved=improved,gate_gain=gain is not None and gain>=.1,gate_improved=improved/n>=.7)

def evaluate(rows,out):
    n=len(rows)
    y=np.array([r['g'] for r in rows])
    l=np.array([r['l'] for r in rows]);o=np.array([r['o'] for r in rows]);a=np.array([r['a'] for r in rows])
    arrays={key:np.array([[v[key][k] for k in ('point','low','high','center')] for v in out]) for key in ('N0','NL','NO')}
    s={key:[v[key]['stable'] for v in out] for key in arrays}
    ar=ordinal(arrays['NL'][:,3].astype(int),arrays['NO'][:,3].astype(int))
    both=[i for i in range(n) if s['NL'][i] is not None and s['NO'][i] is not None]
    conflict=sum(s['NL'][i]!=s['NO'][i] for i in both)
    same=[i for i in both if s['NL'][i]==s['NO'][i]]
    point_delta=arrays['NO'][:,0]-arrays['NL'][:,0]
    primary=dict(anchor_delta_O_minus_L_kmh_mean=float(np.mean(o-l)*3.6),
        anchor_delta_abs_kmh_median=float(np.median(abs(o-l))*3.6),
        anchor_delta_abs_kmh_max=float(np.max(abs(o-l))*3.6),
        point_delta_mean=float(point_delta.mean()),point_delta_abs_median=float(np.median(abs(point_delta))),
        point_delta_abs_max=float(np.max(abs(point_delta))),
        ordinal=ar,MLSS_only_determined=sum(x is not None and z is None for x,z in zip(s['NL'],s['NO'])),
        OBLA_only_determined=sum(z is not None and x is None for x,z in zip(s['NL'],s['NO'])),
        both_indeterminate=sum(z is None and x is None for x,z in zip(s['NL'],s['NO'])),
        both_determined=len(both),both_determined_conflict=int(conflict),
        consensus_n=len(same),consensus_agreement=ordinal(cats(y[same]),np.array([s['NL'][i] for i in same],dtype=int)),
        gate_exact=ar['exact']/n>=.8,gate_nonadjacent=ar['nonadjacent']/n<=.05,
        gate_conflict_zero=(conflict==0 if both else None))
    ms={}
    for key,v in arrays.items():
        p,lo,hi=v[:,:3].T
        m=metrics(y,p,lo,hi);st=[i for i in range(n) if s[key][i] is not None]
        m['determined']=ordinal(cats(y[st]),np.array([s[key][i] for i in st],dtype=int))
        m['gate_coverage']=m['coverage_hits']/n>=.8
        ms[key]=m
    bs={}
    for key,x,method in [('B0',a,'median'),('BL',l/a,'affine'),('BO',o/a,'affine')]:
        bs[key]=baseline(x,y,method)
        ms[key]=metrics(y,*bs[key])
    comp={f'{nat}_vs_{b}':compare(y,arrays[nat][:,0],bs[b][0])
          for nat,keys in [('N0',['B0']),('NL',['B0','BL']),('NO',['B0','BO'])] for b in keys}
    return dict(primary=primary,reference_distribution=np.bincount(cats(y),minlength=5).tolist(),
        secondary=ms,comparisons=comp)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('data',type=Path);parser.add_argument('dictionary',type=Path)
    parser.add_argument('native_root',type=Path)
    args=parser.parse_args()
    rows,excluded=load(args.data,args.dictionary)
    r=dict(n=len(rows),entrants=29,excluded=excluded,groups=dict(collections.Counter(z['group'] for z in rows)))
    if len(rows)>=16:
        r.update(evaluate(rows,native(rows,args.native_root,Path(__file__).with_name('simprorunNativeAnchorAdapter.mjs'))))
    else:r['status']='insufficient_paired_cases'
    print(json.dumps(r,indent=2,allow_nan=False))

if __name__=='__main__':main()
