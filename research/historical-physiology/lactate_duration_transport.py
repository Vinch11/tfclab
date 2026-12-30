"""Secondary aggregate-only analysis, Ozkaya et al. 2026 Table 1.
No individual records or reconstruction. Units mmol/L/s unless stated.
Python >=3.10, standard library only. Inputs transcribed from the OA article.
"""
from decimal import Decimal as D
from dataclasses import dataclass
import json

N=12
MARGIN=D("0.02")  # previous numerical resolution, not clinical acceptance
# Published (mean, sample SD) for uncorrected rate and delta lactate.
RATE={5:("0.70","0.20"),10:("0.58","0.14"),15:("0.48","0.10"),20:("0.47","0.09"),25:("0.45","0.06"),30:("0.41","0.04")}
DELTA={5:("3.49","1.02"),10:("5.76","1.44"),15:("7.18","1.47"),20:("9.30","1.72"),25:("11.16","1.50"),30:("12.22","1.21")}
BASELINES={"same_convention":D("0.4953"),"different_convention":D("0.7139")}

@dataclass(frozen=True)
class Interval:
    lo:D
    hi:D
    def __post_init__(self):
        if not self.lo.is_finite() or not self.hi.is_finite() or self.lo>self.hi:
            raise ValueError("invalid interval")
    def difference(self,other):
        return Interval(self.lo-other.hi,self.hi-other.lo)
    def divided(self,d):
        d=D(d)
        if not d.is_finite() or d<=0:raise ValueError("positive duration required")
        return Interval(self.lo/d,self.hi/d)
    def abs_bounds(self):
        return (D(0) if self.lo<=0<=self.hi else min(abs(self.lo),abs(self.hi)),max(abs(self.lo),abs(self.hi)))
    def intersects(self,other):
        return max(self.lo,other.lo)<=min(self.hi,other.hi)
    def out(self):
        return [float(self.lo),float(self.hi)]

def rounded(s,sd=False):
    x=D(s)
    if not x.is_finite() or (sd and x<0):raise ValueError("invalid moment")
    h=D(5).scaleb(x.as_tuple().exponent-1)
    return Interval(max(D(0),x-h) if sd else x-h,x+h)

def moments(pair,duration=1):
    return rounded(pair[0]).divided(duration),rounded(pair[1],True).divided(duration)

def paired_bounds(a,b,n=N):
    if not isinstance(n,int) or n<2 or a[1].lo<0 or b[1].lo<0:raise ValueError("invalid paired moments")
    bias=a[0].difference(b[0]); low_abs,high_abs=bias.abs_bounds()
    sd_min,_=a[1].difference(b[1]).abs_bounds()
    sd_max=a[1].hi+b[1].hi
    ratio=D(n-1)/D(n)
    low=(low_abs**2+ratio*sd_min**2).sqrt()
    high=(high_abs**2+ratio*sd_max**2).sqrt()
    return {"bias":bias.out(),"mae_lower":float(low_abs),"rmse_envelope":[float(low),float(high)],
            "numeric_exchange_refuted":low_abs>MARGIN}

def constant_bounds(c,m,n=N):
    if not isinstance(n,int) or n<2 or m[1].lo<0:raise ValueError("invalid moments")
    return paired_bounds((Interval(c,c),Interval(D(0),D(0))),m,n)

def nominal(pair,divisor=1):
    return tuple(Interval(D(v)/D(divisor),D(v)/D(divisor)) for v in pair)

def analyze():
    all_rate={k:moments(v) for k,v in RATE.items()}
    numerator_rate={k:moments(v,k) for k,v in DELTA.items()}
    comparable={str(k):all(a.intersects(b) for a,b in zip(all_rate[k],numerator_rate[k])) for k in RATE}
    assert all(comparable.values())
    comparisons={}
    for k in RATE:
        if k==15:continue
        comparisons[str(k)]={"primary_rounded":paired_bounds(all_rate[k],all_rate[15]),
                              "numerator_check":paired_bounds(numerator_rate[k],numerator_rate[15]),
                              "nominal":paired_bounds(nominal(RATE[k]),nominal(RATE[15]))}
    baselines={k:{"primary_rounded":constant_bounds(c,all_rate[15]),
                  "nominal":constant_bounds(c,nominal(RATE[15])),
                  "numerator_check":constant_bounds(c,numerator_rate[15])} for k,c in BASELINES.items()}
    return {"n":N,"rate_moments_consistent":comparable,"comparisons":comparisons,
            "baselines":baselines,"absolute_power_slope_evaluated":False,"historical_pairs":0}

if __name__=="__main__":
    print(json.dumps(analyze(),indent=2))
