"""Reproduce the aggregate Vesterinen 2016 table 3 contrast, with no athlete data."""
from math import hypot, isclose
from scipy.stats import t, ttest_ind_from_stats


def welch_change(mean_a, sd_a, n_a, mean_b, sd_b, n_b):
    difference = mean_a - mean_b
    se = hypot(sd_a / n_a**0.5, sd_b / n_b**0.5)
    variance_a = sd_a**2 / n_a
    variance_b = sd_b**2 / n_b
    df = se**4 / (variance_a**2 / (n_a - 1) + variance_b**2 / (n_b - 1))
    margin = t.ppf(.975, df) * se
    return difference, difference - margin, difference + margin, df


if __name__ == "__main__":
    guided = (2.1, 2.0, 13)
    planned = (1.1, 2.7, 18)
    delta, low, high, df = welch_change(*guided, *planned)
    test = ttest_ind_from_stats(*guided, *planned, equal_var=False)
    assert isclose(test.statistic, delta * t.ppf(.975, df) / (high - delta))
    reverse = welch_change(*planned, *guided)
    assert isclose(reverse[1], -high) and isclose(reverse[2], -low)
    print(f"Difference {delta:.4f} pp; 95% CI [{low:.4f}, {high:.4f}]; df={df:.4f}")
