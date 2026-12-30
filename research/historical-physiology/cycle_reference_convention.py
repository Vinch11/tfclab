"""Research only. Aggregate Table 2/3 Meixner et al. 2024 (CC BY 4.0).
LOA-based results conditional on published endpoints and conventional 1.96 SD.
No individual records or distribution assumptions.
"""
from decimal import Decimal as D, ROUND_CEILING
import json

N=50
MARGIN=D("0.02")
# T2 mean, T3 mean, bias T3-T2, lower/upper LOA, SEM, CV (%)
ROWS={
    "fixed_3_5":("0.55","0.54","0.00","-0.13","0.12","0.02","3.1"),
    "peak":("0.50","0.49","-0.01","-0.15","0.13","0.06","12.1"),
    "peak_drop":("0.56","0.53","-0.03","-0.23","0.17","0.15","26.4"),
    "delta_lactate":("6.28","6.23","-0.05","-1.44","1.35","0.22","3.6"),
    "peak_power":("970","974","4.6","-87.4","96.5","23","2.4"),
    "mean_power":("758","752","-5.9","-69.9","58.0","30","3.6"),
}

def rounded(s,nonnegative=False):
    x=D(s)
    if not x.is_finite() or (nonnegative and x<0): raise ValueError("invalid input")
    half=D(5).scaleb(x.as_tuple().exponent-1)
    return (max(D(0),x-half) if nonnegative else x-half,x+half)

def add(a,b):return (a[0]+b[0],a[1]+b[1])
def sub(a,b):return (a[0]-b[1],a[1]-b[0])
def scale(a,f):
    f=D(f)
    if not f.is_finite() or f<=0:raise ValueError("invalid factor")
    return (a[0]*f,a[1]*f)
def intersection(*a):
    lo=max(x[0] for x in a);hi=min(x[1] for x in a)
    return (lo,hi) if lo<=hi else None
def absbounds(a):
    x,y=a
    return (D(0) if x<=0<=y else min(abs(x),abs(y)),max(abs(x),abs(y)))
def floats(a):return list(map(float,a))

def exceedance_lower(n,rmse_lo,max_abs,margin):
    if type(n) is not int or n<2 or min(rmse_lo,max_abs,margin)<0:
        raise ValueError("invalid bound")
    s=n*(rmse_lo**2-margin**2)
    if s<=0:return 0
    d=max_abs**2-margin**2
    if d<=0:raise ValueError("inconsistent bounds")
    k=int((s/d).to_integral_value(rounding=ROUND_CEILING))
    if k>n:raise ValueError("inconsistent bounds")
    return k

def summarize(row,n=N,margin=None):
    if type(n) is not int or n<2:raise ValueError("invalid n")
    m2,m3,b,l,u,se,cv=row
    mr2,mr3=rounded(m2),rounded(m3)
    lower,upper=rounded(l),rounded(u)
    center=scale(add(lower,upper),D("0.5"))
    bias=intersection(center,rounded(b),sub(mr3,mr2))
    if bias is None or upper[0]<=lower[1]:raise ValueError("inconsistent LOA/bias")
    sd=scale(sub(upper,lower),1/D("3.92"))
    a,z=absbounds(bias);f=D(n-1)/n
    lo=(a*a+f*sd[0]**2).sqrt();hi=(z*z+f*sd[1]**2).sqrt()
    max_abs=z+D(n-1)/D(n).sqrt()*sd[1]
    sem_expected=scale(sd,1/D(2).sqrt())
    sem=rounded(se,True)
    grand=scale(add(mr2,mr3),D("0.5"))
    c=scale(rounded(cv,True),D(".01"))
    if grand[0]<=0:raise ValueError("nonpositive mean")
    cv_sem=(grand[0]*c[0],grand[1]*c[1])
    out={"bias_interval":floats(bias),"sd_difference":floats(sd),"loa_width":floats(sub(upper,lower)),
         "rmse_interval":floats((lo,hi)),"max_abs_upper":float(max_abs),
         "sem_from_loa_interval":floats(sem_expected),"reported_sem_interval":floats(sem),
         "sem_loa_compatible":intersection(sem_expected,sem) is not None,
         "sem_cv_compatible":intersection(cv_sem,sem) is not None}
    if margin is not None:
        out["resolution_refuted"]=lo>margin
        out["minimum_exceedances"]=exceedance_lower(n,lo,max_abs,margin)
    return out,{"bias":bias,"sd":sd,"lower":lower,"upper":upper}

def analyze():
    results={}; bounds={}
    for k,row in ROWS.items():
        results[k],bounds[k]=summarize(row,margin=MARGIN if k in ["fixed_3_5","peak","peak_drop"] else None)
    a=bounds["fixed_3_5"];b=bounds["delta_lactate"]
    consistency={k:intersection(a[k],scale(b[k],1/D("11.5"))) is not None for k in a}
    compare={k:results["fixed_3_5"]["rmse_interval"][1]<results[k]["rmse_interval"][0] for k in ["peak","peak_drop"]}
    return {"n":N,"metrics":results,"fixed_delta_loa_compatible":consistency,
            "fixed_smaller_rmse":compare,"historical_pairs":0}
if __name__=="__main__":print(json.dumps(analyze(),indent=2))
