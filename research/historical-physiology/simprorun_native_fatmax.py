"""Research only. Aggregate outputs; no participant keys, rows or individual predictions."""
import argparse, collections, hashlib, json, math, subprocess
from pathlib import Path
import numpy as np
import openpyxl

HASHES = {'alldata.xlsx':'6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135',
 'dict.pdf':'8cd80b1b668d892ae405037e4a7a9c9d80a19221f782cf463d77e285668d2eab'}
ADAPTER='c4ba887d3a0479a5190ac3511fe8dc3fc5afa463'
LAB=['id','group','bw','vo2_max_rel','vo2_fatmax_rel','vo2_fatmax_per','v_fatmax','mfo','vlamax_abs']
MODELS={'B0':[],'B1':[0],'B2':[0,1],'A0':[2],'A1':[2,3],'A2':[2,3,4]}
def check(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=HASHES[path.name]:
        raise ValueError('frozen checksum mismatch')

def read(path, cols):
    book=openpyxl.load_workbook(path,read_only=True,data_only=True)
    if len(book.sheetnames)!=1:raise ValueError('unexpected workbook structure')
    it=iter(book.active.values); h=[str(x) for x in next(it)]
    if any(h.count(k)!=1 for k in cols):raise ValueError('unexpected columns')
    ix=[h.index(k) for k in cols]
    rows=[dict(zip(cols,(row[i] for i in ix))) for row in it if row[h.index('id')] is not None]
    book.close()
    return rows

def unique(rows):
    counts=collections.Counter(r['id'] for r in rows)
    return {r['id']:r for r in rows if counts[r['id']]==1},sum(v>1 for v in counts.values())


def dataset(root):
    for name in HASHES:check(root/name)
    ls=read(root/'alldata.xlsx',LAB)
    if len(ls)!=29:raise ValueError('unexpected source row count')
    l,ld=unique(ls);ex=collections.Counter();out=[]
    for r in l.values():
        try:
            w,v,z,f,a,m,g=[float(r[k]) for k in LAB[2:]]
            if not np.all(np.isfinite([w,v,z,f,a,m,g])) or min(w,v,z,f,a,m,g)<=0 or f>1 or r['group'] not in ('sprint','endurance'):
                raise ValueError()
        except (ValueError,TypeError):
            ex['invalid_or_missing_input_or_reference']+=1;continue
        if abs(z/v-f)>.01:
            ex['fraction_disagreement']+=1;continue
        out.append(dict(w=w,v=v,f=f,a=a,m=m/w,z=z,g=g,group=r['group']))
    if len(out)<16:raise ValueError('insufficient complete cases')
    return out,dict(entrants=len(ls),duplicate_lab_keys=ld,complete=len(out),exclusions=dict(ex),
        groups=dict(collections.Counter(r['group'] for r in out)))

def call_native(rows,native):
    path=Path(__file__).with_name('simprorunNativeFatmaxAdapter.mjs'); b=path.read_bytes()
    if hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()!=ADAPTER:
        raise ValueError('frozen adapter mismatch')
    p=subprocess.run(['node',str(path),str(native)],input=json.dumps([{k:r[k] for k in ('f','v','w')} for r in rows],allow_nan=False),text=True,capture_output=True)
    if p.returncode:raise ValueError('native source/input rejected')
    out=json.loads(p.stdout)
    if len(out)!=len(rows):raise ValueError('native row count mismatch')
    return out

def predict(X,y,train,test,cols):
    if not cols:return np.full(len(test),np.median(y[train]))
    xt=X[train][:,cols]; mu=xt.mean(axis=0);sd=xt.std(axis=0)
    if np.any(sd<=0):raise ValueError('zero variance')
    design=np.column_stack([np.ones(len(train)),(xt-mu)/sd])
    if np.linalg.matrix_rank(design)!=len(cols)+1:raise ValueError('rank')
    coef=np.linalg.lstsq(design,y[train],rcond=None)[0]
    return np.column_stack([np.ones(len(test)),(X[test][:,cols]-mu)/sd])@coef

def evaluate(X,y,folds):
    ids=np.arange(len(y));out={}
    for m,cols in MODELS.items():
        p=np.full(len(y),np.nan);q=p.copy()
        for test in folds:
            tr=np.setdiff1d(ids,test)
            if len(tr)<8:continue
            try:
                pp=predict(X,y,tr,test,cols)
                err=np.array([abs(predict(X,y,tr[tr!=j],np.array([j]),cols)[0]-y[j]) for j in tr])
                k=math.ceil(.8*(len(tr)+1))
                if k>len(err) or not np.all(np.isfinite(err)) or not np.all(np.isfinite(pp)):continue
                p[test]=pp;q[test]=sorted(err)[k-1]
            except (ValueError,np.linalg.LinAlgError):continue
        out[m]=(p,q)
    return out

def wilson(k,n):
    if not n:return None
    z=1.959963984540054;p=k/n;d=1+z*z/n
    m=(p+z*z/(2*n))/d;u=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
    return [max(0,m-u),min(1,m+u)]


def ordinal(vals):
    return np.searchsorted([.3,.4,.5,.6],vals,side='right')

def summary(y,p,q):
    ok=np.isfinite(p)&np.isfinite(q);n=int(ok.sum())
    counts={'n':n,'abstentions':len(y)-n}
    if not n:return counts
    e=p[ok]-y[ok];ab=abs(e);w=int((ab<=.10).sum());c=int((ab<=q[ok]).sum())
    return dict(**counts,mae=float(ab.mean()),rmse=float(np.sqrt(np.mean(e**2))),
        bias=float(e.mean()),max_abs=float(ab.max()),within_010=w,
        covered=c,coverage_ci95=wilson(c,n),median_width=float(np.median(2*q[ok])))

def compare(y,p,b):
    if not np.all(np.isfinite(p)) or not np.all(np.isfinite(b)):return None
    ep,eb=abs(p-y),abs(b-y)
    if eb.mean()==0:return None
    rng=np.random.default_rng(595);ids=rng.integers(0,len(y),(2000,len(y)))
    a,bm=ep[ids].mean(axis=1),eb[ids].mean(axis=1)
    gs=(bm[bm>0]-a[bm>0])/bm[bm>0]
    return dict(gain=float((eb.mean()-ep.mean())/eb.mean()), improved=int((ep<eb).sum()),n=len(y),
        gain_bootstrap95=np.quantile(gs,[.025,.975]).tolist() if len(gs) else None)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path);parser.add_argument('native',type=Path)
    args=parser.parse_args();rows,flow=dataset(args.source)
    o=call_native(rows,args.native)
    X=np.array([[r[k] for k in ('f','v','a','m','z')] for r in rows]);y=np.array([r['g'] for r in rows])
    fit=evaluate(X,y,[np.array([j]) for j in range(len(y))])
    baselines={m:summary(y,*v) for m,v in fit.items()}
    p=np.array([r['point'] for r in o]);raw=np.array([r['raw'] for r in o]);lo=np.array([r['low'] for r in o]);hi=np.array([r['high'] for r in o])
    n=len(p);ref=ordinal(y);cen=np.array([r['center'] for r in o]);stable=np.array([r['stable'] is not None for r in o])
    assert np.all(cen==ordinal(p))
    err=abs(cen-ref);matrix=np.zeros((5,5),dtype=int)
    for i,j in zip(ref,cen):matrix[i,j]+=1
    e=p-y;cover=int(((y>=lo)&(y<=hi)).sum())
    rsum=dict(n=n,mae=float(abs(e).mean()),rmse=float(np.sqrt(np.mean(e**2))),bias=float(e.mean()),
        max_abs=float(abs(e).max()),within_010=int((abs(e)<=.10).sum()),covered=cover,
        coverage_ci95=wilson(cover,n),median_width=float(np.median(hi-lo)),
        raw_mae=float(abs(raw-y).mean()),ordinal_matrix_reference_by_estimate=matrix.tolist(),
        exact=int((err==0).sum()),adjacent=int((err==1).sum()),nonadjacent=int((err>=2).sum()),
        stable=int(stable.sum()),stable_exact=int((stable&(err==0)).sum()),
        stable_nonadjacent=int((stable&(err>=2)).sum()),abstentions=int((~stable).sum()),
        raw_boundary=sum(r['boundary'] for r in o),raw_closed=sum(abs(r['rawResidual'])<2 for r in o),
        processed_closed=sum(abs(r['pointResidual'])<2 for r in o),
        raw_residual_mae_pp=float(np.mean([abs(r['rawResidual']) for r in o])),
        processed_residual_mae_pp=float(np.mean([abs(r['pointResidual']) for r in o])))
    best=min((m for m in ['B0','B1','B2'] if baselines[m]['n']==n),key=lambda m:baselines[m]['mae'])
    comparisons={'native_vs_'+best:compare(y,p,fit[best][0])}
    for m in ('A0','A1','A2'):
        for b in (('B0',) if m=='A0' else ('B0','A0')):
            comparisons[m+'_vs_'+b]=compare(y,fit[m][0],fit[b][0])
    print(json.dumps(dict(flow=flow,native=rsum,baselines=baselines,comparisons=comparisons),indent=2,allow_nan=False))

if __name__=='__main__':main()
