"""Research only: frozen selective ordinal comparison; aggregate output exclusively."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np

READER = 'ce84ee9661bb58207ed4cc77ea996cf4e0c17f72'
def verify_reader():
    p = Path(__file__).with_name('simprorun_native_raw_sprint.py')
    b = p.read_bytes()
    if hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest() != READER:
        raise ValueError('frozen reader mismatch')

def policies(out, model, i, j):
    p, lo, hi = (np.array([z[model][k] for z in out]) for k in ('point','low','high'))
    s = np.array([-1 if z[model]['stable'] is None else z[model]['stable'] for z in out])
    if not (np.all(np.isfinite([p,lo,hi])) and np.all(lo<=p) and np.all(p<=hi)
            and np.all(np.isin(s,[-1,0,1,2,3,4]))):
        raise ValueError('invalid native bounds or categories')
    return {
        'point': np.sign(p[i]-p[j]),
        'disjoint': np.where(lo[i]>hi[j],1,np.where(lo[j]>hi[i],-1,0)),
        'stable_class': np.where((s[i]>=0)&(s[j]>=0),np.sign(s[i]-s[j]),0)
    }

def fraction(a,b):
    return float(a/b) if b else None

def interval(w, num, den):
    a=w @ num.astype(float); b=w @ den.astype(float); ok=b>0
    return {'ci95':np.quantile(a[ok]/b[ok],[.025,.975]).tolist() if ok.any() else None,
            'valid_replicates':int(ok.sum())}

def count_athletes(mask,i,j):
    return int(len(np.unique(np.r_[i[mask],j[mask]])))

def assess(ref, pred, base, i, j, w, n):
    comparable=ref!=0
    selected=comparable & (pred!=0)
    correct=selected & (pred==ref)
    wrong=selected & (pred!=ref)
    abstain=comparable & (pred==0)
    shared=selected & (base!=0)
    b_wrong=shared & (base!=ref)
    c_wrong=shared & (pred!=ref)
    nc,ns,nw,na,nb = (int(x.sum()) for x in (comparable,selected,wrong,abstain,shared))
    ncon=int(correct.sum()); persons=count_athletes(selected,i,j)
    result={'pairs':len(ref),'reference_ties':int((~comparable).sum()),
            'reference_ties_pronounced':int(((~comparable)&(pred!=0)).sum()),
            'comparable':nc,'pronounced':ns,'concordant':ncon,'inversions':nw,
            'abstentions':na,'contributing_athletes':persons,
            'baseline_shared':nb,'baseline_abstentions_on_selected':ns-nb}
    if persons>=5:
        result.update(coverage=fraction(ns,nc),overall_agreement=fraction(ncon,nc),
                      conditional_agreement=fraction(ncon,ns),
                      coverage_bootstrap=interval(w,selected,comparable),
                      agreement_bootstrap=interval(w,correct,selected))
        totals=np.bincount(np.r_[i[selected],j[selected]],minlength=n)
        errors=np.bincount(np.r_[i[wrong],j[wrong]],minlength=n)
        rates=errors[totals>0]/totals[totals>0]
        result['athlete_inversion_fraction']={'median':float(np.median(rates)),
            'max':float(max(rates)),'without_comparison':int((totals==0).sum())}
    else:
        result['rates_suppressed']='fewer than five contributing athletes'
    gain=None; ci=None
    if count_athletes(shared,i,j)>=5:
        # Comparison is restricted to the same comparable/proclaimed pairs.
        # If B abstains on any selected pair the equal-coverage gate cannot pass.
        m0,m1=int(b_wrong.sum()),int(c_wrong.sum())
        gain=fraction(m0-m1,m0)
        ci=interval(w,b_wrong.astype(int)-c_wrong.astype(int),shared)
        result['paired_baseline']={'baseline_inversions':m0,'candidate_inversions':m1,
             'absolute_gain':fraction(m0-m1,nb),'relative_gain':gain,'bootstrap':ci}
    result['exploratory_gates']={
        'overall_agreement':bool(nc and ncon/nc>=.8),
        'abstention':bool(nc and na/nc<=.2),
        'conditional_agreement':bool(persons>=5 and ns and ncon/ns>=.8),
        'relative_gain_equal_coverage':bool(ns and ns==nb and gain is not None and gain>=.1),
        'absolute_gain_ci_lower_positive':bool(ns and ns==nb and ci and ci['ci95'] and ci['ci95'][0]>0)}
    return result

def selftest():
    def z(p,l,h,s):
        return {'P1':{'point':p,'low':l,'high':h,'stable':s}}
    data=[z(.2,.1,.3,0),z(.4,.3,.5,1),z(.7,.6,.8,None),z(.4,.35,.45,1)]
    i,j=np.triu_indices(4,1)
    p=policies(data,'P1',i,j)
    assert p['point'].tolist()==[-1,-1,-1,-1,0,1]
    assert p['disjoint'].tolist()==[0,-1,-1,-1,0,1]  # touching bounds abstain
    assert p['stable_class'].tolist()==[-1,0,-1,0,0,0]
    i,j=np.triu_indices(5,1)
    w=np.ones((2,len(i)))
    ref=np.array([1,-1,0,1,-1,1,-1,1,-1,1])
    pred=np.array([1,1,1,0,-1,1,-1,1,-1,1])
    base=np.array([-1,-1,1,1,1,1,-1,1,-1,1])
    a=assess(ref,pred,base,i,j,w,5)
    assert (a['concordant'],a['inversions'],a['abstentions'],a['reference_ties'])==(7,1,1,1)
    assert a['paired_baseline']['baseline_inversions']==2
    assert a['paired_baseline']['candidate_inversions']==1
    assert a['paired_baseline']['relative_gain']==.5
    e=assess(ref,np.zeros(len(i)),base,i,j,w,5)
    assert e['pronounced']==0 and 'conditional_agreement' not in e
    assert not any(e['exploratory_gates'].values())
    print('selftest passed: point ties, bounds touching/overlap, category stability, inversion, abstention, comparator and masking')

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('data',type=Path,nargs='?')
    parser.add_argument('native',type=Path,nargs='?')
    parser.add_argument('--selftest',action='store_true')
    args=parser.parse_args()
    if args.selftest:
        selftest(); return
    if args.data is None or args.native is None:parser.error('data and native paths required')
    verify_reader()
    from simprorun_native_raw_sprint import dataset, call_native
    rows,meta=dataset(args.data)
    if len(rows)!=25 or meta['groups']!={'endurance':19,'sprint':6}:
        raise ValueError('frozen cohort mismatch')
    out=call_native(rows,args.native)
    n=len(rows); i,j=np.triu_indices(n,1)
    rng=np.random.default_rng(595)
    counts=rng.multinomial(n,np.full(n,1/n),size=2000)
    weights=counts[:,i]*counts[:,j]
    R=np.array([1-r['l']/r['a'] for r in rows])
    B=np.sign(R[i]-R[j])
    result={'cohort':meta,'bootstrap':{'seed':595,'replicates':2000,'unit':'athlete'},'targets':{}}
    for key in ('y','g'):
        y=np.array([r[key] for r in rows])
        ref=np.sign(y[i]-y[j])
        summary={'baseline_all':assess(ref,B,B,i,j,weights,n),'native':{}}
        for m in ('P1','P2'):
            summary['native'][m]={k:assess(ref,p,B,i,j,weights,n) for k,p in policies(out,m,i,j).items()}
        result['targets'][key]=summary
    print(json.dumps(result,indent=2,allow_nan=False))

if __name__=='__main__':main()
