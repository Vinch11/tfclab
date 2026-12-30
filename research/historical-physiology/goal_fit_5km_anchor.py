"""Research only. Aggregate outputs; no participant values or IDs serialized."""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
import openpyxl
import pyreadstat

HASH_U = 'c27eba8a26e03f8a93365ccbe2c30516fe78402e0e482a68ce285ff21b3bb000'
HASH_F = '3c0b2b80d7feb3754b1c2ce995f59146426c07d1112cf4858d80267618bee6af'

def verify(path, expected):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != expected:
        raise ValueError('source hash mismatch')

def valid(v, low, high):
    return isinstance(v, (int,float,np.number)) and not isinstance(v,bool) and np.isfinite(v) and low <= v <= high

def uid_check(ids):
    if any(i is None or (isinstance(i,float) and not np.isfinite(i)) for i in ids) or len(set(ids)) != len(ids):
        raise ValueError('missing or duplicate subject')

def load_u(p):
    verify(p,HASH_U)
    cols=['Subject','Baseline1_5km_sec','Baseline2_5km_sec','Post_Race']
    df,_=pyreadstat.read_sav(str(p),usecols=cols)
    uid_check(df.Subject.tolist())
    pre=[]; complete=[]
    for _,a,b,y in df[cols].itertuples(index=False,name=None):
        if valid(a,600,3600) and valid(b,600,3600):
            pre.append((a,b))
            if valid(y,600,3600):
                complete.append((a,b,y))
    return np.array(complete),np.array(pre),len(df)

def load_f(p):
    verify(p,HASH_F)
    w=openpyxl.load_workbook(p,read_only=True,data_only=True)
    s=w['5km']
    rows=iter(s.values); header=next(rows)
    if tuple(header[:5])!=('Subject','5km Pre','5km Pós','Group','VO2 rel 10km pré'):
        raise ValueError('unexpected schema')
    data=[r for r in rows if any(v is not None for v in (r[0],r[1],r[2],r[4]))]
    uid_check([r[0] for r in data])
    pairs=[]; baseline=[]
    for r in data:
        a,y,x=r[1],r[2],r[4]
        if valid(a,10,60): baseline.append(a)
        if valid(a,10,60) and valid(y,10,60) and valid(x,5,100):
            pairs.append((a*60,x,y*60))
    if not baseline or not 22<=np.mean(baseline)<=29:
        raise ValueError('5km unit/semantic check failed')
    return np.array(pairs),len(data),float(np.mean(baseline))

def wilson(k,n):
    z=1.959963984540054; p=k/n; den=1+z*z/n
    h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))
    c=p+z*z/(2*n)
    return [(c-h)/den,(c+h)/den]

def stats(p,y,r=None):
    e=p-y; a=abs(e); n=len(y); sd=np.std(e,ddof=1); bias=np.mean(e)
    k=int(sum(a<=45))
    out=dict(n=n,mae=float(np.mean(a)),rmse=float(np.sqrt(np.mean(e**2))),bias=float(bias),
        loa=[float(bias-1.96*sd),float(bias+1.96*sd)],median_abs=float(np.median(a)),
        within45=k,within45_ci=wilson(k,n))
    if r is not None:
        k=int(sum(a<=r))
        out.update(covered=k,coverage_ci=wilson(k,n),median_width=float(np.median(2*r)))
    return out

def radius(e):
    s=np.sort(np.abs(e)); k=math.ceil(.9*(len(s)+1))
    if k>len(s): raise ValueError('not enough calibration subjects')
    return s[k-1]

def fixed_eval(p,y):
    idx=np.arange(len(y))
    return stats(p,y,np.array([radius(p[idx!=i]-y[idx!=i]) for i in idx]))

def predict(x,y,xt):
    mean=x.mean(axis=0); scale=x.std(axis=0)
    if np.any(scale<=0): raise ValueError('constant train predictor')
    a=np.column_stack([np.ones(len(x)),(x-mean)/scale])
    beta,_,rank,_=np.linalg.lstsq(a,y,rcond=None)
    if rank!=a.shape[1]: raise ValueError('rank deficient')
    return float(np.r_[1,(xt-mean)/scale]@beta)

def nested(x,y):
    idx=np.arange(len(y)); p=[]; r=[]
    for i in idx:
        tr=idx[idx!=i]
        p.append(predict(x[tr],y[tr],x[i]))
        residual=[]
        for j in tr:
            fit=tr[tr!=j]
            residual.append(predict(x[fit],y[fit],x[j])-y[j])
        r.append(radius(residual))
    return np.array(p),np.array(r)

def contrast(p,b,y,m,baseline,persistence=None):
    d=np.abs(b-y)-np.abs(p-y); gain=float(d.mean())
    rel=gain/baseline['mae'] if baseline['mae'] else 0
    rng=np.random.default_rng(20261220)
    ci=np.quantile(d[rng.integers(0,len(d),size=(10000,len(d)))].mean(axis=1),[.025,.975]).tolist()
    gates=dict(n=len(y)>=20,mae=m['mae']<=30,tolerance=m['within45']/len(y)>=.8,
        coverage=m['covered']/len(y)>=.9,width=m['median_width']<=120,
        absolute_gain=gain>=5,relative_gain=rel>=.05,bootstrap_lower=ci[0]>0)
    if persistence is not None: gates['not_worse_than_persistence']=m['mae']<=persistence['mae']
    return dict(gain=gain,relative_gain=rel,gain_ci=ci,gates=gates,failed=sum(not bool(v) for v in gates.values()))

def run_u(p):
    arr,pre,n=load_u(p)
    out=dict(source_rows=n,complete=len(arr),baseline_pairs=len(pre))
    if len(pre)>=2:
        e=pre[:,1]-pre[:,0]; s=np.std(e,ddof=1); b=np.mean(e); k=int(sum(abs(e)<=30))
        out['short_repeat']=dict(bias=b,mae=np.mean(abs(e)),typical_error=s/np.sqrt(2),
           loa=[b-1.96*s,b+1.96*s],within30=k,within30_ci=wilson(k,len(e)))
    if len(arr)<20: return out
    a,b,y=arr.T; m=(a+b)/2
    out.update(first=fixed_eval(a,y),mean=fixed_eval(m,y),last=fixed_eval(b,y),best=fixed_eval(np.minimum(a,b),y))
    out['primary']=contrast(m,a,y,out['mean'],out['first'])
    return out

def run_f(p):
    arr,n,mean=load_f(p)
    out=dict(source_rows=n,complete=len(arr),baseline_mean_minutes=mean)
    if len(arr)<20: return out
    x=arr[:,:2]; y=arr[:,2]
    base,br=nested(x[:,:1],y); model,mr=nested(x,y)
    out.update(persistence=fixed_eval(x[:,0],y),base=stats(base,y,br),model=stats(model,y,mr))
    out['primary']=contrast(model,base,y,out['model'],out['base'],out['persistence'])
    return out

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('ueberschlag'); ap.add_argument('finatto')
    a=ap.parse_args()
    print(json.dumps(dict(ueberschlag=run_u(a.ueberschlag),finatto=run_f(a.finatto)),
          sort_keys=True,allow_nan=False,default=lambda v:v.item(),indent=2))
