"""Research only. Aggregate fixed-load Wingate paired comparisons, not metabolic validation."""
import hashlib
import json
import sys
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import t, spearmanr, binomtest, rankdata

SHA = "0cbc04b12d5ca550faee2297b2daef3d8d3d7e0596265906b5e1fdf9591cf377"
LOADS = [6.5, 8.5, 10.5, 11.5, 12.5, 13.5]
REF, TARGET = 1, 2
NAMES = ["PP_W", "MP_W", "FI_pct"]

def finite_positive(x):
    return type(x) in (float, int) and np.isfinite(x) and x > 0

def read(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != SHA:
        raise ValueError("unexpected source hash")
    s = load_workbook(path, data_only=True, read_only=True)["Wingate"]
    rows = list(s.values)
    starts = list(range(22, 68, 9))
    for k, load in zip(starts, LOADS):
        if rows[0][k] != f"{load}% BM" or list(rows[1][k:k+6]) != [
            "ORDER", "Peak Power (W)", "Mean Power (W)", "Relative Peak Power (W/Kg)",
            "Relative Mean Power (W/Kg)", "Fatigue Index (%) "]:
            raise ValueError("column mapping mismatch")
    people = [r for r in rows[2:] if type(r[0]) is int]
    if len(people) != 15 or len({r[0] for r in people}) != 15:
        raise ValueError("participant mismatch")
    complete, counts = [], [0]*6
    for r in people:
        if not finite_positive(r[6]) or r[6] < 18 or r[2] != "M":
            continue
        tests = [[r[k+1], r[k+2], r[k+5]] for k in starts]
        valid = [all(finite_positive(v) for v in m) for m in tests]
        counts = [c+int(v) for c,v in zip(counts,valid)]
        if all(valid):
            complete.append(tests)
    if len(complete) < 12:
        raise ValueError("too few complete adults")
    return np.asarray(complete), counts

def frac(x):
    return float(np.mean(x))
def limits(x):
    return [float(np.mean(x)-1.96*np.std(x,ddof=1)), float(np.mean(x)+1.96*np.std(x,ddof=1))]
def agreement(a,b):
    e=b-a
    pct=100*e/a
    rank_a=rankdata(a)
    rank_b=rankdata(b)
    ci=limits(pct)
    within5=frac(np.abs(pct)<=5)
    return dict(mae=float(np.mean(abs(e))), bias=float(np.mean(e)), sd=float(np.std(e,ddof=1)),
        loa=limits(e), relative_bias_pct=float(np.mean(pct)), relative_loa_pct=ci,
        median_absolute_percentage_error=float(np.median(abs(pct))), within5=int(np.sum(abs(pct)<=5)),
        within10=int(np.sum(abs(pct)<=10)), spearman=float(spearmanr(a,b).statistic),
        rank_median_abs_change=float(np.median(abs(rank_a-rank_b))),
        rank_max_abs_change=float(np.max(abs(rank_a-rank_b))),
        portability=dict(within5=within5>=.8, relative_bias=abs(np.mean(pct))<=3, loa=ci[0]>=-10 and ci[1]<=10))
def predstats(y,p,lo,hi):
    e=p-y
    cov=int(np.sum((y>=lo)&(y<=hi)))
    ci=binomtest(cov,len(y)).proportion_ci(confidence_level=.95,method="exact")
    return dict(mae=float(np.mean(abs(e))), rmse=float(np.sqrt(np.mean(e**2))),
      bias=float(np.mean(e)), mape_pct=float(np.mean(abs(e/y))*100), within5=int(np.sum(abs(e/y)<=.05)),
      coverage=cov, coverage_ci95=[ci.low,ci.high],
      median_width_pct=float(np.median((hi-lo)/y)*100))
def predict(x,y,kind):
    n=len(y); out=[]
    for i in range(n):
        mask=np.arange(n)!=i
        if kind=="B0":
            est=x[i,0]
            rad=np.quantile(abs(np.log(y[mask]/x[mask,0])),.90,method="higher")
            out.append((est,est*np.exp(-rad),est*np.exp(rad)))
            continue
        X=np.log(x[mask]); mu=X.mean(0); sd=X.std(0)
        if np.any(sd<=0): raise ValueError("zero training variance")
        z=np.log(x[i]); q=np.r_[1,(z-mu)/sd]
        A=np.c_[np.ones(n-1),(X-mu)/sd]
        b=np.log(y[mask]); coef,_,rank,_=np.linalg.lstsq(A,b,rcond=None)
        if rank!=A.shape[1]: raise ValueError("rank deficient")
        df=len(b)-rank; sigma=np.sqrt(np.sum((b-A@coef)**2)/df)
        radius=t.ppf(.95,df)*sigma*np.sqrt(1+q@np.linalg.solve(A.T@A,q))
        center=q@coef
        out.append(tuple(np.exp([center,center-radius,center+radius])))
    return np.asarray(out).T
def run(path):
    data,counts=read(path); n=len(data); ref=data[:,REF,:]
    # MP is column 1; PP 0; fatigue index 2
    inputs={"B0":ref[:,[1]],"B1":ref[:,[1]],"M2":ref[:,[1,0]],"M3":ref[:,[1,0,2]]}
    y=data[:,TARGET,1]
    preds={k:predict(x,y,k) for k,x in inputs.items()}
    paired={}
    performance={}
    for j in range(len(LOADS)):
        if j==REF: continue
        paired[str(LOADS[j])]={name:agreement(ref[:,k],data[:,j,k]) for k,name in enumerate(NAMES)}
        performance[str(LOADS[j])]={k:predstats(data[:,j,1],*triplet) for k,triplet in preds.items()}
    primary=performance[str(LOADS[TARGET])]
    screens={}
    for model,base in [("M2","B1"),("M3","M2")]:
        v,b=primary[model],primary[base]
        improved=int(np.sum(abs(preds[model][0]-y)<abs(preds[base][0]-y)))
        checks=dict(gain_at_least10=v["mae"]<=.9*b["mae"], beats_B0=v["mae"]<=primary["B0"]["mae"],
          beats_B1=v["mae"]<=primary["B1"]["mae"], within5=v["within5"]/n>=.8, coverage=v["coverage"]/n>=.8,
          width=v["median_width_pct"]<=20, majority_improved=improved>n/2,
          other_loads_no_worsening=all(vals[model]["mae"]<=1.05*vals[base]["mae"] for load,vals in performance.items() if load!=str(LOADS[TARGET])))
        screens[model]={"baseline":base,"gain_pct":100*(1-v["mae"]/b["mae"]), "improved":improved, "criteria":checks,
          "passes":sum(checks.values())}
    return dict(n_adult_complete=n, n_valid_by_load=counts, paired=paired, performance=performance, screens=screens,
      status="research_only_no_admission", temporal_forecast=False)
if __name__=="__main__":
    try: print(json.dumps(run(sys.argv[1]),sort_keys=True,allow_nan=False,indent=2,default=lambda x: x.item() if isinstance(x,np.generic) else (_ for _ in ()).throw(TypeError(type(x).__name__))))
    except (ValueError,TypeError,KeyError,IndexError) as e:
        print("STOP:",str(e),file=sys.stderr); sys.exit(2)
