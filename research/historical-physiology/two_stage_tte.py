"""Research only. Aggregate-only output. Inputs are official versioned supplements."""
import argparse, hashlib, json, math, re, subprocess
from pathlib import Path
import numpy as np
from docx import Document

HASH_RUN='abb99b84cc9933c3507db8b4142b1f7bcd8fb9067ef66f2d7a73f5feeb15cf98'
HASH_BIKE='c49656663baf54b2444396295c8bc18532332defc0107f9d257fa60517743c48'
def verify(p,h):
    if hashlib.sha256(Path(p).read_bytes()).hexdigest()!=h:
        raise ValueError('source hash mismatch')

def num(s):
    try:
        v=float(s.strip().replace(',','.'))
        return v if np.isfinite(v) else None
    except (ValueError,AttributeError):
        return None

def insert(d,k,v):
    if k in d: raise ValueError('duplicate ID')
    d[k]=v

def table(d,i,headers,indices):
    t=d.tables[i]; actual=[c.text.strip() for c in t.rows[0].cells]
    for j,h in headers.items():
        if not ' '.join(actual[j].split()).startswith(' '.join(h.split())): raise ValueError('unexpected DOCX schema')
    out={}
    for r in t.rows[1:]:
        c=[x.text.strip() for x in r.cells]
        if re.fullmatch(r'\d+',c[0]):
            insert(out,int(c[0]),[num(c[j]) for j in indices])
    return out

def load_run(p):
    verify(p,HASH_RUN)
    d=Document(p)
    g=table(d,3,{1:'IAT',2:'Vmax',3:'VO2peak'},[1,2,3])
    h=table(d,11,{1:'HR 5 min',5:'HR 25 min'},[1,5])
    l=table(d,10,{3:'BLa \n5 min',7:'BLa \n25 min'},[3,7])
    t=table(d,12,{1:'TTE'},[1])
    return assemble(g,h,l,t,18)

def pdf_rows(page,headers,indices,centers=None):
    if not all(s in page for s in headers): raise ValueError('unexpected PDF page')
    d={}
    for line in page.splitlines():
        if not re.match(r'^\s*\d+\s+',line): continue
        tokens=list(re.finditer(r'\S+',line)); k=int(tokens[0].group())
        if centers is None:
            if len(tokens)!=12: raise ValueError('unexpected PDF row width')
            values=[num(tokens[j].group()) for j in indices]
        else:
            values=[]
            for c in centers:
                candidates=[m for m in tokens[1:] if abs((m.start()+m.end())/2-c)<=5]
                if len(candidates)>1: raise ValueError('ambiguous PDF column')
                values.append(num(candidates[0].group()) if candidates else None)
        insert(d,k,values)
    return d

def load_bike(p):
    verify(p,HASH_BIKE)
    pages=subprocess.check_output(['pdftotext','-layout',str(p),'-'],text=True).split('\f')
    if len(pages)<17: raise ValueError('unexpected PDF pages')
    g=pdf_rows(pages[3],['incremental exercise test (placebo)','P max','VO2peak','IAT'],[10,3,6])
    t=pdf_rows(pages[9],['constant load test (placebo)','110% IAT','TTE'],[8])
    h=pdf_rows(pages[10],['constant load test (placebo)','HR 5 min','HR 25 min'],None,[27.5,73.5])
    l=pdf_rows(pages[11],['constant load test (placebo)','Lac 5 min','Lac 25 min'],None,[21.5,74.5])
    return assemble(g,h,l,t,21)

def assemble(g,h,l,t,expected):
    if not (set(g)==set(h)==set(l)==set(t)) or len(g)!=expected:
        raise ValueError('unexpected source IDs or table count')
    a=[]; reason={'missing':0,'bounds':0}; early={}
    for k in sorted(g):
        vals=g[k]+h[k]+l[k]+t[k]
        if any(v is None for v in vals):
            reason['missing']+=1; continue
        iat,mx,v,h5,h25,l5,l25,y=vals
        if not (mx>0 and 0<iat/mx<1 and 15<=v<=100 and 40<=h5<=230 and 40<=h25<=230
                and 0<=l5<=30 and 0<=l25<=30 and 25<y<=120):
            reason['bounds']+=1; continue
        a.append([iat/mx,v,h25/h5-1,l25-l5,y])
    return np.array(a),{'source_rows':len(g),'complete':len(a),'excluded':reason}

def fit(x,y,xt):
    if x.shape[1]==0: return float(y.mean())
    mu=x.mean(axis=0); sd=x.std(axis=0)
    if np.any(sd<=0): raise ValueError('constant train predictor')
    a=np.column_stack([np.ones(len(x)),(x-mu)/sd])
    b,_,rank,_=np.linalg.lstsq(a,y,rcond=None)
    if rank!=a.shape[1]: raise ValueError('rank deficient')
    return float(np.r_[1,(xt-mu)/sd]@b)

def radius(errors):
    a=np.sort(np.abs(errors)); k=math.ceil(.9*(len(a)+1))
    if k>len(a): raise ValueError('calibration too small')
    return a[k-1]

def nested(x,y):
    idx=np.arange(len(y)); p=[]; r=[]
    for i in idx:
        tr=idx[idx!=i]; p.append(fit(x[tr],y[tr],x[i]))
        res=[]
        for j in tr:
            it=tr[tr!=j]
            res.append(fit(x[it],y[it],x[j])-y[j])
        r.append(radius(res))
    return np.array(p),np.array(r)

def wilson(k,n):
    z=1.959963984540054; q=k/n; den=1+z*z/n
    c=(q+z*z/(2*n))/den; h=z*math.sqrt(q*(1-q)/n+z*z/(4*n*n))/den
    return [c-h,c+h]

def stats(p,y,r):
    e=p-y; a=abs(e); n=len(y); bias=e.mean(); sd=e.std(ddof=1)
    k=int(sum(a<=5)); c=int(sum(a<=r))
    return dict(mae=a.mean(),rmse=np.sqrt(np.mean(e**2)),bias=bias,
                loa=[bias-1.96*sd,bias+1.96*sd],within5=k,within5_ci=wilson(k,n),
                covered=c,coverage_ci=wilson(c,n),median_width=np.median(2*r))

def contrast(p,b,y,m,baseline,extra=None):
    d=np.abs(b-y)-np.abs(p-y); gain=d.mean(); rel=gain/baseline['mae'] if baseline['mae'] else 0
    rng=np.random.default_rng(20261220)
    ci=np.quantile(d[rng.integers(0,len(d),size=(10000,len(d)))].mean(axis=1),[.025,.975])
    gates=dict(n=len(y)>=15,mae=m['mae']<=3,tolerance=m['within5']/len(y)>=.8,
          coverage=m['covered']/len(y)>=.9,width=m['median_width']<=15,
          absolute_gain=gain>=1,relative_gain=rel>=.1,positive_lower=ci[0]>0)
    if extra is not None:gates['not_worse_than_B']=m['mae']<=extra['mae']
    return dict(gain=gain,relative_gain=rel,gain_ci=ci.tolist(),gates=gates,failed=sum(not bool(v) for v in gates.values()))

def run(arr,meta):
    if len(arr)<15: return meta
    y=arr[:,-1]; x=arr[:,:4]
    meta['target_mean_minutes']=y.mean()
    meta['target_at_most_30_count']=int(sum(y<=30))
    pred={}; models={}
    for name,k in [('N',0),('B',2),('H',3),('L',4)]:
        p,r=nested(x[:,:k],y); pred[name]=p; models[name]=stats(p,y,r)
    meta['models']=models
    meta['contrasts']={}
    for a,b in [('B','N'),('H','B'),('L','H')]:
        meta['contrasts'][a+'_'+b]=contrast(pred[a],pred[b],y,models[a],models[b],
                                            models['B'] if a=='L' else None)
    return meta

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('freis_docx'); ap.add_argument('egger_pdf')
    z=ap.parse_args()
    # verify both files before parsing either
    verify(z.freis_docx,HASH_RUN); verify(z.egger_pdf,HASH_BIKE)
    data={'run':run(*load_run(z.freis_docx)),'bike':run(*load_bike(z.egger_pdf))}
    print(json.dumps(data,sort_keys=True,allow_nan=False,default=lambda v:v.item(),indent=2))
