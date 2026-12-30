"""Research only. Aggregate outputs; no participant keys, rows or individual predictions."""
import argparse, collections, hashlib, json, math, subprocess
from pathlib import Path
import numpy as np
import openpyxl

HASHES = {'alldata.xlsx':'6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135',
 'dict.pdf':'8cd80b1b668d892ae405037e4a7a9c9d80a19221f782cf463d77e285668d2eab',
 'spr.xlsx':'825b602cb255aca8c9248173b194b2de99a47b626873d6e58c1a1a6ac254bdb4'}
ADAPTER='22fb3b715456b1a1ed510278b39d2da38314d295'
LAB=['id','group','v_vo2_max','v_mlss','re_mlss','vo2_max_rel','vo2_mlss_per','vlamax_abs']
SPR=['id','R',*[str(i) for i in range(11)]]
MODELS={'B0':[],'B1':[1],'B2':[0,1],'B3':[0,1,2],'B4':[0,1,2,3,4],
        'M1':[0,1,5],'M2':[0,1,2,6],'M3':[0,1,2,3,4,6],'C1':[5],'C2':[6]}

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
    ls=read(root/'alldata.xlsx',LAB); ss=read(root/'spr.xlsx',SPR)
    if len(ls)!=29 or len(ss)!=28:raise ValueError('unexpected source row count')
    l,ld=unique(ls);s,sd=unique(ss);ex=collections.Counter();out=[]
    for key,r in l.items():
        z=s.get(key)
        if z is None:ex['missing_or_ambiguous_sprint_key']+=1;continue
        try:
            a,b,e,v,f,g=[float(r[k]) for k in LAB[2:]]
            if not np.all(np.isfinite([a,b,e,v,f,g])) or not (0<b<a and min(e,v,g)>0 and 0<f<=1) or r['group'] not in ('sprint','endurance'):
                raise ValueError()
        except (ValueError,TypeError):
            ex['invalid_anchor_or_group']+=1;continue
        try:
            la=np.array([float(z[k]) for k in SPR[1:]])
            if not np.all(np.isfinite(la)) or np.any(la<0) or np.any(la>25):raise ValueError()
        except (ValueError,TypeError):
            ex['missing_or_invalid_pre_or_post']+=1;continue
        out.append(dict(a=a,l=b,e=e,v=v,f=f,g=g,y=float(max(la[1:])-la[0]),group=r['group']))
    return out,dict(entrants=len(ls),sprint_rows=len(ss),duplicate_lab_keys=ld,duplicate_sprint_keys=sd,
        unmatched_sprint_keys=len(set(s)-set(l)),complete=len(out),exclusions=dict(ex),
        groups=dict(collections.Counter(r['group'] for r in out)))

def call_native(rows,native):
    path=Path(__file__).with_name('simprorunNativeCapAdapter.mjs'); b=path.read_bytes()
    if hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()!=ADAPTER:
        raise ValueError('frozen adapter mismatch')
    p=subprocess.run(['node',str(path),str(native)],input=json.dumps([{k:r[k] for k in ('a','l','e')} for r in rows],allow_nan=False),text=True,capture_output=True)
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

def summary(y,p,q,suppress=False):
    ok=np.isfinite(p)&np.isfinite(q);n=int(ok.sum())
    counts={'n':n,'abstentions':len(y)-n}
    if not n or (suppress and n<5):return counts
    e=p[ok]-y[ok];ab=abs(e);w=int((ab<=1).sum());c=int((ab<=q[ok]).sum())
    return dict(**counts,mae=float(ab.mean()),rmse=float(np.sqrt(np.mean(e**2))),
        bias=float(e.mean()),max_abs=float(ab.max()),within=w,within_ci95=wilson(w,n),
        covered=c,coverage_ci95=wilson(c,n),median_width=float(np.median(2*q[ok])))

def compare(y,o,s,m,b):
    if s[m]['n']!=len(y) or s[b]['n']!=len(y):return {'status':'no_complete_comparison'}
    base=abs(o[b][0]-y);cand=abs(o[m][0]-y);d=base-cand
    rng=np.random.default_rng(595);boot=d[rng.integers(len(y),size=(2000,len(y)))].mean(axis=1)
    gain=float(d.mean()/base.mean()) if base.mean()>0 else None;i=int((d>0).sum());k=s[m]
    return dict(gain=gain,improved=i,improved_ci95=wilson(i,len(y)),gain_abs_ci95=np.quantile(boot,[.025,.975]).tolist(),
        gates={'mae':k['mae']<=1,'gain':gain is not None and gain>=.1,'improved':i/len(y)>=.7,
               'within':k['within']/len(y)>=.8,'coverage':k['covered']/len(y)>=.8,'width':k['median_width']<=2,'no_abstention':k['abstentions']==0})

def ordering(y,g):
    con=dis=ties_y=ties_g=ties_both=0
    for i in range(len(y)):
        for j in range(i):
            a=np.sign(y[i]-y[j]);b=np.sign(g[i]-g[j])
            if not a and not b:ties_both+=1
            elif not a:ties_y+=1
            elif not b:ties_g+=1
            elif a==b:con+=1
            else:dis+=1
    return dict(concordant=con,discordant=dis,tie_delta_only=ties_y,tie_rate_only=ties_g,tie_both=ties_both)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('data',type=Path);parser.add_argument('native',type=Path);args=parser.parse_args()
    rows,meta=dataset(args.data); result={'cohort':meta}
    if len(rows)<16:
        result['status']='insufficient complete athletes before fit'
    else:
        n=len(rows);out=call_native(rows,args.native)
        X=np.array([[r['a'],r['l']/r['a'],r['e'],r['v'],r['f'],z['P1']['point'],z['P2']['point']] for r,z in zip(rows,out)])
        y=np.array([r['y'] for r in rows]);groups=np.array([r['group'] for r in rows]);ids=np.arange(n)
        o=evaluate(X,y,[np.array([j]) for j in ids]);s={m:summary(y,*v) for m,v in o.items()}
        best=min((m for m in o if m.startswith('B') and s[m]['n']==n),key=lambda m:s[m]['mae'],default=None)
        cmp={m:{b:compare(y,o,s,m,b) for b in dict.fromkeys([ref]+([best] if best else []))}
             for m,ref in [('M1','B2'),('M2','B3'),('M3','B4')]}
        cmp['B4_gas_ablation']={'B3':compare(y,o,s,'B4','B3')}
        h=evaluate(X,y,[ids[groups==g] for g in sorted(set(groups))])
        result.update(athlete=s,best_complete_baseline=best,comparisons=cmp,
          group_holdout={g:{m:summary(y[groups==g],p[groups==g],q[groups==g],True) for m,(p,q) in h.items()} for g in sorted(set(groups))},
          native_disposition={k:{'determined':sum(r[k]['stable'] is not None for r in out),
             'indeterminate':sum(r[k]['stable'] is None for r in out),
             'center_distribution':np.bincount([r[k]['center'] for r in out],minlength=5).tolist()}
             for k in ('P1','P2')},model_C_active=sum(r['P2']['modelC'] for r in out),
          raw_delta_vs_rate_order=ordering(y,np.array([r['g'] for r in rows])))
    print(json.dumps(result,indent=2,allow_nan=False))
if __name__=='__main__':main()
