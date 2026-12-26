"""Research only. Aggregate paired agreement; input is local PLOS S1, never committed."""
from __future__ import annotations
import hashlib, json, math, sys
from collections import Counter
from pathlib import Path
from statistics import mean, stdev
from scipy.stats import beta
import openpyxl

SHA = "41ee6cb72b8999e92b50b6997feb53e51e41408fe0a32d8e7244c8b073499dfd"

def positive(x):
    return type(x) in (float,int) and math.isfinite(x) and x>0

def read_pairs(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=SHA:
        raise ValueError("wrong source hash")
    w=openpyxl.load_workbook(path,data_only=True,read_only=True)
    byname={s.title.strip():s for s in w}
    s=byname["Data table 2"]
    rows=list(s.iter_rows(min_row=1,max_row=22,max_col=11,values_only=True))
    if rows[1][9:11]!=("Vpeak_T","Vpeak_TF"):
        raise ValueError("source headers")
    raw=[(r[0],r[9],r[10]) for r in rows[2:22]]
    if any(not all(positive(x) for x in r) for r in raw) or len({r[0] for r in raw})!=20:
        raise ValueError("source IDs or values")
    pairs=[r[1:] for r in raw]
    fig=list(byname["Data figure 2"].iter_rows(min_row=1,max_row=21,max_col=2,values_only=True))
    if fig[0]!=("Vpeak_T (km/h)","Vpeak_TF (km/h)") or any(not all(positive(x) for x in r) for r in fig[1:]):
        raise ValueError("figure units or values")
    key=lambda ps: Counter(tuple(round(v,6) for v in r) for r in ps)
    if key(pairs)!=key(fig[1:]):
        raise ValueError("duplicate table disagreement")
    w.close()
    return pairs

def ci_exact(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.0,
            float(beta.ppf(.975,k+1,n-k)) if k<n else 1.0]
def metrics(errors):
    n=len(errors)
    b=mean(errors)
    k=sum(abs(x)<=1+1e-10 for x in errors)
    return dict(n=n,mae=mean(map(abs,errors)),rmse=math.sqrt(mean(x*x for x in errors)),
        bias=b,loa_descriptive=[b-1.96*stdev(errors),b+1.96*stdev(errors)],
        within_1=k,proportion=k/n,ci95_exact=ci_exact(k,n))
def evaluate(pairs):
    y=[r[1] for r in pairs]
    e=[a-b for a,b in pairs]
    g=[(sum(y)-b)/(len(y)-1)-b for b in y]
    a,m=metrics(e),metrics(g)
    return dict(expected=20,paired=len(pairs),missing=20-len(pairs),identity=a,
        loao_group=m,mae_gain=m["mae"]-a["mae"],
        wins=sum(abs(x)<abs(z)-1e-10 for x,z in zip(e,g)),
        losses=sum(abs(x)>abs(z)+1e-10 for x,z in zip(e,g)),
        ties=sum(abs(abs(x)-abs(z))<=1e-10 for x,z in zip(e,g)),
        screen=dict(n=a["n"]>=15,mae=a["mae"]<=1,within=a["proportion"]>=.90,
                    bias=abs(a["bias"])<=.5,gain=a["mae"]<m["mae"]),
        prediction_interval_coverage=None,field_familiarisation_pairs=0,
        temporal_order_treadmill_track_verified=False,validated=False,activation_allowed=False)

def selftest():
    e=metrics([-1.0,1.0])
    assert e["mae"]==1 and e["rmse"]==1 and e["bias"]==0 and e["within_1"]==2
    assert ci_exact(0,2)[0]==0 and ci_exact(2,2)[1]==1
    try: read_pairs(__file__)
    except ValueError as ex: assert str(ex)=="wrong source hash"
    else: raise AssertionError("hash rejection")
    print("3 analytical/integrity assertions passed; not scientific proof")

if __name__=="__main__":
    if len(sys.argv)!=2: raise SystemExit("usage: runner S1.xlsx or --selftest")
    if sys.argv[1]=="--selftest": selftest()
    else: print(json.dumps(evaluate(read_pairs(sys.argv[1])),indent=2,sort_keys=True,allow_nan=False))
