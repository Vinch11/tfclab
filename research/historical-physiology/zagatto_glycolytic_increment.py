"""Research only: separate-effort CAP glycolytic oxygen-equivalent screen.

Protocol docs/historical-physiology-zagatto-separate-glycolytic-protocol.md.
Local XLSX input; aggregate outputs only, no admission or prescription.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import openpyxl

SHA = "4fb96c015d3c287b6fc4295f6bbc0d4da2e18180358c6f0c524900e7b56af69f"
MODELS = {"M0": (), "M1": (0,), "M2": (0, 1), "M3": (0, 1, 2),
          "A": (3,), "M4": (0, 1, 2, 3)}


def guard(ok, msg):
    if not ok:
        raise ValueError(msg)


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def keyed(rows, col):
    out = {}
    for r in rows:
        k = r[col]
        guard(num(k) and k > 0 and k == int(k) and k not in out, "invalid or duplicate source key")
        out[k] = r
    return out


def load(path):
    guard(hashlib.sha256(Path(path).read_bytes()).hexdigest() == SHA, "source fingerprint mismatch")
    w = openpyxl.load_workbook(path, read_only=True, data_only=True)
    guard(w.sheetnames == ["Supra and 30-s test", "VO2max and other"], "unrecognized workbook")
    sprint = list(w["Supra and 30-s test"].values)
    aerobic = list(w["VO2max and other"].values)
    w.close()
    guard(len(sprint) == 35 and len(aerobic) == 16, "source row count mismatch")
    guard(sprint[0][1] == "SUBJECTS" and sprint[0][16] == "POWER (W)" and
          tuple(sprint[1][16:22]) == ("0-5s","5-10s","10-15s","15-20s","20-25s","25-30s") and
          sprint[19][0] == "SUBJECTS" and sprint[19][1] == "SUPRAMAXIMAL EFFORT" and
          tuple(sprint[20][4:8]) == ("[La]baseline","[La]peak","delta[La]","E[La] (ml/kg)") and
          tuple(aerobic[0][i] for i in (0,1,3,6)) == ("SUBJECTS","Age (yrs)","Body weigth (kg)","VO2max (ml/kg/min)"),
          "measurement header mismatch")
    sr = keyed(sprint[2:16], 1)
    su = keyed(sprint[21:35], 0)
    ae = keyed(aerobic[2:16], 0)
    guard(len(sr) == 14 and sr.keys() == su.keys() == ae.keys(), "participant identity mismatch")
    rows, exclusions = [], {"age_unverified_or_minor": 0, "missing_or_invalid_numeric": 0}
    for k in sr:
        a, b, c = ae[k], sr[k], su[k]
        age, mass, vo2 = (a[1], a[3], a[6])
        if not (num(age) and age >= 18):
            exclusions["age_unverified_or_minor"] += 1
            continue
        powers = b[16:22]
        baseline, peak, delta, target = c[4:8]
        vals = [mass, vo2, baseline, peak, delta, target, *powers]
        if not all(num(v) and v > 0 for v in vals):
            exclusions["missing_or_invalid_numeric"] += 1
            continue
        guard(abs(target - 3*delta) <= .1 and abs(delta - (peak-baseline)) <= .05,
              "separate-effort E[La] convention mismatch")
        mp, pp = float(np.mean(powers)), max(powers)
        decrement = 100*(1-mp/pp)
        rows.append((mp/mass, pp/mass, decrement, vo2, target))
    return np.asarray(rows, dtype=float), exclusions


def predict(x, y, test):
    if x.shape[1] == 0:
        return float(y.mean())
    sd = x.std(axis=0)
    guard((sd > 0).all(), "constant training predictor")
    mu = x.mean(axis=0)
    mat = np.column_stack((np.ones(len(x)), (x-mu)/sd))
    w, _, rank, _ = np.linalg.lstsq(mat, y, rcond=None)
    guard(rank == mat.shape[1], "singular fit")
    p = float(np.r_[1, (test-mu)/sd] @ w)
    guard(math.isfinite(p), "nonfinite prediction")
    return p


def screen(rows):
    n = len(rows)
    guard(n >= 12 and rows.shape == (n, 5) and np.isfinite(rows).all(), "insufficient or invalid adult observations")
    y = rows[:, 4]
    guard((y > 0).all(), "invalid target")
    indices = np.arange(n)
    out, errors = {}, {}
    for name, cols in MODELS.items():
        x = rows[:, cols]
        pred, rad = [], []
        for i in indices:
            tr = indices[indices != i]
            pred.append(predict(x[tr], y[tr], x[i]))
            # Every residual estimated with its own training-only inner fold.
            inner = []
            for j in tr:
                inner_tr = tr[tr != j]
                inner.append(abs(predict(x[inner_tr], y[inner_tr], x[j]) - y[j]))
            order = sorted(inner)
            rad.append(order[min(len(order), math.ceil(.9*(len(order)+1)))-1])
        p = np.asarray(pred)
        radius = np.asarray(rad)
        e = p-y
        ae = abs(e)
        errors[name] = ae
        out[name] = {
            "mae_mL_kg": float(ae.mean()), "rmse_mL_kg": float(np.sqrt(np.mean(e**2))),
            "bias_mL_kg": float(e.mean()), "within_6": int(sum(ae <= 6)),
            "negative_predictions": int(sum(p < 0)),
            "within_nested_interval": int(sum(ae <= radius)),
            "median_full_width_mL_kg": float(np.median(2*radius)),
        }
    base = out["M2"]["mae_mL_kg"]
    guard(base > 0, "zero M2 comparator error")
    gates = {}
    for candidate, simpler in (("M3", ("M0","M1")), ("M4", ("M0","M1","M3","A"))):
        s = out[candidate]
        g = {
            "mae_le_3": s["mae_mL_kg"] <= 3,
            "within_6_ge_75pct": s["within_6"]/n >= .75,
            "gain_ge_10pct_vs_M2": s["mae_mL_kg"] <= .9*base,
            "no_worse_than_simpler": all(s["mae_mL_kg"] <= out[m]["mae_mL_kg"] for m in simpler),
            "no_negative": s["negative_predictions"] == 0,
            "nested_coverage_ge_80pct": s["within_nested_interval"]/n >= .8,
            "median_width_le_12": s["median_full_width_mL_kg"] <= 12,
        }
        gates[candidate] = {"criteria": g, "passed": sum(g.values()), "total": len(g),
                            "relative_gain_vs_M2_pct": 100*(1-s["mae_mL_kg"]/base),
                            "athletes_improved_vs_M2": int(sum(errors[candidate] < errors["M2"]))}
    return {"n": n, "scope": "cross-sectional separate-effort, LOAO internal only",
            "models": out, "gates": gates, "scientificCandidate": False, "prescriptionAllowed": False}


def selftest():
    rng = np.random.default_rng(20261221)
    x = rng.uniform(2, 10, (18, 4))
    target = 20 + .3*x[:,0] + .1*x[:,1] + .5*x[:,2] + 4*x[:,3] + rng.normal(0,.05,18)
    good = screen(np.column_stack((x, target)))
    guard(good["models"]["M4"]["mae_mL_kg"] < .2 and good["gates"]["M4"]["passed"] >= 6,
          "synthetic independent aerobic signal failed")
    guard(not good["scientificCandidate"] and not good["prescriptionAllowed"], "admission leak")
    for bad in (np.column_stack((x,target))[:11], np.ones((14,5))):
        try:
            screen(bad)
        except ValueError:
            pass
        else:
            raise AssertionError("fail-closed test failed")
    print("synthetic checks: pass (aerobic increment, no admission, small n, singular fit)")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("workbook", nargs="?")
    p.add_argument("--selftest", action="store_true")
    args = p.parse_args()
    if args.selftest:
        selftest()
    if args.workbook:
        try:
            rows, exclusions = load(args.workbook)
            result = screen(rows)
            result["excluded"] = exclusions
            print(json.dumps(result, indent=2, allow_nan=False))
        except ValueError as exc:
            print(json.dumps({"status":"blocked","reason":str(exc),"scientificCandidate":False,"prescriptionAllowed":False}))
            raise SystemExit(2)
