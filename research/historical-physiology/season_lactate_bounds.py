"""Persistence of a historical sprint-lactate value using published paired-group moments."""
from math import hypot, isfinite, sqrt
from statistics import mean, stdev
import json


def paired_bounds(n, first, last, first_sd, last_sd, half_unit):
    """Empirical error bounds across all correlations and printed rounding intervals."""
    if type(n) is not int or n < 2 or not all(isfinite(x) for x in
            (first, last, first_sd, last_sd, half_unit)) or min(first_sd, last_sd, half_unit) < 0:
        raise ValueError("Invalid group moments")
    bias = first-last
    bias_lo, bias_hi = bias-2*half_unit, bias+2*half_unit
    abs_lo = max(0, bias_lo, -bias_hi)
    abs_hi = max(abs(bias_lo),abs(bias_hi))
    scale = sqrt((n-1)/n)
    spread_lo = max(0, abs(first_sd-last_sd)-2*half_unit)
    spread_hi = first_sd+last_sd+2*half_unit
    return dict(n=n, bias=[bias_lo,bias_hi], mae_floor=abs_lo,
                rmse=[hypot(abs_lo,scale*spread_lo),hypot(abs_hi,scale*spread_hi)])


def self_test():
    from itertools import permutations
    x=[0.35,0.42,0.6,0.9]
    for y in permutations([0.3,0.4,0.6,0.8]):
        d=[a-b for a,b in zip(x,y)]
        for precision in (None,2):
            ms=[mean(x),mean(y),stdev(x),stdev(y)]
            if precision is not None:
                ms=[round(m,precision) for m in ms]
            b=paired_bounds(len(x),*ms, 0 if precision is None else .005)
            rmse=sqrt(mean(v*v for v in d))
            assert b["rmse"][0]-1e-12<=rmse<=b["rmse"][1]+1e-12
            assert b["mae_floor"]<=mean(map(abs,d))+1e-12
    b=paired_bounds(5,.5,.5,.1,.1,.005)
    assert b["rmse"][0]==0
    try: paired_bounds(1,.5,.5,.1,.1,.005)
    except ValueError: pass
    else: raise AssertionError("Invalid n accepted")


if __name__=="__main__":
    self_test()
    print(json.dumps(paired_bounds(5,.54,.46,.16,.11,.005),indent=2))
