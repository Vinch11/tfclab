"""Frozen Medabala audit. Public CC BY source XML held locally; aggregate output only."""
import argparse
import hashlib
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
import scipy
from scipy.stats import binomtest

HASHES = {
    "PMC13773499.xml": "cacb6262463046a7c65a7f41de706b7a801841f0f5c2781f195cd8e219db7cdc",
    "PMC13633105.xml": "a9e486e4c306f7d174a20fd990a8d9c8f096a8b71ec5f4a4a0728c5af10435b0",
}
CONTEXTS = ("Normoxia", "2000 m", "3000 m")
GROUPS = ("MD/LD", "Sprinters")
TIMES = ("Rest", "Immediately post-Wingate", "3 min", "5 min", "10 min", "15 min", "20 min", "30 min")
ROUNDING_TOLERANCE = 0.02
MODELS = ("B0", "B1", "B2", "M1")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def rows(root, table_id):
    tables = [t for t in root.iter("table-wrap") if t.get("id") == table_id]
    require(len(tables) == 1, "Missing or duplicate table")
    return [[" ".join("".join(c.itertext()).split()) for c in tr if c.tag in ("td", "th")]
            for tr in tables[0].iter("tr")]


def read_sources(folder):
    roots = {}
    for name, digest in HASHES.items():
        raw = (folder / name).read_bytes()
        require(hashlib.sha256(raw).hexdigest() == digest, "Source hash mismatch")
        roots[name] = ET.fromstring(raw)
    return roots


def read_panels(root):
    panels = {}
    for i, context in enumerate(CONTEXTS):
        table = rows(root, f"TAB{10+i}")
        expected = list(TIMES)
        if i < 2:
            expected = [t + " (mmol/L)" for t in expected]
        else:
            expected[1] = "Immediate post-Wingate"
        require(table[0] == ["Group", "Participant ID"] + expected, "Unexpected panel headers")
        require(len(table) == 45, "Unexpected cohort size")
        panel = {}
        for row in table[1:]:
            require(len(row) == 10, "Unexpected panel row length")
            key = tuple(row[:2])
            require(key[0] in GROUPS and bool(key[1]) and key not in panel, "Invalid panel key")
            values = np.array([float(v) for v in row[2:]])
            require(np.all(np.isfinite(values)) and np.all(values > 0), "Invalid lactate value")
            panel[key] = values
        require(len({k[1] for k in panel}) == 44, "Participant IDs not unique")
        require(all(sum(k[0] == group for k in panel) == 22 for group in GROUPS), "Wrong group sizes")
        panels[context] = panel
    require(all(set(p) == set(panels[CONTEXTS[0]]) for p in panels.values()), "Panel key mismatch")
    return panels


def audit_marginals(root, panels):
    table = rows(root, "TAB6")
    require(table[0] == ["Time point", "Group", *CONTEXTS], "Unexpected aggregate headers")
    require(len(table) == 17, "Unexpected aggregate size")
    seen = set()
    errors = {context: {kind: [] for kind in ("mean", "sd")} for context in CONTEXTS}
    for row in table[1:]:
        require(len(row) == 5, "Unexpected aggregate row length")
        time, group = row[:2]
        require(time in TIMES and group in GROUPS and (time, group) not in seen, "Unexpected aggregate key")
        seen.add((time, group))
        for context, cell in zip(CONTEXTS, row[2:]):
            match = re.fullmatch(r"(\d+\.\d{2}) ± (\d+\.\d{2})", cell)
            require(match is not None, "Unexpected mean ± SD format")
            pub = list(map(float, match.groups()))
            v = np.array([p[TIMES.index(time)] for k, p in panels[context].items() if k[0] == group])
            calculated = [float(v.mean()), float(v.std(ddof=1))]
            for kind, a, b in zip(("mean", "sd"), calculated, pub):
                errors[context][kind].append(abs(a - b))
    require(len(seen) == 16, "Incomplete aggregate table")
    def summarize(v):
        return {"n": len(v), "above_tolerance": sum(e > ROUNDING_TOLERANCE + 1e-12 for e in v),
                "maximum_absolute_difference": round(max(v), 6)}
    flat = [e for ctx in errors.values() for kind in ctx.values() for e in kind]
    summary = summarize(flat)
    return {"tolerance_mmol_l": ROUNDING_TOLERANCE, **summary,
            "by_context": {c: {k: summarize(v) for k, v in d.items()} for c, d in errors.items()},
            "passes": summary["above_tolerance"] == 0}


def predict(model, x, group, y, train, i):
    if model == "B0":
        return float(y[train].mean())
    if model == "B1":
        return float(x[i])
    X = group[:, None] if model == "B2" else np.column_stack((x, group))
    means = X[train].mean(axis=0)
    scales = X[train].std(axis=0)
    scales[scales == 0] = 1
    Z = (X[train] - means) / scales
    ym = y[train].mean()
    coef = np.linalg.solve(Z.T @ Z + np.eye(Z.shape[1]), Z.T @ (y[train] - ym))
    return float(ym + ((X[i] - means) / scales) @ coef)


def transfer(x, group, y):
    n = len(y)
    all_idx = np.arange(n)
    preds, widths = {}, {}
    for model in MODELS:
        outer_preds, half_widths = [], []
        for i in all_idx:
            train = all_idx[all_idx != i]
            outer_preds.append(predict(model, x, group, y, train, i))
            inner = sorted(abs(predict(model, x, group, y, train[train != j], j) - y[j]) for j in train)
            rank = min(len(inner), math.ceil(.9 * (len(inner) + 1)))
            half_widths.append(inner[rank - 1])
        preds[model] = np.asarray(outer_preds)
        widths[model] = np.asarray(half_widths)
    metrics = {}
    for model in MODELS:
        err = preds[model] - y
        hits = int(np.sum(np.abs(err) <= widths[model]))
        ci = binomtest(hits, n).proportion_ci(confidence_level=.95, method="exact")
        metrics[model] = {"n": n, "mae": float(np.mean(abs(err))), "rmse": float(np.sqrt(np.mean(err ** 2))),
                          "bias": float(err.mean()), "within_1": float(np.mean(abs(err) <= 1)),
                          "coverage": hits / n, "coverage_n": hits,
                          "coverage_ci95_exact_descriptive": [float(ci.low), float(ci.high)],
                          "median_total_width": float(2 * np.median(widths[model]))}
    baseline = min(MODELS[:3], key=lambda m: metrics[m]["mae"])
    m = metrics["M1"]
    baseline_mae = metrics[baseline]["mae"]
    gain = 1 - m["mae"] / baseline_mae if baseline_mae > 0 else None
    improved = float(np.mean(abs(preds["M1"] - y) < abs(preds[baseline] - y)))
    gates = {"mae_le_1": m["mae"] <= 1, "gain_ge_15pct": gain is not None and gain >= .15,
             "strict_improvement_ge_2_3": improved >= 2/3, "abs_bias_le_half": abs(m["bias"]) <= .5,
             "within_1_ge_80pct": m["within_1"] >= .8, "coverage_ge_80pct": m["coverage"] >= .8,
             "median_width_le_4": m["median_total_width"] <= 4}
    return {"models": metrics, "best_baseline": baseline, "relative_mae_gain": gain,
            "individual_strictly_improved": improved, "gates": gates, "passes_exploratory": all(gates.values())}


def run(folder):
    roots = read_sources(folder)
    root = roots["PMC13773499.xml"]
    panels = read_panels(root)
    audit = audit_marginals(root, panels)
    report = {"python": sys.version.split()[0], "numpy": np.__version__, "scipy": scipy.__version__,
              "source_sha256": HASHES, "n_participants": 44, "n_wingate_conditions": 3,
              "n_lactate_values": 44 * 3 * 8, "n_g_index_admissible": 0, "g_index_fit": False,
              "marginal_audit": audit, "context_transfer": None}
    if not audit["passes"]:
        report["context_transfer_blocked"] = "Pre-registered aggregate consistency gate failed"
        return report
    keys = sorted(panels[CONTEXTS[0]])
    group = np.array([int(k[0] == "Sprinters") for k in keys], dtype=float)
    delta = {c: np.array([p[k][1:].max() - p[k][0] for k in keys]) for c, p in panels.items()}
    report["context_transfer"] = {c: transfer(delta["Normoxia"], group, delta[c]) for c in CONTEXTS[1:]}
    report["passes_both_exploratory"] = all(v["passes_exploratory"] for v in report["context_transfer"].values())
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_folder", type=Path)
    args = parser.parse_args()
    print(json.dumps(run(args.source_folder), sort_keys=True, indent=2, allow_nan=False))
