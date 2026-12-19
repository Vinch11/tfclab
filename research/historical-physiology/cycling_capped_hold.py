"""Research only: distinguish success at a fixed horizon from exact time to failure."""
from math import isfinite
import json
from scipy.stats import beta
from season_lactate_bounds import paired_bounds


def classify(seconds, cap, reason):
    if not all(type(x) in (float, int) and isfinite(x) and x > 0 for x in (seconds, cap)) or seconds > cap:
        raise ValueError("Invalid duration or cutoff")
    if reason == "administrative_cap" and seconds != cap:
        raise ValueError("Cap inconsistent with elapsed time")
    if seconds == cap:
        return True, ("exact" if reason == "documented_intolerance" else "lower_bound")
    if reason == "documented_intolerance":
        return False, "exact"
    return None, "lower_bound"


def capped_summary(n, at_cap, event_mean, cap, half_unit):
    if not (type(n) is int and type(at_cap) is int and 0 < at_cap < n
            and 0 <= half_unit < event_mean and event_mean + half_unit < cap):
        raise ValueError("Requires documented failures and cap completions")
    failed = n-at_cap
    def restricted_mean(mean):
        return (mean*failed + cap*at_cap)/n
    return dict(n=n, completed=at_cap, failed=failed, rate=at_cap/n,
                exact_ci=[beta.ppf(.025,at_cap,failed+1),beta.ppf(.975,at_cap+1,failed)],
                restricted_mean_seconds=restricted_mean(event_mean),
                rounding=[restricted_mean(event_mean-half_unit),restricted_mean(event_mean+half_unit)])


if __name__ == "__main__":
    assert classify(1800,1800,"administrative_cap") == (True,"lower_bound")
    assert classify(1800,1800,"documented_intolerance") == (True,"exact")
    assert classify(1100,1800,"documented_intolerance") == (False,"exact")
    assert classify(1100,1800,"mechanical_stop") == (None,"lower_bound")
    for args in [(2000,1800,"unknown"),(1200,1800,"administrative_cap"),(float("nan"),1800,"unknown")]:
        try:
            classify(*args)
        except ValueError:
            continue
        raise AssertionError("Invalid observation accepted")
    print(json.dumps(dict(
        clark2018_ep=paired_bounds(9,306,282,56,52,.5),
        clark2018_wep=paired_bounds(9,18.3,14.7,4.1,4.9,.05),
        clark2019_ep=paired_bounds(14,287,256,46,52,.5),
        clark2019_hold=capped_summary(14,5,1193,1800,.5)),indent=2))
