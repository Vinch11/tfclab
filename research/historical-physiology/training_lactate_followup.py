"""Persistence of the baseline blood reference. Hommel et al. 2019, table 2."""
from decimal import Decimal
from math import hypot, isclose, sqrt
from statistics import mean, stdev


def rounded_bias(before, after):
    a, b = Decimal(before), Decimal(after)
    radius = sum(Decimal(1).scaleb(x.as_tuple().exponent) / 2 for x in (a, b))
    return a - b, max(Decimal(0), abs(a - b) - radius)


def paired_rmse(bias, change_sd, n):
    if n < 2 or change_sd < 0:
        raise ValueError("Need paired sample SD and n >= 2")
    return hypot(bias, sqrt((n - 1) / n) * change_sd)


if __name__ == "__main__":
    # Arithmetic controls only. No subject records from the study.
    sample = [-1., 2., 3., -4.]
    assert isclose(paired_rmse(mean(sample), stdev(sample), len(sample)),
                   sqrt(mean(x*x for x in sample)))
    assert rounded_bias(".74", ".75") == (Decimal("-.01"), Decimal(0))
    assert rounded_bias(".76", ".63")[1] == Decimal(".12")
    for group, values in {"SIT": (".76", ".67", ".63", ".63"),
                          "ET": (".75", ".76", ".74", ".74"),
                          "CG": (".75", ".75", ".73", ".75")}.items():
        for week, value in zip((2, 4, 6), values[1:], strict=True):
            bias, lower = rounded_bias(values[0], value)
            print(group, week, bias, lower)
    print("SIT W2 RMSE from rounded paired moments:", paired_rmse(.08, .05, 10))
