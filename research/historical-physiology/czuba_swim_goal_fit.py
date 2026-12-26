"""Research-only, no per-person output. See frozen protocol deb16ae."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path
import numpy as np
from scipy import stats

FILES = {
    's002.pdf': ('f0e8d7b6267ed844f0fce6ed32a7091ed94242f43712fee973426a21cdbe2528', 4),
    's005.pdf': ('f51d478566e31500ef3f6807eebd15c172dc4005e22036b654321dadb48b071c', 14),
    's006.pdf': ('7d5e81cffb36dfd079cac5de1f21e9a2295dc45b43868ae5ee32324040779c51', 8),
}

def fail(code):
    raise SystemExit(code)

def extract(directory, name, page, count):
    path = directory / name
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != FILES[name][0]:
        fail('source_hash_mismatch:' + name)
    text = subprocess.check_output(['pdftotext','-f',str(page),'-l',str(page),'-layout',str(path),'-'], text=True)
    metadata = text.splitlines()[:4]
    if 'Group' not in metadata[0] or 'Subject' not in metadata[0]:
        fail('source_schema_mismatch:' + name)
    if name == 's002.pdf' and not all(s in metadata[0] for s in ('100m S1','100m S2','200m S1','200m S2')):
        fail('source_schema_mismatch_swim')
    if name == 's005.pdf' and not all(s in metadata[0] for s in ('WRmax','VO2max','RERmax')):
        fail('source_schema_mismatch_gxt')
    if name == 's006.pdf' and (('Ppeak I S1' not in metadata[0]) if page == 1 else ('Delta LA' not in metadata[0])):
        fail('source_schema_mismatch_wingate')
    rows = {}
    for line in text.splitlines():
        p = line.split()
        if not p or p[0] not in ('H','C'):
            continue
        if len(p) != count + 2 or not re.fullmatch(r'\d+', p[1]):
            fail('source_row_shape_mismatch:' + name)
        key = (p[0],int(p[1]))
        if key in rows:
            fail('source_duplicate_key:' + name)
        try:
            rows[key] = [float(v.replace(',','.')) for v in p[2:]]
        except ValueError:
            fail('source_non_numeric:' + name)
    if len(rows) != 15 or sum(k[0]=='H' for k in rows)!=8 or sum(k[0]=='C' for k in rows)!=7:
        fail('source_group_count_mismatch:' + name)
    return rows

def ci(k,n):
    return [0. if k==0 else float(stats.beta.ppf(.025,k,n-k+1)),
            1. if k==n else float(stats.beta.ppf(.975,k+1,n-k))]

def score(y,p,l,u,g):
    e=p-y
    good=np.abs(e)<=.01*y
    cover=(y>=l)&(y<=u)
    return {'n':len(y),'bias_s':float(np.mean(e)),'mae_s':float(np.mean(np.abs(e))),
            'rmse_s':float(np.sqrt(np.mean(e**2))),'max_abs_s':float(np.max(np.abs(e))),
            'mape_pct':float(np.mean(np.abs(e)/y)*100),
            'within_1pct':int(sum(good)),'within_ci95':ci(int(sum(good)),len(y)),
            'covered':int(sum(cover)),'coverage_ci95':ci(int(sum(cover)),len(y)),
            'median_width_pct':float(np.median((u-l)/y)*100),
            'median_width_s':float(np.median(u-l)),
            'group_mae_s':{a:float(np.mean(np.abs(e[g==a]))) for a in ('H','C')}}

def predict(x,y,base):
    n=len(y); out=[]
    for i in range(n):
        train=np.arange(n)!=i
        ntr=sum(train)
        if x is None:
            err=y[train]-base[train]
            center=base[i]+np.mean(err)
            half=stats.t.ppf(.95,ntr-1)*np.std(err,ddof=1)*np.sqrt(1+1/ntr)
            out.append((base[i],center-half,center+half))
        else:
            mu=x[train].mean(axis=0); sd=x[train].std(axis=0)
            if np.any(sd<=0): fail('zero_training_variance')
            a=np.column_stack([np.ones(ntr),(x[train]-mu)/sd])
            b=np.r_[1.,(x[i]-mu)/sd]
            fit,_,rank,_=np.linalg.lstsq(a,y[train],rcond=None)
            p=a.shape[1]; df=ntr-p
            if rank!=p or df<=0: fail('invalid_fit')
            var=float(np.sum((y[train]-a@fit)**2)/df)
            h=float(b@np.linalg.solve(a.T@a,b))
            center=float(b@fit)
            half=stats.t.ppf(.95,df)*np.sqrt(var*(1+h))
            out.append((center,center-half,center+half))
    return np.array(out).T

def main(directory):
    swim=extract(directory,'s002.pdf',1,4)
    ramp=extract(directory,'s005.pdf',1,14)
    wing=extract(directory,'s006.pdf',1,8)
    la=extract(directory,'s006.pdf',2,8)
    if not (set(swim)==set(ramp)==set(wing)==set(la)): fail('source_keys_mismatch')
    keys=sorted(swim)
    g=np.array([k[0] for k in keys])
    a=np.array([swim[k] for k in keys])
    vox=np.array([ramp[k][4] for k in keys])  # relative VO2max S1
    sprint=np.array([wing[k][0] for k in keys])  # Ppeak I S1
    lact=np.array([la[k][0] for k in keys])  # Delta LA S1, after double Wingate
    v=np.column_stack([a,vox,sprint,lact])
    if not np.all(np.isfinite(v)) or not np.all(v>0): fail('ineligible_value')
    # s002 columns 100 S1, 100 S2, 200 S1, 200 S2
    if not np.all((a[:,0]<a[:,2])&(a[:,2]<3*a[:,0])&(a[:,1]<a[:,3])&(a[:,3]<3*a[:,1])):
        fail('ineligible_chrono_consistency')
    changes={}
    for group,expected in [('H',(2.1,1.8)),('C',(1.1,.8))]:
        m=a[g==group].mean(axis=0)
        delta=(100*(m[0]-m[1])/m[0],100*(m[2]-m[3])/m[2])
        changes[group]=[round(float(d),5) for d in delta]
        if max(abs(x-y) for x,y in zip(delta,expected))>.15:
            print(json.dumps({'status':'stopped_before_fit','group_change_pct':changes},sort_keys=True))
            fail('source_published_change_check')
    y=a[:,3]; base=a[:,2]
    models={'B0':None,'B1':a[:,[2]],'M1':a[:,[2,0]],'M2':np.column_stack([a[:,2],a[:,0],vox]),
            'M3':np.column_stack([a[:,2],a[:,0],sprint]),'M4':np.column_stack([a[:,2],a[:,0],lact])}
    result={name:score(y,*predict(x,y,base),g) for name,x in models.items()}
    m=result['M1']; b0=result['B0']; b1=result['B1']
    gates={'gain_vs_B0':m['mae_s']<=.9*b0['mae_s'],'gain_vs_B1':m['mae_s']<=.9*b1['mae_s'],
           'mape':m['mape_pct']<=1,'within':m['within_1pct']/15>=.8,
           'coverage':m['covered']/15>=.8,'width':m['median_width_pct']<=4,
           'no_group_harm':all(m['group_mae_s'][k]<=1.1*b0['group_mae_s'][k] for k in ('H','C'))}
    print(json.dumps({'status':'exploratory_not_admission','n':15,'group_counts':{'H':8,'C':7},
                      'group_change_pct':changes,'models':result,'gates':gates},sort_keys=True,default=lambda v: bool(v)))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('directory',type=Path)
    main(parser.parse_args().directory)
