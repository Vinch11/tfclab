"""External sprint stress tests on published aggregate statistics. Research only."""
from itertools import product
import json
import sys
import numpy as np
from scipy.stats import t, binomtest
from vlamax_transport import read_test, metrics
from vlamax_reference_audit import read_source
from vlamax_prior_power import split_pairs


def corners(center, delta):
    return [np.array(center) + np.array(sign) * delta for sign in product((-1, 1), repeat=len(center))]


def transport(pairs, n, moments):
    mx, sx, my, sy, r = moments
    if n < 3 or min(sx, sy) <= 0 or abs(r) >= 1:
        raise ValueError("Degenerate development moments")
    x, previous, target = pairs.T
    b = r * sy / sx
    prediction = my + b * (x - mx)
    residual = sy * np.sqrt((n - 1) * (1 - r*r) / (n - 2))
    half = t.ppf(.95, n-2) * residual * np.sqrt(1 + 1/n + ((x-mx)/sx)**2/(n-1))
    hits = int(np.sum(np.abs(prediction-target) <= half))
    ci = binomtest(hits,len(target)).proportion_ci(.95,method="exact")
    return dict(slope=b, intercept=my-b*mx, **metrics(prediction-target), hits=hits,
                width=float(np.median(2*half)), coverage_ci=list(ci),
                baseline_mae=float(np.mean(abs(my-target))), persistence_mae=float(np.mean(abs(previous-target))))


def external_bounds(n, a, b, baseline, moments):
    mx, sx, my, sy = moments
    bias = a+b*mx-my
    scale = (n-1)/n
    return dict(bias=bias, mae_floor=abs(bias),
                rmse_min=np.hypot(bias, np.sqrt(scale)*(abs(b)*sx-sy)),
                rmse_max=np.hypot(bias, np.sqrt(scale)*(abs(b)*sx+sy)),
                baseline_bias=baseline-my, baseline_rmse=np.hypot(baseline-my, np.sqrt(scale)*sy))


def ranges(rows, fields):
    return {k:[min(v[k] for v in rows),max(v[k] for v in rows)] for k in fields}


def run(xml):
    pairs, exclusions = read_test(xml)
    if len(pairs) != 30 or exclusions:
        raise ValueError("Unexpected external cohort")
    porter = (10.76,.97,.67,.13,.397)
    central = transport(pairs,13,porter)
    variants = [transport(pairs,13,v) for v in corners(porter,[.005,.005,.005,.005,.0005])]
    train, _, _ = split_pairs(read_source(xml))
    x, _, y = train.T
    b = np.dot(x-x.mean(),y-y.mean()) / np.dot(x-x.mean(),x-x.mean())
    a = y.mean()-b*x.mean()
    clark = (12.63,1.74,.52,.13)
    reverse = external_bounds(11,a,b,y.mean(),clark)
    rounding = [external_bounds(11,a,b,y.mean(),v) for v in corners(clark,[.005]*4)]
    return dict(porter_conditional=central,porter_corner_ranges=ranges(variants,["mae","bias","hits","width"]),
                clark_reverse=reverse,clark_corner_ranges=ranges(rounding,list(reverse)))


if __name__ == "__main__":
    print(json.dumps(run(sys.argv[1]), indent=2, allow_nan=False))
