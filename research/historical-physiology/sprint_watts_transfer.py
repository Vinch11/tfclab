"""Prior cycling sprint mechanical power to a future uncorrected 15-s blood marker."""
from hashlib import sha256
from math import ceil, hypot, sqrt
from statistics import median
import json
import sys
import numpy as np
from scipy.stats import binomtest

from lactate_history_conventions import visit
from vlamax_reference_audit import read_source
from vlamax_prior_power import split_pairs


def data(rows):
    by_person = {}
    for row in rows:
        key, session = row["Subj #"].strip(), row["Session"]
        visits = by_person.setdefault(key, {})
        if not key or session not in ("1","2") or session in visits:
            raise ValueError("Invalid or ambiguous visit")
        visits[session] = row
    if len(by_person)!=30 or any(set(v)!={"1","2"} for v in by_person.values()):
        raise ValueError("Incomplete paired cohort")
    keys = sorted(by_person, key=lambda k: sha256(("Harnish-A1-step10-v1|"+k).encode()).hexdigest())
    # Cross-check the original partition by its actual dated reference values.
    source = np.concatenate(split_pairs(rows))
    records = []
    for i, key in enumerate(keys):
        first, second = by_person[key]["1"], by_person[key]["2"]
        if float(second["VLamax"])!=source[i,2] or float(first["Avg W/kg"])!=source[i,0]:
            raise ValueError("Partition/visit mismatch")
        records.append([float(first["AVG 15 s"]), float(visit(second)["whole"])])
    values = np.asarray(records)
    if not np.all(np.isfinite(values) & (values>0)):
        raise ValueError("Invalid power or reference")
    return np.split(values,[10,20])


def metric(error, radius):
    return dict(mae=float(np.mean(abs(error))), rmse=float(np.sqrt(np.mean(error**2))),
                bias=float(np.mean(error)), hits=int(np.sum(abs(error)<=radius)), width=2*radius)


def distance(lo, hi):
    return max(0,lo,-hi)


def transfer(a,b,c,ex=11.373,sx=2.927,ey=.42,sy=.11,n=50,dx=.0005,dy=.005):
    scale = sqrt((n-1)/n)
    w = 1000/15
    bias = a+b*w*ex-ey
    half = abs(b)*w*dx+dy
    sp = abs(b)*w*sx*scale
    sp_half = abs(b)*w*dx*scale
    st, st_half = sy*scale,dy*scale
    # Covers all rounded moments and all correlations, including zero bias
    # or equal spreads in the interior of the rounding box.
    spread = sp-st
    rmse_floor = hypot(distance(bias-half,bias+half),
                       distance(spread-sp_half-st_half,spread+sp_half+st_half))
    rmse_upper = hypot(abs(bias)+half,sp+sp_half+st+st_half)
    base = c-ey
    base_bounds = [hypot(distance(base-dy,base+dy),st-st_half),hypot(abs(base)+dy,st+st_half)]
    coefficient = 2*b*w*sx*scale*st
    # MSE(line) - MSE(constant) = difference - coefficient * r.
    difference = bias**2-base**2+sp**2
    return dict(bias=bias,bias_bounds=[bias-half,bias+half],rmse_bounds=[rmse_floor,rmse_upper],
                constant_rmse_bounds=base_bounds,
                r_break_even=difference/coefficient if coefficient else None,
                improvement_direction="above" if coefficient>0 else "below" if coefficient<0 else None)


def evaluate(train,cal,test):
    x,y=train.T
    if not np.ptp(x):
        raise ValueError("Constant power in training")
    b=float((x-x.mean())@(y-y.mean()) / ((x-x.mean())@(x-x.mean())))
    c=float(y.mean()); a=c-b*float(x.mean())
    radius_rank=ceil(.9*(len(cal)+1))
    if radius_rank>len(cal):
        raise ValueError("Insufficient calibration set")
    def radius(pred):
        return float(np.sort(abs(pred-cal[:,1]))[radius_rank-1])
    err=a+b*test[:,0]-test[:,1]; base=c-test[:,1]
    gains=abs(base)-abs(err)
    wins=int(np.sum(gains>1e-12)); losses=int(np.sum(gains < -1e-12))
    return dict(slope=b,intercept=a,constant=c,range_w=[float(min(x)),float(max(x))],
                n=[len(train),len(cal),len(test)],
                outside=int(sum((test[:,0]<min(x)) | (test[:,0]>max(x)))),
                line=metric(err,radius(a+b*cal[:,0])),baseline=metric(base,radius(c)),
                mae_gain=float(np.mean(gains)), median_gain=float(median(gains)),
                wins=wins,losses=losses,ties=len(test)-wins-losses,
                wins_ci=list(binomtest(wins,wins+losses).proportion_ci()) if wins+losses else None,
                external=transfer(a,b,c))


if __name__=="__main__":
    print(json.dumps(evaluate(*data(read_source(sys.argv[1]))),indent=2,allow_nan=False))
