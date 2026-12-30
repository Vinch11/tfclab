"""Research aggregate reconstruction; no underlying individual records."""
import math
import json

# Poffé 2024 Table 4 and paired results paragraph, reported rounded moments.
ROWS = [
    dict(label="all", n=29, bias=4.6, ci=(.8,8.3), t=2.0484071417952454, sd_model=71.9, sd_ref=67.8, r=.992, min_err=-16, max_err=25, marginal_model=259.7, marginal_ref=254.8),
    dict(label="men", n=19, bias=6.6, ci=(1.3,11.8), t=2.1009220402410382, sd_model=47.5, sd_ref=44.1, r=.974, min_err=-16, max_err=25, marginal_model=301.7, marginal_ref=295.1),
    dict(label="women", n=10, bias=.8, ci=(-3.7,5.3), t=2.262157162798205, sd_model=27.9, sd_ref=21.9, r=.984, min_err=-8, max_err=11, marginal_model=180, marginal_ref=179.2),
]
def sd_range(sx, sy, r):
    # extrema of positive-semidefinite quadratic over rounded rectangle;
    # interior stationary point (0,0) impossible for these positive ranges.
    xa, xb, ya, yb = sx-.05, sx+.05, sy-.05, sy+.05
    values=[]
    for q in (r-.0005,r+.0005):
        for x in (xa,xb):
            for y in (ya,yb,max(ya,min(yb,q*x))):
                values.append(x*x+y*y-2*q*x*y)
        for y in (ya,yb):
            x=max(xa,min(xb,q*y))
            values.append(x*x+y*y-2*q*x*y)
    return math.sqrt(min(values)),math.sqrt(max(values))
def rmse(n,b,sd):
    return math.hypot(b, math.sqrt((n-1)/n)*sd)
def rmse_range(n,b,sds):
    return rmse(n,max(0,abs(b)-.05),sds[0]),rmse(n,abs(b)+.05,sds[1])
def min_exceed(n, rms_lower, mn,mx,limit=10):
    # Extrema rounded to nearest W; both tails individually guaranteed
    # only if the least-extreme rounded values still exceed limit.
    neg=mn+.5 < -limit
    pos=mx-.5 > limit
    a=max(abs(mn-.5),abs(mx+.5))
    smaller=min(abs(mn-.5),abs(mx+.5))
    for k in range(int(neg)+int(pos),n+1):
        cap=(n-k)*limit**2+k*a*a
        if neg and pos:
            cap-=a*a-smaller*smaller
        if cap+1e-8 >= n*rms_lower**2:
            return k
    raise ValueError("inconsistent moments")
def summarize(row):
    n,b,ci,t,sx,sy,r=(row[k] for k in ("n","bias","ci","t","sd_model","sd_ref","r"))
    hw=(ci[1]-ci[0])/2
    sd_ci=hw*math.sqrt(n)/t
    sd_mom=math.sqrt(sx*sx+sy*sy-2*r*sx*sy)
    ci_range=((hw-.05)*math.sqrt(n)/t,(hw+.05)*math.sqrt(n)/t)
    moment_range=sd_range(sx,sy,r)
    rci,rmom=rmse_range(n,b,ci_range),rmse_range(n,b,moment_range)
    return dict(label=row["label"], n=n,bias=b,
       marginal_bias=row["marginal_model"]-row["marginal_ref"],
       sd_ci=sd_ci,sd_mom=sd_mom,sd_ci_round=ci_range,sd_mom_round=moment_range,
       sd_compatible=max(ci_range[0],moment_range[0])<=min(ci_range[1],moment_range[1]),
       rmse_ci=rmse(n,b,sd_ci),rmse_mom=rmse(n,b,sd_mom),
       rmse_ci_round=rci,rmse_mom_round=rmom,
       loa_ci=(b-1.96*sd_ci,b+1.96*sd_ci),loa_mom=(b-1.96*sd_mom,b+1.96*sd_mom),
       minimum_exceed_10=min_exceed(n,min(rci[0],rmom[0]),row["min_err"],row["max_err"]))
if __name__=="__main__":
    print(json.dumps([summarize(r) for r in ROWS],indent=2))
