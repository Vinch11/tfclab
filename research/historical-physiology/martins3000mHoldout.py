"""Research only. Martins S3 held-athlete 3000 m forecast. No row outputs."""
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
import openpyxl

SHA256 = "fd57285eefc886f91fa6d67c3e91d083329ec8e70bd34f4baad00e5b9dc0e5de"
MODELS = ("mean", "persistence", "time_ols", "time_cmj_ols")


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def load(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest() == SHA256, "source hash mismatch")
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    require(len(wb.worksheets) == 1, "unexpected sheet count")
    rows = iter(wb.worksheets[0].values)
    header = next(rows)
    require(tuple(header[c] for c in (4, 5, 14)) ==
            ("CR_3km_pré", "CR_3km_pós", "CMJ_pré_corrida1"), "header mismatch")
    records = []
    for row in rows:
        t, y, j = (row[c] for c in (4, 5, 14))
        if all(v is None for v in (t, y, j)):
            continue
        require(all(type(v) in (float, int) and math.isfinite(v) and v > 0
                    for v in (t, y, j)), "incomplete or invalid primary row")
        records.append((t, j, y))
    wb.close()
    require(len(records) == 34, "unexpected participant count")
    a = np.asarray(records, dtype=float)
    return a[:, :2], a[:, 2]


def predict(model, x, y, q):
    if model == "mean":
        return float(np.mean(y))
    if model == "persistence":
        return float(q[0])
    k = 1 if model == "time_ols" else 2
    z = x[:, :k]
    mu, sigma = z.mean(axis=0), z.std(axis=0)
    require(np.all(sigma > 0), "zero feature variance")
    design = np.column_stack((np.ones(len(z)), (z - mu) / sigma))
    coef, _, rank, _ = np.linalg.lstsq(design, y, rcond=None)
    require(rank == k + 1, "singular fit")
    return float(np.r_[1, (q[:k] - mu) / sigma] @ coef)


def estimate(model, x, y):
    results = []
    ix = np.arange(len(y))
    for h in ix:
        train = ix[ix != h]
        point = predict(model, x[train], y[train], x[h])
        lows, highs = [], []
        for i in train:
            inner = train[train != i]
            resid = abs(predict(model, x[inner], y[inner], x[i]) - y[i])
            p = predict(model, x[inner], y[inner], x[h])
            lows.append(p - resid)
            highs.append(p + resid)
        m = len(train)
        lo, hi = math.floor((m + 1) * .05), math.ceil((m + 1) * .95)
        require(1 <= lo <= hi <= m, "invalid quantile indices")
        low, high = sorted(lows)[lo - 1], sorted(highs)[hi - 1]
        require(low <= high and np.isfinite([point, low, high]).all(), "invalid prediction")
        results.append((point - y[h], low <= y[h] <= high, high - low))
    a = np.asarray(results)
    errors = a[:, 0]
    return {"n": len(y), "mae_s": float(np.mean(abs(errors))),
            "rmse_s": float(np.sqrt(np.mean(errors**2))), "bias_s": float(np.mean(errors)),
            "within_30s_n": int(np.sum(abs(errors) <= 30)),
            "within_30s": float(np.mean(abs(errors) <= 30)),
            "covered_n": int(np.sum(a[:, 1])), "coverage": float(np.mean(a[:, 1])),
            "median_width_s": float(np.median(a[:, 2]))}


def main():
    require(len(sys.argv) == 2, "usage: runner PRIVATE_XLSX")
    x, y = load(Path(sys.argv[1]))
    m = {name: estimate(name, x, y) for name in MODELS}
    b, t = m["time_ols"], m["time_cmj_ols"]
    gain = b["mae_s"] - t["mae_s"]
    fraction = gain / b["mae_s"] if b["mae_s"] > 0 else None
    gates = {"n": len(y) >= 25, "mae": t["mae_s"] <= 15,
             "within_30s": t["within_30s"] >= .9, "gain_s": gain >= 3,
             "gain_fraction": fraction is not None and fraction >= .1,
             "beat_persistence": t["mae_s"] < m["persistence"]["mae_s"],
             "beat_mean": t["mae_s"] < m["mean"]["mae_s"],
             "coverage": t["coverage"] >= .9, "width": t["median_width_s"] <= 60}
    print(json.dumps({"source_sha256": SHA256, "model_version": "martins-3000m-v1",
                      "models": m, "gain_s": gain, "gain_fraction": fraction,
                      "pilot_gates": gates, "pilot_pass": all(gates.values()),
                      "beta_admission": False}, sort_keys=True, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
