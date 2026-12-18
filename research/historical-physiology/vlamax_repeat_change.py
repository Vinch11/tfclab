"""Research only: distinguish paired observations from bounds on retest flags."""
import json
from math import floor, isfinite, sqrt
import sys

from scipy.stats import beta

from vlamax_transport import metrics, read_test


def upper_from_observed_count(k, n):
    if type(n) is not int or type(k) is not int or n < 1 or not 0 <= k <= n:
        raise ValueError("Invalid observed binomial count")
    return 1.0 if k == n else float(beta.ppf(0.95, k + 1, n - k))


def moment_bound(n, bias, low, high, *, bias_round, limit_round, multiplier, threshold):
    """Upper bound only; errors may be printed at different precision from the bias."""
    if type(n) is not int or n < 2:
        raise ValueError("At least two independent pairs required")
    if not all(map(isfinite, (bias, low, high, bias_round, limit_round, multiplier, threshold))):
        raise ValueError("Nonfinite summary")
    if low > high or min(bias_round, limit_round) < 0 or min(multiplier, threshold) <= 0:
        raise ValueError("Invalid bounds, multiplier or threshold")
    if abs(bias - (low + high) / 2) > bias_round + limit_round + 1e-12:
        raise ValueError("Rounding does not reconcile bias and symmetric agreement limits")
    sd_max = (high - low + 2 * limit_round) / (2 * multiplier)
    ss_max = (n - 1) * sd_max ** 2 + n * (abs(bias) + bias_round) ** 2
    return dict(sd_upper=sd_max, sum_squares_upper=ss_max,
                maximum_absolute_difference_upper=sqrt(ss_max),
                exceedance_count_upper=min(n, floor(ss_max / threshold ** 2)))


def analyze(xml_path):
    pairs, exclusions = read_test(xml_path)
    if len(pairs) != 30 or exclusions:
        raise ValueError("Unexpected Harnish A1 pairs")
    limits = metrics(pairs[:, 1] - pairs[:, 2])["loa"]
    threshold = max(map(abs, limits))
    return dict(harnish_n=len(pairs), harnish_threshold=threshold,
                adam_fig1_T1_T2=moment_bound(23, -0.002, -0.12, 0.11, bias_round=0.0005,
                                             limit_round=0.005, multiplier=1.96,
                                             threshold=threshold),
                design_only_zero_of_23_upper=upper_from_observed_count(0, 23),
                design_only_zero_of_29_upper=upper_from_observed_count(0, 29))


if __name__ == "__main__":
    print(json.dumps(analyze(sys.argv[1]), indent=2, allow_nan=False))
