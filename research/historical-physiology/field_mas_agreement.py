#!/usr/bin/env python3
"""Stage 79, fixed individual agreement of field speeds to terminal treadmill speed.
Local only. Output aggregate JSON and never IDs or row values."""
import hashlib
import json
import math
import statistics as st
import sys
from pathlib import Path
from openpyxl import load_workbook
from scipy.stats import binomtest

EXPECTED_SHA = "4c775c483acf287a61fd458aa210f5353c3be10f11cc1f2a41a742bbc1cfdd61"

def positive(v):
    return type(v) in (float, int) and math.isfinite(v) and v > 0

def metric(error):
    n = len(error)
    if n < 2:
        raise ValueError("Insufficient matched triplets")
    bias = st.mean(error)
    sd = st.stdev(error)
    counts = [sum(abs(e) <= t + 1e-10 for e in error) for t in (0.5, 1.0)]
    interval = binomtest(counts[1], n).proportion_ci(confidence_level=0.95, method="exact")
    mae = st.mean(abs(e) for e in error)
    return {
        "n": n, "bias_kmh": bias, "mae_kmh": mae,
        "rmse_kmh": math.sqrt(st.mean(e * e for e in error)),
        "loa_kmh": [bias - 1.96 * sd, bias + 1.96 * sd],
        "within_half_kmh": counts[0], "within_one_kmh": counts[1],
        "within_one_fraction": counts[1] / n,
        "within_one_binomial95": [interval.low, interval.high],
        "gates": {"complete_20": n == 20, "bias": abs(bias) <= 0.5,
                  "mae": mae <= 0.5, "within_one_90pct": counts[1] / n >= 0.9},
        "prediction_interval_coverage": None,
    }

def main(path):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != EXPECTED_SHA:
        raise ValueError("Official source digest mismatch")
    w = load_workbook(path, read_only=True, data_only=True)
    s = w["Master Data"]
    rows = list(s.values)
    idcols, kmcols, mscols = (0, 7, 15), (2, 10, 19), (3, 11, 20)
    if not all(rows[2][j] == "Subject" for j in idcols):
        raise ValueError("Subject schema changed")
    if not all(rows[2][j] == "MAS m/s" for j in mscols):
        raise ValueError("Speed schema changed")
    if not all(rows[2][j] == "MAS kmh" for j in kmcols):
        raise ValueError("Unit schema changed")
    if tuple(rows[0][j] for j in idcols) != ("Treadmill", "5 Minute Run", "Bronco"):
        raise ValueError("Protocol schema changed")
    # Match the three independent visit blocks using subject keys, never by row position.
    maps = [{} for _ in idcols]
    unit_delta = [[] for _ in idcols]
    for r in rows[3:]:
        for i, (ic, kc, mc) in enumerate(zip(idcols, kmcols, mscols)):
            key = r[ic]
            if type(key) is not int:
                if positive(r[mc]):
                    raise ValueError("Unkeyed speed")
                continue
            if key in maps[i]:
                raise ValueError("Duplicate participant key")
            v = r[mc]
            maps[i][key] = v * 3.6 if positive(v) else None
            if positive(v) and positive(r[kc]):
                unit_delta[i].append(abs(v * 3.6 - r[kc]))
    w.close()
    keys = set.union(*(set(m) for m in maps))
    matched = [tuple(m[k] for m in maps) for k in sorted(keys)
               if all(m.get(k) is not None for m in maps)]
    if len(keys) != 20 or any(len(m) != 20 for m in maps):
        raise ValueError("Expected 20 participant keys per protocol")
    errors5 = [b-a for a,b,c in matched]
    errors1200 = [c-a for a,b,c in matched]
    report = {
        "source_sha256": EXPECTED_SHA, "bytes": len(raw),
        "participant_union": len(keys), "participants_by_protocol": [len(m) for m in maps],
        "complete_triplets": len(matched), "excluded_missing_triplets": len(keys)-len(matched),
        "unit_check_max_abs_kmh_delta": [max(d) if d else None for d in unit_delta],
        "unit_check_n": [len(d) for d in unit_delta],
        "field5min": metric(errors5),
        "shuttle1200m": metric(errors1200),
        "paired_abs_error_difference_field5_minus_shuttle_kmh":
            st.mean(abs(a)-abs(b) for a,b in zip(errors5,errors1200)),
        "fit_or_tuning": False, "physiological_vvo2max_reference": False,
        "field_before_reference": False, "coach_decisions_validated": False,
    }
    print(json.dumps(report, indent=2, allow_nan=False, sort_keys=True))

if __name__ == "__main__":
    main(sys.argv[1])
