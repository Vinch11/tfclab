"""Research-only secondary analysis, registered in archacki_glycolytic_share_protocol.md.

Requires local official CC BY workbook. Outputs only aggregate results.
M4 (treadmill VO2max) unavailable; M0-M3 restricted screen, never admission.
"""
import argparse
import collections
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import openpyxl

SHA = "d13c5276322a320540d32efff337e94756fb621cd9345a9b6f85cf93882cfcdd"
GROUPS = ("EN", "S", "MIX")
MODELS = {"M0": (), "M1": (0,), "M2": (0, 1), "M3": (0, 1, 2)}
HEADERS = {
    1: "No.", 2: "Birth", 3: "Age", 4: "Group", 5: "Exam", 6: "Athlete",
    7: "Gender", 12: "Weight at Exam [kg]", 49: "PP [W]", 50: "MP [W]",
    53: "FI [W/s]", 61: "ATP EE [kJ]", 63: "Glycolitic EE [kJ]",
    65: "O2 EE [kJ]", 66: "Total EE [kJ]", 70: "Exam2", 71: "Athlete",
    125: "ATP EE [kJ]2", 127: "Glycolitic EE [kJ]2",
    129: "O2 EE [kJ]2", 130: "Total EE [kJ]2",
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def finite(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def share(row, columns):
    parts = [row[c - 1] for c in columns]
    if not all(finite(v) and v >= 0 for v in parts):
        return None
    phosphagen, glycolytic, oxygen, total = parts
    if total <= 0 or abs(sum(parts[:3]) - total) > max(.1, .001 * total):
        return None
    result = 100 * glycolytic / total
    return result if 0 <= result <= 100 else None


def load(path):
    require(hashlib.sha256(Path(path).read_bytes()).hexdigest() == SHA,
            "official workbook fingerprint mismatch")
    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    require(workbook.sheetnames == ["I-II EXAM"], "unexpected sheet layout")
    rows = list(workbook["I-II EXAM"].values)
    workbook.close()
    require(len(rows) == 51 and len(rows[0]) == 133, "unexpected workbook shape")
    require(all(rows[0][c - 1] == v for c, v in HEADERS.items()), "header mismatch")
    records = rows[1:]
    require(len({r[0] for r in records}) == 50, "unexpected source row identities")
    require(all(r[3] in GROUPS and r[4] == 1 and r[69] == 2 and
                isinstance(r[5], str) and r[5].strip() and r[5] == r[70] and
                r[6] == "M" and finite(r[2]) and r[2] > 0 and r[1] is not None
                for r in records), "unverified phase, identity, group, sex or age")
    require(collections.Counter(r[3] for r in records) == {"EN": 17, "S": 14, "MIX": 19},
            "source group counts mismatch")
    # Same code in distinct sport groups must be differentiated by metadata.
    by_code = collections.defaultdict(list)
    for r in records:
        by_code[r[5]].append(r)
    require(all(len({r[1] for r in rr}) == len(rr) for rr in by_code.values()),
            "unresolved repeated athlete code across group namespaces")
    key_counts = collections.Counter((r[3], r[5]) for r in records)
    require(sum(v > 1 for v in key_counts.values()) == 1, "unexpected ambiguity count")
    exclusions = collections.Counter()
    eligible = []
    for r in records:
        if r[2] < 18:
            exclusions["minor"] += 1
            continue
        if key_counts[r[3], r[5]] != 1:
            exclusions["ambiguous_pair"] += 1
            continue
        mass, pp, mp, fi = (r[c - 1] for c in (12, 49, 50, 53))
        target = share(r, (125, 127, 129, 130))
        persistence = share(r, (61, 63, 65, 66))
        if not (all(finite(v) and v > 0 for v in (mass, pp, mp, fi))
                and pp >= mp and target is not None):
            exclusions["incomplete_or_invalid_numeric"] += 1
            continue
        eligible.append((r[3], (mp / mass, pp / mass, fi / mass), target, persistence))
    return eligible, dict(exclusions)


def fit_predict(x, y, test):
    if x.shape[1] == 0:
        return np.full(len(test), y.mean())
    mu, sd = x.mean(axis=0), x.std(axis=0)
    require(np.all(sd > 0), "constant training predictor")
    a = np.column_stack((np.ones(len(x)), (x - mu) / sd))
    weights, _, rank, _ = np.linalg.lstsq(a, y, rcond=None)
    require(rank == a.shape[1], "rank-deficient training model")
    out = np.column_stack((np.ones(len(test)), (test - mu) / sd)) @ weights
    require(np.isfinite(out).all(), "non-finite prediction")
    return out


def evaluate(rows):
    groups = np.array([r[0] for r in rows])
    counts = {g: int(sum(groups == g)) for g in GROUPS}
    require(len(rows) >= 30 and sum(counts.values()) == len(rows) and min(counts.values()) >= 8,
            "insufficient verified adult pairs or sport-group size")
    x = np.asarray([r[1] for r in rows], dtype=float)
    y = np.asarray([r[2] for r in rows], dtype=float)
    require(x.shape == (len(rows), 3) and np.isfinite(x).all() and
            np.isfinite(y).all() and ((0 <= y) & (y <= 100)).all(),
            "invalid numeric inputs")
    predictions = {name: np.full(len(rows), np.nan) for name in MODELS}
    for group in GROUPS:
        held = groups == group
        for name, cols in MODELS.items():
            predictions[name][held] = fit_predict(x[~held][:, cols], y[~held], x[held][:, cols])
    phase_i = [r[3] for r in rows]
    if all(finite(v) and 0 <= v <= 100 for v in phase_i):
        predictions["LAB_persistence"] = np.asarray(phase_i)
    summaries = {}
    for name, pred in predictions.items():
        err = pred - y
        ae = np.abs(err)
        summaries[name] = {
            "mae_pp": float(ae.mean()), "rmse_pp": float(np.sqrt(np.mean(err ** 2))),
            "bias_pp": float(err.mean()), "within_10pp": int(sum(ae <= 10)),
            "within_10pp_fraction": float(np.mean(ae <= 10)),
            "outside_0_100": int(sum((pred < 0) | (pred > 100))),
            "group_mae_pp": {g: float(ae[groups == g].mean()) for g in GROUPS},
        }
    m, b = summaries["M3"], summaries["M2"]
    require(b["mae_pp"] > 0, "zero comparator MAE")
    gates = {
        "mae_le_5pp": m["mae_pp"] <= 5,
        "within_10pp_ge_75pct": m["within_10pp_fraction"] >= .75,
        "relative_improvement_ge_10pct": m["mae_pp"] <= .9 * b["mae_pp"],
        "beats_M0_M1": all(m["mae_pp"] <= summaries[k]["mae_pp"] for k in ("M0", "M1")),
        "no_group_worsens_gt_5pct": all(m["group_mae_pp"][g] <= 1.05 * b["group_mae_pp"][g]
                                         for g in GROUPS),
        "no_out_of_bounds": m["outside_0_100"] == 0,
    }
    return {
        "scope": "restricted adult-pair sport-group transfer screen; not external validation",
        "n": len(rows), "group_counts": counts, "models": summaries,
        "M3_vs_M2_improvement_pct": 100 * (1 - m["mae_pp"] / b["mae_pp"]),
        "M3_gates": gates, "gates_passed": sum(gates.values()), "gates_total": len(gates),
        "M4": "unavailable: individual treadmill VO2max absent",
        "scientificCandidate": False, "prescriptionAllowed": False,
    }


def selftest():
    rng = np.random.default_rng(20261221)
    rows = []
    for g in GROUPS:
        for _ in range(12):
            x = rng.uniform(1, 6, 3)
            y = float(22 + x[0] + x[1] * .1 + 4 * x[2] + rng.normal(0, .1))
            rows.append((g, x, y, None))
    result = evaluate(rows)
    require(result["gates_passed"] == result["gates_total"], "synthetic positive case failed")
    require(not result["scientificCandidate"] and not result["prescriptionAllowed"], "admission leak")
    require("LAB_persistence" not in result["models"], "unavailable comparator leak")
    for bad in (rows[:29], [(r[0], (1, 1, 1), r[2], None) for r in rows]):
        try:
            evaluate(bad)
        except ValueError:
            pass
        else:
            raise AssertionError("fail-closed synthetic case failed")
    print("synthetic checks: pass (incremental signal, no admission, missing lab, small n, singular fit)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", nargs="?")
    parser.add_argument("--selftest", action="store_true")
    args = parser.parse_args()
    if args.selftest:
        selftest()
    if args.workbook:
        try:
            eligible, excluded = load(args.workbook)
            result = evaluate(eligible)
            result["excluded"] = excluded
            print(json.dumps(result, indent=2, allow_nan=False))
        except ValueError as exc:
            print(json.dumps({"status": "blocked", "reason": str(exc),
                              "scientificCandidate": False, "prescriptionAllowed": False}))
            raise SystemExit(2)
