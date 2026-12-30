"""Research-only Heuberger paired data, step 84, aggregate output.
Input exact licensed Figshare v1 XLSX. No raw rows or IDs leave the process.
"""
import argparse
import collections
import hashlib
import json
import math
from pathlib import Path
import numpy as np
import openpyxl
from scipy.stats import binomtest

SHA = "facf18d328c4f9e76af3d82d25b6c368a4b2788704327a5f06ff81024917a145"
VISITS = ("-14d 00h 00m", "11d 00h 00m")
TT = "-7d 00h 00m"
DELTAS = {VISITS[0]:-20160, VISITS[1]:15840, TT:-10080}
HEADERS = ("Protocol","SubjectNr","ProtTime","ExpDelta","Activity","Activity_Notes_N",
           "Parameter","Parameter_description","Value","Unit","Parameter_Notes_N")

def empty(v):
    return v is None or str(v).strip()==""

def positive(v):
    try:
        x=float(v)
        return x if math.isfinite(x) and x>0 else None
    except (ValueError,TypeError):
        return None

def curve(rows):
    if len(rows)!=17:
        return None,"schema"
    if any(not empty(r[5]) for r in rows):
        return None,"activity_note"
    stages={}
    for r in rows:
        key=r[6]
        if key=="LactMaxRec":
            continue
        if key not in [f"LactMax{i:02}" for i in range(1,17)] or r[9]!="mmol/L":
            return None,"schema"
        i=int(key[-2:])
        if f"({150+25*i}W)" not in r[7]:
            return None,"schema"
        val=positive(r[8])
        if val is not None and not empty(r[10]):
            return None,"numeric_parameter_note"
        stages[i]=val
    if len(stages)!=16:
        return None,"schema"
    good=[i for i in range(1,17) if stages[i] is not None]
    if len(good)<4:
        return None,"fewer_than_four"
    if good!=list(range(1,len(good)+1)):
        return None,"gap_or_missing_first"
    return (np.array([150+25*i for i in good],float),
            np.array([stages[i] for i in good],float)),None

def w4_linear(x,y):
    # All prior values strictly below, all later above, one crossing.
    if y[0]>=4 or y[-1]<4:
        return None,"not_bracketed"
    eq=np.flatnonzero(y==4)
    if len(eq)>1:
        return None,"ambiguous_crossing"
    if len(eq)==1:
        i=int(eq[0])
        if i==0 or not (np.all(y[:i]<4) and np.all(y[i+1:]>4)):
            return None,"ambiguous_crossing"
        return float(x[i]),None
    up=np.flatnonzero((y[:-1]<4)&(y[1:]>4))
    if len(up)!=1:
        return None,"ambiguous_crossing"
    i=int(up[0])
    if not(np.all(y[:i+1]<4) and np.all(y[i+1:]>4)):
        return None,"ambiguous_crossing"
    return float(x[i]+(4-y[i])*(x[i+1]-x[i])/(y[i+1]-y[i])),None

def w4_poly(x,y):
    # Polynomial in centered/scaled intensity improves numerical stability.
    mid=(x[0]+x[-1])/2
    scale=(x[-1]-x[0])/2
    z=(x-mid)/scale
    p=np.polynomial.Polynomial.fit(z,y-4,3,domain=[-1,1]).convert()
    roots=[float(r.real) for r in p.roots() if abs(r.imag)<=1e-8 and -1-1e-9<=r.real<=1+1e-9]
    if len(roots)!=1 or p.deriv()(roots[0])<=0:
        return None,"polynomial_no_unique_positive_root"
    return float(mid+scale*roots[0]),None

def metric(error,tolerance=10):
    e=np.asarray(error,float)
    if len(e)==0:
        return None
    if not np.isfinite(e).all():
        raise ValueError("Nonfinite error")
    n=len(e); b=float(e.mean()); s=float(e.std(ddof=1)) if n>1 else None
    return {"n":n,"mae":float(abs(e).mean()),"rmse":float(np.sqrt(np.mean(e**2))),
        "bias":b,"loa_descriptive":None if s is None else [b-1.96*s,b+1.96*s],
        "max_absolute_error":float(abs(e).max()),"within_10":coverage(e,tolerance)}

def coverage(e,r):
    n=len(e)
    if n==0:
        return None
    hits=int(sum(abs(e)<=r)); ci=binomtest(hits,n).proportion_ci(method="exact")
    return {"hits":hits,"n":n,"rate":hits/n,"ci95":[ci.low,ci.high],"radius":float(r)}

def compare(x,y,ids,cal_set):
    # One row per pseudonymous participant; exact same pairs for all comparators.
    if len(x)<3:
        return {"n":len(x),"status":"insufficient"}
    x=np.array(x,float);y=np.array(y,float)
    identity=x-y
    avg=(y.sum()-y)/(len(y)-1)-y
    affine=[]
    for i in range(len(x)):
        keep=np.arange(len(x))!=i
        X=np.c_[np.ones(keep.sum()),x[keep]]
        c,_,rank,_=np.linalg.lstsq(X,y[keep],rcond=None)
        if rank!=2:
            affine=None;break
        affine.append(float(c[0]+c[1]*x[i]-y[i]))
    cal=np.array([v in cal_set for v in ids])
    ec=identity[cal];et=identity[~cal]
    rank=math.ceil((len(ec)+1)*.90)
    radius=float(np.sort(abs(ec))[rank-1]) if len(ec)>=9 and rank<=len(ec) else None
    cov=None if radius is None else coverage(et,radius)
    m=metric(identity)
    return {"n":len(x),"identity":m,"mean_LOAO":metric(avg),
            "affine_LOAO":None if affine is None else metric(affine),
            "screen_identity":{"MAE_le_10":m["mae"]<=10,"beats_mean":m["mae"]<metric(avg)["mae"]},
            "interval90_identity":{"n_cal":len(ec),"n_test":len(et),"radius":radius,
                "width":None if radius is None else 2*radius,
                "coverage":cov,"test":metric(et),
                "screen":None if cov is None else {"coverage_ge_90":cov["rate"]>=.90,
                                                     "radius_le_10":radius<=10}}}

def main(path):
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    if digest!=SHA:
        raise ValueError("Source SHA mismatch")
    w=openpyxl.load_workbook(path,data_only=True,read_only=True)
    s=w["Sheet1"]; rows=iter(s.values)
    if next(rows)!=HEADERS:
        raise ValueError("Header mismatch")
    rows=[r for r in rows if r[0]=="CHDR1514"]
    ids=sorted({r[1] for r in rows})
    if len(rows)!=4312 or len(ids)!=49:
        raise ValueError("Matrix mismatch")
    if len({(r[1],r[2],r[4],r[6]) for r in rows})!=len(rows):
        raise ValueError("Duplicate source key")
    cal=set(sorted(ids,key=lambda i:hashlib.sha256(("TFCL-Heuberger-84-cal|"+str(i)).encode()).hexdigest())[:16])
    cur=collections.defaultdict(list);tt={}
    for r in rows:
        if r[2] not in DELTAS:
            continue
        if int(r[3])!=DELTAS[r[2]]:
            raise ValueError("Timestamp offset mismatch")
        if r[2] in VISITS and r[4]=="LactMax":
            cur[(r[1],r[2])].append(r)
        elif r[2]==TT and r[4]=="ExercSubmax" and r[6]=="Pout_av_tot":
            tt[r[1]]=r
    valid={v:{"linear":{},"poly":{}} for v in VISITS}
    excluded={v:{"linear":collections.Counter(),"poly":collections.Counter()} for v in VISITS}
    perf={}; perf_ex=collections.Counter()
    for i in ids:
        for v in VISITS:
            c,why=curve(cur[(i,v)])
            if why:
                for m in ("linear","poly"):excluded[v][m][why]+=1
                continue
            lin,why=w4_linear(*c)
            if why:
                for m in ("linear","poly"):excluded[v][m][why]+=1
                continue
            valid[v]["linear"][i]=lin
            poly,why=w4_poly(*c)
            if why:excluded[v]["poly"][why]+=1
            else:valid[v]["poly"][i]=poly
        r=tt.get(i)
        if r is None or r[9]!="W":perf_ex["schema_or_missing"]+=1;continue
        if not empty(r[5]) or not empty(r[10]):perf_ex["notes"]+=1;continue
        val=positive(r[8])
        if val is None:perf_ex["missing_or_nonpositive"]+=1;continue
        perf[i]=val
    output={}
    for m in ("linear","poly"):
        a=valid[VISITS[0]][m];b=valid[VISITS[1]][m]
        output[m]={"visit_admission":[len(a),len(b)],"contrasts":{}}
        for label,target in [("W4_J11",b),("TT1_Jminus7",perf)]:
            p=sorted(set(a)&set(target))
            output[m]["contrasts"][label]=compare([a[i] for i in p],[target[i] for i in p],p,cal)
    return {"source_sha":digest,"n_expected":49,"cal_expected":16,"test_expected":33,
        "exclusions":excluded,"TT1_admission":len(perf),"TT1_exclusion":dict(perf_ex),"results":output}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("xlsx",type=Path)
    print(json.dumps(main(p.parse_args().xlsx),indent=2,sort_keys=True,allow_nan=False))
