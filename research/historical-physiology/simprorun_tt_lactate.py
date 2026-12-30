"""Aggregate-only CAP TT lactate research, frozen protocol; no production imports."""
import argparse, collections, hashlib, json, math, pathlib
import numpy as np
import openpyxl
from scipy.stats import beta

DIST = (1000, 2000, 3000)
MODELS = {'B0': [], 'B1': [0], 'B2': [1], 'B3': [2], 'B4': [0,1],
          'M1': [0,1,3], 'M2': [0,1,4]}
HASHES = {'alldata.xlsx':'6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135',
          'lactate_tt.xlsx':'5bb3a6a128a1bdb2583aa8349906e263fc4692d1aeae04fa177a2c7c26a499e6'}

def read(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=HASHES[path.name]:
        raise ValueError('fixed source checksum mismatch')
    book=openpyxl.load_workbook(path,read_only=True,data_only=True)
    rows=iter(book.active.values); header=[str(v).strip() for v in next(rows)]
    return [dict(zip(header,row)) for row in rows if row[0] is not None]

def unique(rows,key):
    result={}; dup=set()
    for row in rows:
        k=key(row)
        if k in result: dup.add(k)
        result[k]=row
    for k in dup: result.pop(k)
    return result,dup

def dataset(root):
    a=read(root/'alldata.xlsx'); t=read(root/'lactate_tt.xlsx')
    aa,ad=unique(a,lambda r:r['id'])
    tt,td=unique(t,lambda r:(r['id'],int(r['distance'])))
    excludes=collections.Counter(); X=[]; Y=[]; group=[]
    for ident,row in aa.items():
        try:
            s,aer,l,g=map(float,[row['t_100'],row['v_vo2_max'],row['v_mlss'],row['vlamax_abs']])
            if not all(np.isfinite([s,aer,l,g])) or min(s,aer,l,g)<=0 or l>=aer: raise ValueError()
            if row['group'] not in ('sprint','endurance'): raise ValueError()
        except (ValueError,TypeError):
            excludes['invalid_or_missing_input']+=1; continue
        deltas=[]
        for d in DIST:
            r=tt.get((ident,d))
            if r is None: break
            try:
                la=np.array([float(r[k]) for k in ('PRE','0','3','6')])
                if not np.all(np.isfinite(la)) or np.any(la<0) or np.any(la>25): break
            except (ValueError,TypeError): break
            deltas.append(float(max(la[1:])-la[0]))
        if len(deltas)!=3: excludes['missing_duplicate_or_invalid_TT_lactate']+=1; continue
        X.append([100/s,aer,100/s-aer,l,g]); Y.append(deltas); group.append(row['group'])
    meta={'entrants':len(a),'TT_rows':len(t),'duplicate_athlete_ids':len(ad),'duplicate_TT_keys':len(td),
          'n':len(X),'excluded':dict(excludes),'groups':dict(collections.Counter(group))}
    return np.array(X),np.array(Y),np.array(group),meta

def predict(X,y,train,test,cols):
    if not cols:return np.full(len(test),np.median(y[train]))
    xt=X[train][:,cols]; mu=xt.mean(axis=0); sd=xt.std(axis=0)
    if np.any(sd<=0): raise ValueError('rank')
    design=np.column_stack([np.ones(len(train)),(xt-mu)/sd])
    if np.linalg.matrix_rank(design)!=len(cols)+1: raise ValueError('rank')
    coef=np.linalg.lstsq(design,y[train],rcond=None)[0]
    return np.column_stack([np.ones(len(test)),(X[test][:,cols]-mu)/sd])@coef

def fit_fold(X,y,train,test,cols):
    if len(train)<8: return np.full(len(test),np.nan),np.nan
    try:
        p=predict(X,y,train,test,cols)
        error=[]
        for i in train:
            pr=predict(X,y,train[train!=i],np.array([i]),cols)[0]
            error.append(abs(pr-y[i]))
        q=sorted(error)[min(len(error), math.ceil(.8*(len(error)+1)))-1]
        return p,q
    except ValueError:return np.full(len(test),np.nan),np.nan

def eval_models(X,y,groups,mode):
    n=len(y); ids=np.arange(n); out={}
    folds=[np.array([i]) for i in ids] if mode=='athlete' else [ids[groups==g] for g in sorted(set(groups))]
    for m,cols in MODELS.items():
        p=np.full(n,np.nan); q=np.full(n,np.nan)
        for test in folds:
            train=np.setdiff1d(ids,test)
            p[test],q[test]=fit_fold(X,y,train,test,cols)
        out[m]=(p,q)
    return out

def ci(k,n):
    if n==0:return None
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]

def summarize(y,p,q):
    ok=np.isfinite(p)&np.isfinite(q); n=int(ok.sum())
    if not n:return {'n':0,'abstentions':len(y)}
    e=p[ok]-y[ok]; ab=np.abs(e); within=int((ab<=1).sum()); covered=int((ab<=q[ok]).sum())
    return {'n':n,'abstentions':len(y)-n,'mae':float(ab.mean()),'rmse':float(np.sqrt(np.mean(e**2))),
      'bias':float(e.mean()),'max_abs':float(ab.max()),'within':within,'within_ci95':ci(within,n),
      'covered':covered,'coverage_ci95':ci(covered,n),'median_width':float(np.median(2*q[ok]))}

def analyze(X,y,groups):
    o=eval_models(X,y,groups,'athlete')
    summaries={m:summarize(y,*v) for m,v in o.items()}
    baselines=[m for m in o if m.startswith('B') and summaries[m]['n']==len(y)]
    comparisons={}
    if baselines:
        best=min(baselines,key=lambda m:summaries[m]['mae'])
        for m in ('M1','M2'):
            s=summaries[m]
            if s['n']!=len(y):continue
            base=np.abs(o[best][0]-y); cand=np.abs(o[m][0]-y); delta=base-cand
            rng=np.random.default_rng(595); boot=delta[rng.integers(len(y),size=(2000,len(y)))].mean(axis=1)
            gain=float(delta.mean()/base.mean()) if base.mean()>0 else None
            improved=int((delta>0).sum())
            gates={'mae':s['mae']<=1,'gain':gain is not None and gain>=.1,'improved':improved/len(y)>=.7,
                   'within':s['within']/len(y)>=.8,'coverage':s['covered']/len(y)>=.8,
                   'width':s['median_width']<=2,'no_abstention':s['abstentions']==0}
            comparisons[m]={'baseline':best,'gain':gain,'improved':improved,'gain_abs_ci95':np.quantile(boot,[.025,.975]).tolist(),'gates':gates}
    g=eval_models(X,y,groups,'group')
    return {'athlete':summaries,'comparisons':comparisons,
       'group_holdout':{name:{m:summarize(y[groups==name],p[groups==name],q[groups==name])
               for m,(p,q) in g.items()} for name in sorted(set(groups))}}
def main():
    parser=argparse.ArgumentParser();parser.add_argument('root',type=pathlib.Path);args=parser.parse_args()
    X,Y,group,meta=dataset(args.root)
    out={'cohort':meta}
    if len(X)>=16:out['distances']={d:analyze(X,Y[:,i],group) for i,d in enumerate(DIST)}
    else:out['status']='insufficient complete athletes'
    print(json.dumps(out,indent=2,allow_nan=False))
if __name__=='__main__':main()
