"""Exploratory sprint-only prediction on Quittmann et al. 2019/2020.

Source: DOI 10.17632/ftrbvh82f6.1 (CC BY 4.0); Supplement_R1.xlsx.
Run with Python, numpy and openpyxl; output aggregate statistics only.
Protocol: docs/historical-physiology-external-pilot-protocol.md.
Not a production model, not an externally validated estimator.
"""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
import numpy as np
import openpyxl

EXPECTED_HASH = "bafce7a588750a5f0ce89ae4205455cf61b41ef0d8d354addbd2fe84d037ca7f"
TARGETS = ("Vlamax_LB_tinter", "Vlamax_LB_tpmax_35")


def valid(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value > 0


def stats(errors):
    errors = np.asarray(errors, dtype=float)
    if len(errors) < 2:
        raise ValueError("need at least two observations")
    bias = float(np.mean(errors))
    sd = float(np.std(errors, ddof=1))
    return dict(n=len(errors), mae=float(np.mean(abs(errors))),
                rmse=float(np.sqrt(np.mean(errors ** 2))), bias=bias, sd=sd,
                loa_low=bias-1.96*sd, loa_high=bias+1.96*sd,
                min=float(np.min(errors)), max=float(np.max(errors)))


def loo(x, y):
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    if x.shape != (len(y), 3) or len(y) < 5 or not np.isfinite(x).all() or not np.isfinite(y).all():
        raise ValueError("invalid design")
    preds = {k: [] for k in ("mean", "linear", "ridge")}
    slopes = []
    outside = 0
    for i in range(len(y)):
        mask = np.arange(len(y)) != i
        xtr, ytr = x[mask], y[mask]
        xbar, ybar = xtr.mean(axis=0), ytr.mean()
        sd = xtr.std(axis=0, ddof=0)
        if np.any(sd <= 0):
            raise ValueError("constant feature")
        # A: mean, B: single-feature least squares, C: standardized ridge.
        slopes.append(float(np.dot(xtr[:, 0]-xbar[0], ytr-ybar)
                           / np.sum((xtr[:, 0]-xbar[0])**2)))
        b = ybar + slopes[-1]*(x[i, 0]-xbar[0])
        z = (xtr-xbar)/sd
        beta = np.linalg.solve(z.T@z + np.eye(3), z.T@(ytr-ybar))
        c = float(ybar + ((x[i]-xbar)/sd)@beta)
        preds["mean"].append(float(ybar))
        preds["linear"].append(float(b))
        preds["ridge"].append(c)
        outside += int(b < min(ytr) or b > max(ytr))
    return {**{k: stats(np.array(v)-y) for k, v in preds.items()},
            "linear_slope_min": min(slopes), "linear_slope_max": max(slopes),
            "linear_outside_training_target_range": outside}


def analyze(data):
    ids = [r["ID"] for r in data]
    if len(set(ids)) != len(ids) or any(x is None for x in ids):
        raise ValueError("missing or duplicate participant ID")
    keys = ["t_test_LB_2", "vmax_T2", "vend_T2"] + [f"{t}_3" for t in TARGETS]
    complete = [r for r in data if all(valid(r[k]) for k in keys)]
    x = [[100/r["t_test_LB_2"], r["vmax_T2"], r["vend_T2"]] for r in complete]
    result = {"n_total": len(data), "n_complete": len(complete),
              "n_excluded": len(data)-len(complete), "prediction": {}, "repeatability": {}}
    for t in TARGETS:
        result["prediction"][t] = loo(x, [r[f"{t}_3"] for r in complete])
        pairs = [(r[f"{t}_2"], r[f"{t}_3"]) for r in data
                 if all(valid(r[f"{t}_{j}"]) for j in (2, 3))]
        s = stats([b-a for a,b in pairs])
        s["typical_error"] = s["sd"]/math.sqrt(2)
        s["reference_mean_t2"] = float(np.mean([a for a,b in pairs]))
        s["reference_mean_t3"] = float(np.mean([b for a,b in pairs]))
        result["repeatability"][t] = s
    comparable = [(r[f"{TARGETS[0]}_3"], r[f"{TARGETS[1]}_3"]) for r in data
                  if all(valid(r[f"{t}_3"]) for t in TARGETS)]
    result["alternative_minus_primary_t3"] = stats([b-a for a,b in comparable])
    return result


def load_xlsx(path):
    content = Path(path).read_bytes()
    if hashlib.sha256(content).hexdigest() != EXPECTED_HASH:
        raise ValueError("file hash differs from frozen source; do not silently substitute")
    wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True, read_only=True)
    it = iter(wb["Supplement_R1"].values)
    keys = next(it)
    data = [dict(zip(keys, row)) for row in it if row[0] is not None]
    wb.close()
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("xlsx", help="original public Supplement_R1.xlsx")
    args = parser.parse_args()
    print(json.dumps(analyze(load_xlsx(args.xlsx)), indent=2, allow_nan=False))
