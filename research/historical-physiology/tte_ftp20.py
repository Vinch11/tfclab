"""Aggregate evidence on the fixed 60-minute prediction at cycling FTP20 only."""
import json
from math import hypot, isfinite, sqrt


def from_sample_moments(n, mean_minutes, sample_sd):
    if type(n) is not int or n < 2:
        raise ValueError("Sample SD requires at least two people")
    if not isfinite(mean_minutes) or mean_minutes <= 0 or not isfinite(sample_sd) or sample_sd < 0:
        raise ValueError("Invalid TTE summary")
    bias = 60 - mean_minutes
    rmse = hypot(bias, sample_sd * sqrt((n - 1) / n))
    return dict(bias=bias, rmse=rmse, mae_bounds=[abs(bias), rmse])


def median_evidence(n, median_minutes, rounding_half_unit):
    """Lower bound on count of misses when the rounded median is outside the band."""
    if type(n) is not int or n < 1:
        raise ValueError("Expected a positive group size")
    if not isfinite(median_minutes) or median_minutes <= 0:
        raise ValueError("Invalid median")
    if not isfinite(rounding_half_unit) or rounding_half_unit < 0:
        raise ValueError("Invalid rounding bound")
    outside = abs(60 - median_minutes) - rounding_half_unit > 10
    return dict(median_signed_error=60 - median_minutes,
                minimum_misses=(n + 1) // 2 if outside else 0)


if __name__ == "__main__":
    # Publicly reported moments and median only. No subject records.
    borszcz = from_sample_moments(23, 50.9, 15.7)
    # Both published numbers are rounded to the nearest 0.1 min.
    borszcz["rmse_rounding_envelope"] = [
        from_sample_moments(23, 50.95, 15.65)["rmse"],
        from_sample_moments(23, 50.85, 15.75)["rmse"],
    ]
    print(json.dumps({"borszcz_2018": borszcz,
                      "sitko_2022_overall": median_evidence(87, 44, 0.5)}, indent=2))
