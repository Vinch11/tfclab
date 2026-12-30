"""Freeze 100 m blood-rate models and compare the matched constant to external moments."""
import argparse
import json
from math import hypot, sqrt

import numpy as np
from scipy.stats import linregress

from external_running_pilot import TARGETS, load_xlsx, valid


def constant_rmse(constant, average, sd, n):
    if n < 2 or sd < 0:
        raise ValueError("Require a sample SD and n >= 2")
    return hypot(constant - average, sd * sqrt((n - 1) / n))


def analyze(rows):
    if len(rows) != 16 or len({r["ID"] for r in rows}) != 16 or any(r["ID"] is None for r in rows):
        raise ValueError("Unexpected development cohort")
    def column(key):
        if not all(valid(row[key]) for row in rows):
            raise ValueError(f"Incomplete or invalid {key}")
        return np.array([r[key] for r in rows])
    speed = 100 / column("t_test_LB_2")
    design = np.column_stack((np.ones(len(rows)), speed))
    result = {}
    for key in TARGETS:
        target = column(key + "_3")
        coefficients, _, rank, _ = np.linalg.lstsq(design, target, rcond=None)
        if rank != 2:
            raise ValueError("Rank-deficient design")
        fit = linregress(speed, target)
        np.testing.assert_allclose(coefficients, [fit.intercept, fit.slope], atol=1e-12, rtol=0)
        constant = float(target.mean())
        np.testing.assert_allclose(constant_rmse(constant, constant, target.std(ddof=1), len(rows)),
                                   np.sqrt(np.mean((target-constant)**2)), atol=1e-12, rtol=0)
        result[key] = dict(constant=constant, intercept=fit.intercept, slope=fit.slope)
        if key == "Vlamax_LB_tpmax_35":
            # Second running visit, Quittmann 2021: reported mean and sample SD, n=18.
            result[key]["external_constant_bias"] = constant - .71
            result[key]["external_constant_rmse"] = constant_rmse(constant, .71, .16, 18)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook")
    print(json.dumps(analyze(load_xlsx(parser.parse_args().workbook)), indent=2))
