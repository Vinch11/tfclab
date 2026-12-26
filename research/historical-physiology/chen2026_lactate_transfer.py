"""Exploratory temporal transfer only. Outputs aggregate metrics; no individual rows.
Protocol: chen2026_lactate_transfer_protocol.md. Source Chen et al., PeerJ
14:e21296 (2026), https://doi.org/10.7717/peerj.21296, CC BY 4.0.
Official OA files PMC13256049.1 supplemental information 2 and 3.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
from collections import Counter

import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

XLSX_SHA = "86813154372cc9d9abd818203d92dd707952c789b27924f3ecfe81d1c0eebe49"
CODEBOOK_SHA = "26856a137320971fb10c57a442e6cf0aef82b43d1be53a76e0193bed24bcaa94"
MODELS = {"B0": (), "B1": (0,), "B2": (1,), "B3": (0, 1),
          "M1": (0, 1, 2), "LAB": None}


def require_hash(path, expected):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != expected:
        raise ValueError("unexpected source hash")


def read_pairs(path, codebook):
    require_hash(path, XLSX_SHA)
    require_hash(codebook, CODEBOOK_SHA)
    wb = load_workbook(path, read_only=True, data_only=True)
    if wb.sheetnames != ["date"]:
        raise ValueError("unexpected sheet schema")
    rows = list(wb["date"].values)
    wb.close()
    h, raw = rows[0], rows[1:]
    cols = ("Group", "Age", "PP0", "ap0", "pd0", "Pre_ΔBLa", "Post_ΔBLa",
            "Pre_BLa_Rest", "Pre_BLa_Post", "Post_BLa_Rest", "Post_BLa_Post")
    if len(set(h)) != len(h) or any(c not in h for c in cols):
        raise ValueError("unexpected/missing headers")
    if len(set(raw)) != len(raw):
        raise ValueError("duplicate complete rows; pairing ambiguous")
    rejected = Counter()
    accepted = []
    for row in raw:
        v = dict(zip(h, row))
        if v["Group"] not in (1, 2):
            rejected["unmapped_arm"] += 1
            continue
        if not isinstance(v["Age"], (int, float)) or not 18 <= v["Age"] <= 25:
            rejected["outside_article_age_eligibility"] += 1
            continue
        try:
            q = np.array([v[c] for c in cols[2:]], dtype=float)
        except (TypeError, ValueError):
            rejected["missing_or_nonnumeric"] += 1
            continue
        if not np.all(np.isfinite(q)):
            rejected["nonfinite"] += 1
            continue
        pp, ap, fi, pre, post, rest0, end0, rest1, end1 = q
        # Supplement figure 3 confirms W, W, percent decline; Fig 4 mmol/L.
        if not (pp >= ap > 0 and 0 <= fi <= 100 and min(rest0, end0, rest1, end1) >= 0):
            rejected["invalid_units_or_range"] += 1
            continue
        # Published delta is target; tolerance is half a tenth plus float slack.
        if abs(end0-rest0-pre) > .051 or abs(end1-rest1-post) > .051:
            rejected["inconsistent_lactate_delta"] += 1
            continue
        # All variables on one individual pre/post row, no cross-file join.
        accepted.append((pp, ap, fi, pre, post, int(v["Group"])))
    a = np.array(accepted, dtype=float)
    qc = {"source_rows": len(raw), "admitted": len(a), "excluded": dict(rejected),
          "group_counts": {str(k): int(sum(a[:, 5] == k)) for k in (1, 2)} if len(a) else {}}
    return a, qc


def predict(a, train, test, model):
    if model == "LAB":
        return a[test, 3].copy()
    y = a[train, 4]
    cols = MODELS[model]
    if not cols:
        return np.full(len(test), np.median(y))
    x = a[np.ix_(train, cols)]
    t = a[np.ix_(test, cols)]
    mu = x.mean(axis=0)
    sd = x.std(axis=0)
    sd = np.where(sd > 0, sd, 1)
    z = (x - mu) / sd
    q = (t - mu) / sd
    coef = np.linalg.solve(z.T @ z + np.eye(len(cols)), z.T @ (y - y.mean()))
    return y.mean() + q @ coef


def radius(a, train, model):
    errs = []
    for i in train:
        cal = train[train != i]
        if len(cal) < 1:
            return math.inf
        errs.append(abs(float(predict(a, cal, np.array([i]), model)[0]) - a[i, 4]))
    rank = math.ceil((len(errs)+1)*.9)
    return float(np.sort(errs)[rank-1]) if rank <= len(errs) else math.inf


def exact_ci(k, n):
    return [float(beta.ppf(.025, k, n-k+1)) if k else 0.,
            float(beta.ppf(.975, k+1, n-k)) if k < n else 1.]


def metrics(y, pred, rad):
    e = pred - y
    ae = np.abs(e)
    finite = np.isfinite(rad)
    cov = int(sum(ae[finite] <= rad[finite]))
    nf = int(sum(finite))
    return {"n": len(y), "mae": float(ae.mean()), "rmse": float(np.sqrt(np.mean(e**2))),
            "bias": float(e.mean()), "within_1": int(sum(ae <= 1)),
            "interval_finite": nf, "covered_finite": cov,
            "coverage_finite": cov/nf if nf else None,
            "coverage_ci95": exact_ci(cov, nf) if nf else None,
            "mean_finite_width": float(2*rad[finite].mean()) if nf else None}


def evaluate(a, folds):
    y = np.concatenate([a[te, 4] for _, te in folds])
    results, errors = {}, {}
    for model in MODELS:
        pred = np.concatenate([predict(a, tr, te, model) for tr, te in folds])
        rad = np.concatenate([np.repeat(radius(a, tr, model), len(te)) for tr, te in folds])
        results[model] = metrics(y, pred, rad)
        errors[model] = abs(pred-y)
    best = min(("B0", "B1", "B2", "B3"), key=lambda m: results[m]["mae"])
    m = results["M1"]
    gain = (results[best]["mae"]-m["mae"])/results[best]["mae"] if results[best]["mae"] > 0 else None
    improved = int(sum(errors["M1"] < errors[best]))
    checks = {"mae_le_1": m["mae"] <= 1,
              "gain_ge_15pct": gain is not None and gain >= .15,
              "improved_ge_two_thirds": improved/len(y) >= 2/3,
              "abs_bias_le_half": abs(m["bias"]) <= .5,
              "within_1_ge_80pct": m["within_1"]/len(y) >= .8,
              "coverage_ge_80pct": m["interval_finite"] == len(y) and m["covered_finite"]/len(y) >= .8,
              "width_le_4": m["interval_finite"] == len(y) and m["mean_finite_width"] <= 4}
    return {"models": results, "best_standard": best, "candidate_relative_mae_gain": gain,
            "candidate_individually_improved": improved, "criteria": checks,
            "criteria_met": int(sum(checks.values()))}


def run(a, qc):
    result = {"qc": qc, "exploratory_only": True, "scientific_admission": False}
    if len(a) < 12:
        result["status"] = "insufficient_pairs"
        return result
    all_idx = np.arange(len(a))
    result["loao"] = evaluate(a, [(all_idx[all_idx != i], np.array([i])) for i in all_idx])
    for arm in (1, 2):
        te = all_idx[a[:, 5] == arm]
        tr = all_idx[a[:, 5] != arm]
        result[f"heldout_arm_{arm}"] = evaluate(a, [(tr, te)]) if min(len(tr),len(te)) >= 8 else {"status": "insufficient_pairs"}
    result["baseline_followup_lactate_abs_change_median"] = float(np.median(abs(a[:, 4]-a[:, 3])))
    return result


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("xlsx")
    p.add_argument("codebook")
    args = p.parse_args()
    pairs, qc = read_pairs(args.xlsx, args.codebook)
    print(json.dumps(run(pairs, qc), indent=2, sort_keys=True, allow_nan=False))
