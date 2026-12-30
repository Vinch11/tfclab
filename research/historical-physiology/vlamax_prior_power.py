"""Internal, subject-held-out Harnish A1 prior-power pilot. Research only."""
from hashlib import sha256
import json
from math import ceil
import sys

import numpy as np
from scipy.stats import binomtest

from vlamax_reference_audit import read_source
from vlamax_transport import positive


def split_pairs(rows):
    visits = {}
    for row in rows:
        key, visit = row["Subj #"].strip(), row["Session"]
        sessions = visits.setdefault(key, {})
        if not key or visit not in ("1", "2") or visit in sessions:
            raise ValueError("Invalid or duplicate visit")
        sessions[visit] = row
    if len(visits) != 30:
        raise ValueError("Expected 30 participants")
    keys = sorted(visits, key=lambda k: sha256(("Harnish-A1-step10-v1|" + k).encode()).hexdigest())
    pairs = []
    for key in keys:
        first, second = visits[key].get("1", {}), visits[key].get("2", {})
        case = (positive(first.get("Avg W/kg")), positive(first.get("VLamax")),
                positive(second.get("VLamax")))
        if None in case:
            raise ValueError("Incomplete paired measurements")
        pairs.append(case)
    return np.split(np.array(pairs), [10, 20])


def error_summary(prediction, reference):
    error = prediction - reference
    return dict(mae=float(np.mean(abs(error))), median_abs=float(np.median(abs(error))),
                rmse=float(np.sqrt(np.mean(error**2))), bias=float(np.mean(error)))


def evaluate(train, calibration, test):
    x, _, y = train.T
    centered = x - x.mean()
    if centered @ centered == 0:
        raise ValueError("Constant training predictor")
    slope = float(centered @ (y - y.mean()) / (centered @ centered))
    intercept = float(y.mean() - slope * x.mean())
    cal_errors = abs(intercept + slope * calibration[:, 0] - calibration[:, 2])
    rank = ceil(0.9 * (len(cal_errors) + 1))
    if rank > len(cal_errors):
        raise ValueError("Too few calibration subjects")
    half = float(np.sort(cal_errors)[rank - 1])
    power, previous, reference = test.T
    prediction = intercept + slope * power
    low, high = prediction - half, prediction + half
    hits = int(np.sum((low <= reference) & (reference <= high)))
    ci = binomtest(hits, len(test)).proportion_ci(confidence_level=0.95, method="exact")
    return dict(n=[len(train), len(calibration), len(test)], slope=slope, intercept=intercept,
                power=error_summary(prediction, reference), mean=error_summary(y.mean(), reference),
                persistence=error_summary(previous, reference), width=2 * half, hits=hits,
                coverage_ci=list(ci), negative_lower=int(np.sum(low < 0)),
                outside_training=int(np.sum((power < x.min()) | (power > x.max()))))


if __name__ == "__main__":
    print(json.dumps(evaluate(*split_pairs(read_source(sys.argv[1]))), allow_nan=False, indent=2))
