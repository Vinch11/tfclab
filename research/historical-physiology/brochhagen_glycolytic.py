#!/usr/bin/env python3
"""Frozen Brochhagen & Hoppe 2025 RS lactate falsification. Aggregate-only."""
import argparse
import hashlib
import json
import math
from collections import Counter
from pathlib import Path

import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

SHA = "ce5bfb38f92af8f49d9f19dedda1d5f71136f39f9c3d8943a1a364813d4199e4"
MODELS = {"B0": (), "B1": (0,), "B2": (0, 1), "B3": (4,), "B4": (1,), "M1": (0, 1, 2, 3)}


def rows(ws, nheader, expected):
    r = list(ws.values)
    for row, col, label in expected:
        if r[row][col] != label:
            raise ValueError("unexpected header")
    out = {}
    for v in r[nheader:]:
        k = v[0]
        if type(k) is not int or k in out:
            raise ValueError("missing or duplicate study key")
        out[k] = v
    if len(out) != 12:
        raise ValueError("unexpected subject count")
    return out


def load(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != SHA:
        raise ValueError("source hash mismatch")
    w = load_workbook(path, read_only=True, data_only=True)
    ant = rows(w["Anthropometric characteristics"], 1,
               [(0, 1, "Age (y)"), (0, 3, "Body mass (kg)")])
    aer = rows(w["Interval Shuttle Run Test"], 1, [(0, 1, "VO2peak (ml/min/kg)")])
    rs = rows(w["Repeated sprints"], 2,
              [(0, 1, "Vpeak (m/s)"), (0, 2, "ACCpeak (m/s2)"), (0, 3, "DECpeak (m/s2)"),
               (0, 6, "Lactatepre (mmol/l)"), (0, 7, "Lactatepeak (mmol/l)"),
               (0, 27, "Excluding breaks"), (1, 29, "WANA MPM (kJ)")])
    if not ant.keys() == aer.keys() == rs.keys():
        raise ValueError("unmatched study keys")
    usable, excluded = [], Counter()
    for k in sorted(ant):
        a, b, r = ant[k], aer[k], rs[k]
        age, mass, vo2, peak, acc, dec, pre, post, wana = (
            a[1], a[3], b[1], r[1], r[2], r[3], r[6], r[7], r[29])
        if not all(type(v) in (float, int) and math.isfinite(v)
                   for v in (age, mass, vo2, peak, acc, dec, pre, post, wana)):
            excluded["non_numeric"] += 1
        elif not 18 <= age <= 30:
            excluded["age"] += 1
        elif min(mass, vo2, peak, acc, abs(dec)) <= 0 or min(pre, post, wana) < 0 or post < pre:
            excluded["invalid"] += 1
        else:
            usable.append([peak, vo2, acc, abs(dec), wana/mass, post-pre])
    return np.asarray(usable), dict(excluded)


def predict(X, y, cols, train, i):
    mu = y[train].mean()
    if not cols:
        return mu
    x = X[:, cols]
    zmu, zsd = x[train].mean(axis=0), x[train].std(axis=0)
    zsd = np.where(zsd == 0, 1, zsd)
    z = (x[train]-zmu)/zsd
    coef = np.linalg.solve(z.T@z+np.eye(len(cols)), z.T@(y[train]-mu))
    return mu + ((x[i]-zmu)/zsd)@coef


def evaluate(a, excluded):
    n = len(a)
    out = {"n": n, "excluded": excluded, "scope": "contemporaneous repeated shuttle sprints; not historical or glycolytic flux"}
    if n < 8:
        return {**out, "reason": "fewer than eight complete adults"}
    X, y = a[:, :-1], a[:, -1]
    ids = np.arange(n)
    errors, stats = {}, {}
    for model, cols in MODELS.items():
        p, q = [], []
        for i in ids:
            tr = ids[ids != i]
            p.append(predict(X, y, cols, tr, i))
            ca = sorted(abs(predict(X, y, cols, tr[tr != j], j)-y[j]) for j in tr)
            q.append(ca[min(len(ca), math.ceil(.90*(len(ca)+1)))-1])
        e, q = np.asarray(p)-y, np.asarray(q)
        ae = abs(e)
        errors[model] = ae
        c = int(sum(ae <= q))
        stats[model] = {
            "mae": float(ae.mean()), "rmse": float(np.sqrt(np.mean(e**2))),
            "bias": float(e.mean()), "within_1": int(sum(ae <= 1)),
            "covered": c, "coverage_ci95_descriptive": [
                float(beta.ppf(.025, c, n-c+1)) if c else 0.,
                float(beta.ppf(.975, c+1, n-c)) if c < n else 1.],
            "median_width": float(np.median(2*q))}
    best = min((m for m in MODELS if m != "M1"), key=lambda m: (stats[m]["mae"], m))
    m, b = stats["M1"], stats[best]
    gain = (b["mae"]-m["mae"])/b["mae"] if b["mae"] > 0 else None
    improved = int(sum(errors["M1"] < errors[best]))
    return {**out, "models": stats, "best_baseline": best, "relative_gain": gain,
            "strictly_improved": improved, "gates": {
                "mae": m["mae"] <= 1., "bias": abs(m["bias"]) <= .5,
                "within_1": m["within_1"]/n >= .8,
                "gain": gain is not None and gain >= .15,
                "improvement": improved/n >= 2/3,
                "coverage": m["covered"]/n >= .8, "width": m["median_width"] <= 4.}}


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("workbook")
    args = p.parse_args()
    print(json.dumps(evaluate(*load(args.workbook)), indent=2, sort_keys=True, allow_nan=False))
