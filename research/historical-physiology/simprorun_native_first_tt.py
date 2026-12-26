"""Research only. Aggregate outputs; never exports participant IDs, rows or per-person predictions."""
import argparse, collections, hashlib, json, math, pathlib, subprocess
import numpy as np
import openpyxl
from scipy.stats import beta

HASHES = {
 'alldata.xlsx':'6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135',
 'lactate_tt.xlsx':'5bb3a6a128a1bdb2583aa8349906e263fc4692d1aeae04fa177a2c7c26a499e6',
 'tt_order.xlsx':'d382901d356760bdb3f5eb2767063c2bbf4a5b9d938a2373794cdb865e5d7e85'}
ADAPTERS = {'simprorunNativeCapAdapter.mjs': '22fb3b715456b1a1ed510278b39d2da38314d295',
            'simprorunNativeRecordsAdapter.mjs': '734b23ffbc39d8d834cf5edae7c2a80ee2353044'}
DIST = ('1000','2000','3000')
def read(path, columns):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=HASHES[path.name]:
        raise ValueError('fixed source checksum mismatch')
    book=openpyxl.load_workbook(path,read_only=True,data_only=True)
    if len(book.sheetnames)!=1: raise ValueError('unexpected workbook structure')
    it=iter(book.active.values); header=[str(x).strip() for x in next(it)]
    if not set(columns)<=set(header) or any(header.count(k)!=1 for k in columns):
        raise ValueError('unexpected columns')
    ix=[header.index(k) for k in columns]
    rows=[{k:row[i] if i<len(row) else None for k,i in zip(columns,ix)}
          for row in it if row[header.index('id')] is not None]
    book.close()
    return rows

def unique(rows,key):
    result={}; dup=set()
    for row in rows:
        try:k=key(row)
        except (ValueError,TypeError):continue
        if k in result:dup.add(k)
        result[k]=row
    for k in dup:result.pop(k)
    return result,dup

def permutation(row):
    if row is None:return None
    try:
        pos=[float(row[d]) for d in DIST]
        if sorted(pos)!=[1.,2.,3.]:return None
        return tuple(int(DIST[i]) for i in sorted(range(3),key=lambda j:pos[j]))
    except (ValueError,TypeError):return None

def lab(row):
    try:
        a,l,e,t=map(float,[row[k] for k in ('v_vo2_max','v_mlss','re_mlss','t_100')])
        if not (all(np.isfinite([a,l,e,t])) and min(a,l,e,t)>0 and l<a and row['group'] in ('sprint','endurance')):
            return None
        return a,l,e,100/t
    except (ValueError,TypeError):return None

def response(row):
    if row is None:return None
    try:
        z=np.array([float(row[k]) for k in ('PRE','0','3','6')])
        if not np.all(np.isfinite(z)) or np.any(z<0) or np.any(z>25):return None
        return float(max(z[1:])-z[0])
    except (ValueError,TypeError):return None

def dataset(root):
    a=read(root/'alldata.xlsx',['id','group','v_vo2_max','v_mlss','re_mlss','t_100','t_1000'])
    t=read(root/'lactate_tt.xlsx',['id','distance','PRE','0','3','6'])
    o=read(root/'tt_order.xlsx',['id',*DIST])
    aa,ad=unique(a,lambda r:r['id']); tt,td=unique(t,lambda r:(r['id'],int(r['distance'])))
    oo,od=unique(o,lambda r:r['id'])
    first=[]; later=[]; ex1=collections.Counter(); ex2=collections.Counter(); ordcounts=collections.Counter()
    for ident,row in aa.items():
        order=permutation(oo.get(ident))
        if order is None:
            ex1['missing_duplicate_or_invalid_order']+=1;ex2['missing_duplicate_or_invalid_order']+=1;continue
        ordcounts[str(order[0])]+=1
        inputs=lab(row); d=order[0]
        if inputs is None:ex1['invalid_lab']+=1
        else:
            y=response(tt.get((ident,d)))
            if y is None:ex1['invalid_first_TT_lactate']+=1
            else:
                av,l,e,s=inputs;first.append(dict(a=av,l=l,e=e,s=s,y=y,d=d,group=row['group']))
        if order[-1]==1000:
            ex2['1km_last']+=1;continue
        if inputs is None:
            ex2['invalid_lab']+=1;continue
        av,l,e,s=inputs;d=order[order.index(1000)+1]
        try:
            t1=float(row['t_1000'])
            if not np.isfinite(t1) or t1<=0 or not all(1<=v<=10 for v in (av,l,1000/t1)):
                raise ValueError()
        except (TypeError,ValueError):
            ex2['invalid_1km_record']+=1;continue
        y=response(tt.get((ident,d)))
        if y is None:ex2['invalid_subsequent_TT_lactate']+=1;continue
        later.append(dict(a=av,l=l,e=e,s=s,t=t1,y=y,d=d,group=row['group']))
    def desc(rows,exclude):
        return {'n':len(rows),'excluded':dict(exclude),'groups':dict(collections.Counter(r['group'] for r in rows)),
            'distances':dict(collections.Counter(str(r['d']) for r in rows))}
    return first,later,{'entrants':len(a),'TT_lactate_rows':len(t),'order_rows':len(o),
       'duplicate_athlete_ids':len(ad),'duplicate_TT_keys':len(td),'duplicate_order_ids':len(od),
       'valid_order':sum(ordcounts.values()),'first_position_distribution':dict(ordcounts),
       'first':desc(first,ex1),'record_then_TT':desc(later,ex2)}

def call_native(adapter_dir,native,filename,rows,keys):
    path=adapter_dir/filename; b=path.read_bytes()
    if hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()!=ADAPTERS[filename]:
        raise ValueError('frozen adapter blob mismatch')
    inp=json.dumps([{k:r[k] for k in keys} for r in rows],allow_nan=False)
    p=subprocess.run(['node',str(path),str(native)],input=inp,text=True,capture_output=True,check=False)
    if p.returncode:raise ValueError('native adapter rejected input or source, no evaluation')
    out=json.loads(p.stdout)
    if len(out)!=len(rows):raise ValueError('native row count mismatch')
    return out

def predict(X,y,train,test,cols):
    if not cols:return np.full(len(test),np.median(y[train]))
    xt=X[train][:,cols]; mu=xt.mean(axis=0);sd=xt.std(axis=0)
    if np.any(sd<=0): raise ValueError('rank')
    design=np.column_stack([np.ones(len(train)),(xt-mu)/sd])
    if np.linalg.matrix_rank(design)!=len(cols)+1:raise ValueError('rank')
    coef=np.linalg.lstsq(design,y[train],rcond=None)[0]
    return np.column_stack([np.ones(len(test)),(X[test][:,cols]-mu)/sd])@coef

def fit_fold(X,y,train,test,cols):
    if len(train)<8:return np.full(len(test),np.nan),np.nan
    try:
        p=predict(X,y,train,test,cols)
        errors=[abs(predict(X,y,train[train!=i],np.array([i]),cols)[0]-y[i]) for i in train]
        q=sorted(errors)[min(len(errors),math.ceil(.8*(len(errors)+1)))-1]
        return p,q
    except (ValueError,np.linalg.LinAlgError):return np.full(len(test),np.nan),np.nan

def eval_models(X,y,groups,models,mode):
    n=len(y); ids=np.arange(n); out={}
    folds=[np.array([i]) for i in ids] if mode=='athlete' else [ids[groups==g] for g in sorted(set(groups))]
    for m,cols in models.items():
        p=np.full(n,np.nan);q=np.full(n,np.nan)
        for test in folds:
            train=np.setdiff1d(ids,test)
            p[test],q[test]=fit_fold(X,y,train,test,cols)
        out[m]=(p,q)
    return out

def ci(k,n):
    if n==0:return None
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]

def summarize(y,p,q,suppress=False):
    ok=np.isfinite(p)&np.isfinite(q);n=int(ok.sum())
    counts={'n':n,'abstentions':len(y)-n}
    if not n or (suppress and n<5):return counts
    e=p[ok]-y[ok];ab=np.abs(e);within=int((ab<=1).sum());covered=int((ab<=q[ok]).sum())
    return {**counts,'mae':float(ab.mean()),'rmse':float(np.sqrt(np.mean(e**2))),
      'bias':float(e.mean()),'max_abs':float(ab.max()),'within':within,'within_ci95':ci(within,n),
      'covered':covered,'coverage_ci95':ci(covered,n),'median_width':float(np.median(2*q[ok]))}

def analyze(X,y,groups,dist,models,pairs):
    o=eval_models(X,y,groups,models,'athlete')
    summaries={m:summarize(y,*v) for m,v in o.items()}
    baselines=[m for m in o if m.startswith('B') and summaries[m]['n']==len(y)]
    comparisons={}
    if baselines:
        best=min(baselines,key=lambda m:summaries[m]['mae'])
        for m,ablation in pairs.items():
            comparisons[m]={}
            for ref in dict.fromkeys([ablation,best]):
                s=summaries[m]
                if s['n']!=len(y) or summaries[ref]['n']!=len(y):
                    comparisons[m][ref]={'status':'no_complete_comparison'};continue
                base=np.abs(o[ref][0]-y);cand=np.abs(o[m][0]-y);delta=base-cand
                rng=np.random.default_rng(595);boot=delta[rng.integers(len(y),size=(2000,len(y)))].mean(axis=1)
                gain=float(delta.mean()/base.mean()) if base.mean()>0 else None;improved=int((delta>0).sum())
                gates={'mae':s['mae']<=1,'gain':gain is not None and gain>=.1,'improved':improved/len(y)>=.7,
                    'within':s['within']/len(y)>=.8,'coverage':s['covered']/len(y)>=.8,
                    'width':s['median_width']<=2,'no_abstention':s['abstentions']==0}
                comparisons[m][ref]={'gain':gain,'improved':improved,'gain_abs_ci95':np.quantile(boot,[.025,.975]).tolist(),'gates':gates}
    else:best=None
    g=eval_models(X,y,groups,models,'group')
    return {'athlete':summaries,'best_complete_baseline':best,'comparisons':comparisons,
        'by_distance':{str(d):{m:summarize(y[dist==d],p[dist==d],q[dist==d],True)
                    for m,(p,q) in o.items()} for d in sorted(set(dist))},
        'group_holdout':{name:{m:summarize(y[groups==name],p[groups==name],q[groups==name],True)
                    for m,(p,q) in g.items()} for name in sorted(set(groups))}}

def native_disposition(out,names):
    return {k:{'determined':sum(r[k]['stable'] is not None for r in out),
          'indeterminate':sum(r[k]['stable'] is None for r in out)} for k in names}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('data',type=pathlib.Path);parser.add_argument('native',type=pathlib.Path)
    args=parser.parse_args();adapter_dir=pathlib.Path(__file__).resolve().parent
    first,later,meta=dataset(args.data);out={'cohort':meta}
    if len(first)>=16:
        rows=call_native(adapter_dir,args.native,'simprorunNativeCapAdapter.mjs',first,('a','l','e'))
        # columns: D2,D3,A,R,E,S,G1,G2
        X=np.array([[int(r['d']==2000),int(r['d']==3000),r['a'],r['l']/r['a'],r['e'],r['s'],n['P1']['point'],n['P2']['point']] for r,n in zip(first,rows)])
        models={'B0':[],'B1':[0,1],'B2':[0,1,2,3],'B3':[0,1,2,3,4],'B4':[0,1,5,2],
          'M1':[0,1,2,3,6],'M2':[0,1,2,3,4,7],'C1':[0,1,6],'C2':[0,1,7]}
        out['first']=analyze(X,np.array([r['y'] for r in first]),np.array([r['group'] for r in first]),
          np.array([r['d'] for r in first]),models,{'M1':'B2','M2':'B3'})
        out['first']['native_disposition']=native_disposition(rows,('P1','P2'))
        out['first']['model_C_active']=sum(r['P2']['modelC'] for r in rows)
    else:out['first']={'status':'insufficient complete athletes before fit'}
    if len(later)>=16:
        rows=call_native(adapter_dir,args.native,'simprorunNativeRecordsAdapter.mjs',later,('a','l','t'))
        # columns: D3,A,R,J,P0,P1
        X=np.array([[int(r['d']==3000),r['a'],r['l']/r['a'],(1000/r['t']-r['a'])/r['a'],n['P0']['point'],n['P1']['point']] for r,n in zip(later,rows)])
        models={'B0':[],'B1':[0],'B2':[0,1,2],'B3':[0,1,2,3],
                'M3':[0,1,2,3,5],'C3':[0,1,2,3,4],'C4':[0,5]}
        out['record_then_TT']=analyze(X,np.array([r['y'] for r in later]),np.array([r['group'] for r in later]),
          np.array([r['d'] for r in later]),models,{'M3':'B3'})
        out['record_then_TT']['native_disposition']=native_disposition(rows,('P0','P1','P2'))
        out['record_then_TT']['unified_preempts_records']=sum(r['unifiedFirst'] for r in rows)
    else:out['record_then_TT']={'status':'insufficient complete athletes before fit'}
    print(json.dumps(out,indent=2,allow_nan=False))
if __name__=='__main__':main()
