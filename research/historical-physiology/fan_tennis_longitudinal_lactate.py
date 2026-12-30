"""Frozen exploratory Fan 2025 transfer. Aggregate output only; no individual data."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

SHA256 = "65100daa9e0631bf62eacc22d2e1f036da0487deb80c3b8cf67d31d5c410fb22"
FEATURES = {"B0": (), "B1": (0,), "B2": (1,), "B3": (0, 1), "M1": (0, 1, 2)}
BLOCKS = (("RSG", 5, 6, 7, 8, 21), ("HIIT", 28, 29, 30, 31, 44))


def read(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != SHA256:
        raise ValueError("Unexpected source hash")
    wb = load_workbook(path, data_only=True)
    ws = wb["Sheet1"]
    X, Y, L, groups = [], [], [], []
    counts = {}
    seen = set()
    for arm, time_row, header, detail, start, end in BLOCKS:
        assert ws.cell(time_row, 9).value == "PRE"
        assert ws.cell(time_row, 25).value == "POST"
        assert ws.cell(header, 2).value == arm
        assert ws.cell(header, 10).value == "Maximal completed level"
        assert ws.cell(header, 12).value == "RSAbest(s)"
        assert ws.cell(header, 13).value == "Sdec(%)"
        assert ws.cell(detail, 3).value == "Age(year)"
        assert "[La]" in ws.cell(detail, 18).value
        assert ws.cell(detail, 18).value == ws.cell(detail, 34).value
        counts[arm] = {"listed": 0, "adult_complete": 0}
        for row in range(start, end + 1):
            key = ws.cell(row, 2).value
            if type(key) is not int or (arm, key) in seen:
                raise ValueError("Missing or repeated arm-scoped key")
            seen.add((arm, key))
            counts[arm]["listed"] += 1
            age, ht, rsa, dec, la0, la1 = [ws.cell(row, c).value for c in (3, 10, 12, 13, 18, 34)]
            if not all(type(v) in (float, int) and math.isfinite(v) for v in (age, ht, rsa, dec, la1)):
                continue
            if age < 18 or min(ht, rsa, la1) <= 0 or dec < 0:
                continue
            X.append([rsa, ht, dec])
            Y.append(la1)
            L.append(la0 if type(la0) in (int, float) and math.isfinite(la0) else math.nan)
            groups.append(arm)
            counts[arm]["adult_complete"] += 1
    return np.array(X), np.array(Y), np.array(L), np.array(groups), counts


def predict(X, Y, train, test, model):
    if not FEATURES[model]:
        return np.full(len(test), np.median(Y[train]))
    xt, xv = X[train][:, FEATURES[model]], X[test][:, FEATURES[model]]
    mean, std = xt.mean(axis=0), xt.std(axis=0)
    std = np.where(std > 0, std, 1.)
    z, v = (xt - mean) / std, (xv - mean) / std
    mu = Y[train].mean()
    coef = np.linalg.solve(z.T @ z + np.eye(z.shape[1]), z.T @ (Y[train] - mu))
    return mu + v @ coef


def radius(X, Y, train, model):
    errors = []
    for i in train:
        pred = predict(X, Y, train[train != i], np.array([i]), model)[0]
        errors.append(abs(Y[i] - pred))
    rank = math.ceil((len(errors) + 1) * .9)
    return sorted(errors)[rank - 1] if rank <= len(errors) else math.inf


def cp(k, n):
    return [float(beta.ppf(.025, k, n-k+1)) if k else 0.,
            float(beta.ppf(.975, k+1, n-k)) if k < n else 1.]


def metrics(y, p, widths):
    err = p-y
    finite = np.isfinite(widths)
    covered = int(np.sum((abs(err) <= widths) & finite))
    n = len(y)
    return {"n": n, "mae": float(abs(err).mean()), "bias": float(err.mean()),
            "within_1": int(np.sum(abs(err) <= 1)),
            "coverage_n": int(finite.sum()), "covered": covered if finite.all() else None,
            "coverage_ci95": cp(covered, n) if finite.all() else None,
            "median_width": float(2*np.median(widths)) if finite.all() else None}


def evaluate(X, Y, L, splits):
    test_order = np.concatenate([test for _, test in splits])
    y = Y[test_order]
    out, errors = {}, {}
    for model in FEATURES:
        p = np.concatenate([predict(X, Y, train, test, model) for train, test in splits])
        w = np.concatenate([np.full(len(test), radius(X, Y, train, model)) for train, test in splits])
        out[model] = metrics(y, p, w)
        errors[model] = abs(p-y)
    best = min(("B0", "B1", "B2", "B3"), key=lambda m: out[m]["mae"])
    m = out["M1"]
    gain = 1-m["mae"]/out[best]["mae"] if out[best]["mae"] > 0 else None
    improved = int(np.sum(errors["M1"] < errors[best]))
    criteria = {"mae_le_1": m["mae"] <= 1, "gain_ge_15pct": gain is not None and gain >= .15,
                "improved_ge_2_3": improved / len(y) >= 2/3, "abs_bias_le_half": abs(m["bias"]) <= .5,
                "within_1_ge_80pct": m["within_1"]/len(y) >= .8,
                "coverage_ge_80pct": m["covered"]/len(y) >= .8 if m["covered"] is not None else None,
                "width_le_4": m["median_width"] <= 4 if m["median_width"] is not None else None}
    out["comparison"] = {"best_standard": best, "relative_gain": gain, "strictly_improved": improved,
                         "criteria": criteria, "exploratory_pass": all(v is True for v in criteria.values())}
    if np.isfinite(L[test_order]).all():
        out["LAB_persistence"] = metrics(y, L[test_order], np.full(len(y), math.inf))
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("xlsx")
    args = parser.parse_args()
    X,Y,L,G,counts = read(args.xlsx)
    n = len(Y)
    result = {"sha256": SHA256, "published_n": 30, "admitted": n, "counts": counts,
              "scope": "tennis, protocol concentration; no physiological or coach admission"}
    if n >= 12:
        idx = np.arange(n)
        result["LOAO"] = evaluate(X,Y,L,[(idx[idx!=i], np.array([i])) for i in idx])
        result["held_arm"] = {}
        for arm in ("RSG", "HIIT"):
            train, test = idx[G != arm], idx[G == arm]
            if len(train) >= 12 and len(test) >= 8:
                result["held_arm"][arm] = evaluate(X,Y,L,[(train,test)])
    print(json.dumps(result, indent=2, sort_keys=True, allow_nan=False))


if __name__ == "__main__":
    main()
