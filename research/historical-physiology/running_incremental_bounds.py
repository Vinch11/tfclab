"""Limits of in-sample incremental R² from two published marginal correlations."""
from math import isclose, sqrt
import json


def gain(a, b, rho):
    return (b-a*rho)**2/(1-rho*rho)


def bounds(a, b):
    if not 0 < b < a < 1:
        raise ValueError("This construction assumes 0 < b < a < 1")
    radius = sqrt((1-a*a)*(1-b*b))
    low, high = a*b-radius, a*b+radius
    redundant = b/a
    assert low < redundant < high and isclose(gain(a,b,redundant), 0, abs_tol=1e-14)
    for endpoint in (low,high):
        assert isclose(gain(a,b,endpoint), 1-a*a, abs_tol=1e-12)
    return dict(r_xd=[low,high], zero_gain_r_xd=redundant,
                other_witness=dict(r_xd=a*b, gain=gain(a,b,a*b)),
                gain_bounds=[0,1-a*a], rounded_upper_range=[1-(a+.0005)**2,1-(a-.0005)**2])


if __name__ == "__main__":
    for a in (.937,.973):
        for x in (a-.0005,a,a+.0005):
            for y in (.6795,.680,.6805):
                bounds(x,y)
    print(json.dumps({a: bounds(a,.680) for a in (.937,.973)}, indent=2))
