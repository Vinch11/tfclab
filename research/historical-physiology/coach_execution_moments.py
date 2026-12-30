"""Research only: aggregate identity error, never individual training advice.
Optional local JSON of published summary rows; no rows emitted or stored by code.
Each row: [n, mean_difference, sample_sd], numbers represented as decimal strings.
"""
import json
from decimal import Decimal as D
from math import sqrt
import argparse

def rounded(value, nonnegative=False):
    x=D(str(value))
    if not x.is_finite() or (nonnegative and x<0):
        raise ValueError("invalid moment")
    h=D(5).scaleb(x.as_tuple().exponent-1)
    return (max(D(0),x-h) if nonnegative else x-h,x+h)

def abs_bounds(a):
    x,y=a
    return (D(0) if x<=0<=y else min(abs(x),abs(y)),max(abs(x),abs(y)))

def count(n):
    if type(n) is not int or n<2:
        raise ValueError("n must be integer >= 2")
    return n

def admission(total,excluded):
    count(total)
    if type(excluded) is not int or not 0<=excluded<=total: raise ValueError("invalid exclusions")
    return {"recorded":total,"excluded":excluded,"admitted":total-excluded,
            "admitted_fraction":(total-excluded)/total,"excluded_fraction":excluded/total}

def pooled(rows,expected):
    count(expected)
    n=sum(count(row[0]) for row in rows)
    # Do not compute a result labelled as same subset if printed counts disagree.
    if n!=expected: return {"printed_n":n,"expected_n":expected,"status":"count_mismatch","rmse":None}
    slo=shi=qlo=qhi=nom=nom_sum=D(0)
    for k,m,s in rows:
        a,b=rounded(m); c,d=rounded(s,True)
        x,y=abs_bounds((a,b))
        slo+=k*a;shi+=k*b
        qlo+=k*x*x+(k-1)*c*c;qhi+=k*y*y+(k-1)*d*d
        nom+=k*D(m)**2+(k-1)*D(s)**2;nom_sum+=k*D(m)
    maelo,_=abs_bounds((slo/n,shi/n))
    return {"printed_n":n,"expected_n":expected,"status":"ok",
        "bias_nominal":float(nom_sum/n),"bias_envelope":[float(slo/n),float(shi/n)],
        "mae_lower_from_pooled_bias":float(maelo),
        "rmse_nominal":sqrt(nom/n),"rmse_envelope":[sqrt(qlo/n),sqrt(qhi/n)],
        "rmse":sqrt(nom/n)}

def marginals(n,observed,intended,r=None):
    """Bounds conditional on published sample means, SD and optional Pearson r.
    No independence required, no confidence interval is estimated."""
    count(n)
    om,os=rounded(observed[0]),rounded(observed[1],True)
    im,ins=rounded(intended[0]),rounded(intended[1],True)
    bias=(om[0]-im[1],om[1]-im[0]); bl,bh=abs_bounds(bias)
    sdlo,_=abs_bounds((os[0]-ins[1],os[1]-ins[0]))
    sdhi=os[1]+ins[1]
    fac=D(n-1)/n
    result={"n":n,"bias_envelope":list(map(float,bias)),"mae_lower":float(bl),
            "rmse_no_covariance":[sqrt(bl**2+fac*sdlo**2),sqrt(bh**2+fac*sdhi**2)]}
    if r is not None:
        rho=D(r)
        if not rho.is_finite() or abs(rho)>1:raise ValueError("invalid r")
        rl,rh=rounded(r)
        rl=max(D(-1),rl);rh=min(D(1),rh)
        # var(diff) = (sdA-sdB)^2 + 2(1-r)sdA*sdB:
        # separately bound non-negative factors (conservative, not tight).
        _,dd=abs_bounds((os[0]-ins[1],os[1]-ins[0]))
        vl=sdlo**2+2*(1-rh)*os[0]*ins[0]
        vh=dd**2+2*(1-rl)*os[1]*ins[1]
        a,b=map(D,observed);c,d=map(D,intended)
        result["rmse_r_nominal"]=sqrt((a-c)**2+fac*(b*b+d*d-2*rho*b*d))
        result["rmse_r_envelope"]=[sqrt(bl**2+fac*vl),sqrt(bh**2+fac*vh)]
    return result

def analyze(path=None):
    result={"perception_filter":admission(747,22),
            "perception_RPE":marginals(725,("11.3","2.6"),("11.5","2.1"),"0.73"),
            "perception_sRPE":marginals(725,("2012","1352"),("1988","1211"),"0.87"),
            "tfcl_decision_pairs":0}
    if path:
        with open(path) as f: rows=json.load(f)
        for key,n in [("duration",747),("execution_sRPE",747),("perception_RPE",725),("perception_sRPE",725)]:
            result["table_"+key]=pooled(rows[key],n)
    return result
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--local-summary-json")
    print(json.dumps(analyze(p.parse_args().local_summary_json),indent=2))
