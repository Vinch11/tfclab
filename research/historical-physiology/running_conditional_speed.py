"""Does T2 sprint speed add to a prior running lactate reference? Aggregate output only."""
import argparse
import json

import numpy as np
from scipy.stats import t

from external_running_pilot import TARGETS, load_xlsx, stats, valid


def heldout_interval(design, target, i):
    train = np.arange(len(target)) != i
    x, y = design[train], target[train]
    beta, _, rank, _ = np.linalg.lstsq(x, y, rcond=None)
    if rank != x.shape[1]:
        raise ValueError("Rank-deficient fold; stop rather than substitute")
    df = len(y) - rank
    residual_sd = np.linalg.norm(y - x @ beta) / np.sqrt(df)
    subject = design[i]
    leverage = subject @ np.linalg.solve(x.T @ x, subject)
    prediction = subject @ beta
    margin = t.ppf(.95, df) * residual_sd * np.sqrt(1 + leverage)
    return prediction, prediction - margin, prediction + margin


def verify(design, target):
    # Independent deleted-residual identities, using the full-data QR projection.
    q, _ = np.linalg.qr(design)
    h = (q @ q.T)[0, 0]
    residuals = target - q @ (q.T @ target)
    prediction = target[0] - residuals[0] / (1 - h)
    df = len(target) - design.shape[1] - 1
    sse = residuals @ residuals - residuals[0]**2 / (1 - h)
    margin = t.ppf(.95, df) * np.sqrt(sse / (df * (1 - h)))
    result = heldout_interval(design, target, 0)
    np.testing.assert_allclose(result, [prediction, prediction-margin, prediction+margin],
                               rtol=0, atol=1e-10)
    altered = target.copy()
    altered[0] += 10
    np.testing.assert_array_equal(result, heldout_interval(design, altered, 0))


def summary(pred, target):
    out = stats(pred - target)
    return {k: out[k] for k in ("mae", "bias", "rmse")}


def analyze(rows):
    if len(rows) != 16 or len({r["ID"] for r in rows}) != 16 or any(r["ID"] is None for r in rows):
        raise ValueError("Unexpected cohort membership")
    def column(key):
        if not all(valid(row[key]) for row in rows):
            raise ValueError(f"Incomplete or invalid {key}")
        return np.array([r[key] for r in rows], dtype=float)
    speed = 100 / column("t_test_LB_2")
    results = {}
    for key in TARGETS:
        prior, target = column(key + "_2"), column(key + "_3")
        scores = {"P": summary(prior, target)}
        errors = {}
        for name, columns in [("L", [prior]), ("LV", [prior, speed])]:
            design = np.column_stack([np.ones(len(rows)), *columns])
            verify(design, target)
            pred, low, high = np.array([heldout_interval(design, target, i)
                                        for i in range(len(rows))]).T
            scores[name] = dict(**summary(pred, target),
                                covered=int(np.sum((low <= target) & (target <= high))),
                                median_width=float(np.median(high-low)))
            errors[name] = np.abs(pred-target)
        delta = errors["LV"] - errors["L"]
        scores["better_worse_equal"] = [int(np.sum(delta < -1e-12)), int(np.sum(delta > 1e-12)),
                                        int(np.sum(np.abs(delta) <= 1e-12))]
        results[key] = scores
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("xlsx")
    print(json.dumps(analyze(load_xlsx(parser.parse_args().xlsx)), indent=2, allow_nan=False))
