"""Exploratory sprint-only cycling VLamax study, Porter & Langley 2025.

CC BY data DOI 10.24339/4bd8b419-8a64-4975-b394-6dc17b990255.
Locked design: docs/historical-physiology-external-cycling-protocol.md.
Produces aggregate statistics only; not a prescription model.
"""
import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import numpy as np
from external_running_pilot import stats

EXPECTED_HASH = "39c8030fa1c218bd8f7f4242df7f9f5c8016625ed13efb743bf739f10574c603"
DURATIONS = (10, 15, 30)


def number(row, field):
    try:
        x = float(row[field])
        return x if math.isfinite(x) and x > 0 else None
    except (ValueError, KeyError, TypeError):
        return None


def load_csv(path):
    content = Path(path).read_bytes()
    if hashlib.sha256(content).hexdigest() != EXPECTED_HASH:
        raise ValueError("file hash differs from frozen source")
    reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig"), newline=""))
    rows = [r for r in reader if (r.get("Participant") or "").strip().isdigit()]
    ids = [int(r["Participant"]) for r in rows]
    if len(set(ids)) != len(ids) or set(ids) != set(range(1, 14)):
        raise ValueError("expected 13 unique participant rows")
    return rows


def leave_one_out(x, y):
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    if len(y) < 5 or x.shape != (len(y), 2) or not np.isfinite(x).all() or not np.isfinite(y).all():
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
        slope = float(np.dot(xtr[:, 0]-xbar[0], ytr-ybar)/np.sum((xtr[:, 0]-xbar[0])**2))
        slopes.append(slope)
        b = ybar + slope*(x[i, 0]-xbar[0])
        z = (xtr-xbar)/sd
        beta = np.linalg.solve(z.T@z + np.eye(2), z.T@(ytr-ybar))
        preds["mean"].append(float(ybar))
        preds["linear"].append(float(b))
        preds["ridge"].append(float(ybar + ((x[i]-xbar)/sd)@beta))
        outside += int(b < min(ytr) or b > max(ytr))
    return {**{k: stats(np.array(v)-y) for k,v in preds.items()},
            "linear_slope_min": min(slopes), "linear_slope_max": max(slopes),
            "linear_outside_training_target_range": outside}


def summarize_source_units(rows, d, metric):
    mass = "Body Mass (Kg)"
    absolute = f"{d}s. {metric} (W)" if (d,metric)!=(15,"MP") else "15.MP (W)"
    relative = f"{d}s. {metric} (W.kg)"
    errors = []
    for r in rows:
        w, kg, rel = number(r,absolute), number(r,mass), number(r,relative)
        if all(v is not None for v in (w,kg,rel)):
            errors.append(rel - w/kg)
    return stats(errors)


def analyze(rows):
    result = {"n_total":len(rows), "by_duration":{}, "paired_protocol_differences":{}}
    for d in DURATIONS:
        columns = [f"{d}s. MP (W.kg)", f"{d}s. PP (W.kg)", f"{d}s. V̇Lamax"]
        vals = [[number(r,c) for c in columns] for r in rows]
        complete = [v for v in vals if all(x is not None for x in v)]
        if len(complete) < 5:
            raise ValueError("too few complete participants")
        x = [v[:2] for v in complete]
        y = [v[2] for v in complete]
        refs = [v[2] for v in vals if v[2] is not None]
        result["by_duration"][str(d)] = {
            "n_complete":len(complete),"n_excluded":len(rows)-len(complete),
            "reference_n":len(refs),"reference_mean":float(np.mean(refs)),
            "reference_sd":float(np.std(refs,ddof=1)),
            "predictions":leave_one_out(x,y),
            "relative_mp_minus_absolute_over_mass":summarize_source_units(rows,d,"MP"),
            "relative_pp_minus_absolute_over_mass":summarize_source_units(rows,d,"PP")
        }
    for d in (15,30):
        pairs = [(number(r,"10s. V̇Lamax"),number(r,f"{d}s. V̇Lamax")) for r in rows]
        result["paired_protocol_differences"][f"{d}_minus_10"] = stats([b-a for a,b in pairs if a is not None and b is not None])
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv",help="original public participant CSV")
    args = parser.parse_args()
    print(json.dumps(analyze(load_csv(args.csv)),indent=2,allow_nan=False))
