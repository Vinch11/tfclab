"""Research-only narrow numeric provenance screen; never outputs values or IDs."""
import argparse
import csv
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook

FILES = {
    "bizas/blood_lactate.csv": "2d3c9641485ef8be34f0fa3c283455047e30bbba834a39f16ac755802d0af650",
    "chen2026/peerj-14-21296-s002.xlsx": "86813154372cc9d9abd818203d92dd707952c789b27924f3ecfe81d1c0eebe49",
    "fan/S1.xlsx": "65100daa9e0631bf62eacc22d2e1f036da0487deb80c3b8cf67d31d5c410fb22",
    "haller/s3.xlsx": "1e7e22dcf776f8faef0951bb280add27ddf166923947a8b205b5feffca6ca816",
    "hydrogen_soccer/nutrients-1517140-supplementary.xlsx": "0cfc767c6905774251f0b7d1b7bf74cc1b8f35fd268fb3e1fc864fd0baae5153",
    "incline/EPH-111-3412-s001.xlsx": "afbe53afd966ba83dbf3464908910327dcf327c06e2d1cf23dad07e68808eeb6",
    "protzen/s1.xlsx": "6e14542fbb427e8e50873be3308f013322535005e1a97e9724561d6fd642c594",
    "saidi/s1.xlsx": "5f7313bc447cfdfebc515225153c88863ca011d1a932d78c4f32a62fffb8c274",
    "simprorun/SupplementaryFile1.xlsx": "110b4aa30c5c44a2fa8fca53c041c516f074cb54a0114d701dcd8907fe67f425",
    "simprorun/Table1.xlsx": "2828b11180ff36ccb2bef4b8736480aec6c698b84f2531d55945a4caf5f7cfef",
    "simprorun/data_alldata.xlsx": "6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135",
    "simprorun/data_lactate_rt.xlsx": "b6bff745631d8f92b80f817b238ce85e9e122d9a788a865e9cea51d2825aee77",
    "simprorun/data_participants.xlsx": "9d2c3e28fd123a3192e89f03c214a19074674bb56e1337490bac5c48b11ba259",
    "simprorun/data_time_spr.xlsx": "a5008d89e2d5cbde658df5daf9361712699a2b41cecea04e8d68622bc6308abb",
}
SEEDS = (0, 1, 42, 123, 1234, 2024, 2025, 2026)
N = 15
TOL = 1e-10

def normalize(x):
    a = np.asarray(x, dtype=float)
    a = a - a.mean()
    scale = np.sqrt(np.mean(a*a))
    if not np.isfinite(scale) or scale == 0:
        return None
    return a / scale

def signatures():
    labels, values = [], []
    for seed in SEEDS:
        for engine, factory in (("MT19937", np.random.RandomState),
                                ("PCG64", np.random.default_rng)):
            for kind, method in (("normal", "standard_normal"), ("uniform", "random")):
                labels.append((seed, engine, kind))
                values.append(normalize(getattr(factory(seed), method)(N)))
    return labels, np.stack(values)

LABELS, SIGNATURES = signatures()

def matches(x):
    z = normalize(x)
    if z is None:
        return None
    err = np.max(np.abs(SIGNATURES - z), axis=1)
    return np.flatnonzero(err <= TOL)

def scalar(v, convert_text=False):
    if isinstance(v, bool) or v is None:
        return None
    if isinstance(v, str) and not convert_text:
        return None
    if not isinstance(v, (int, float, str)):
        return None
    try:
        n = float(v)
        return n if math.isfinite(n) else None
    except (ValueError, TypeError, OverflowError):
        return None

def windows(line, csv_mode):
    buf = []
    for v in line:
        x = scalar(v, csv_mode)
        if x is None:
            buf.clear()
        else:
            buf.append(x)
            if len(buf) > N:
                del buf[0]
            if len(buf) == N:
                yield tuple(buf)

def scan_matrix(rows, csv_mode):
    count, constants, hits = 0, 0, 0
    width = max((len(row) for row in rows), default=0)
    padded = [tuple(row) + (None,) * (width-len(row)) for row in rows]
    for lines in (padded, zip(*padded)):
        for line in lines:
            for x in windows(line, csv_mode):
                hit = matches(x)
                if hit is None:
                    constants += 1
                else:
                    count += 1
                    hits += int(len(hit) > 0)
    return {"windows_compared":count, "constant_or_degenerate_windows":constants,
            "comparisons":count*len(LABELS), "alert_windows":hits}

def verify(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError("File checksum mismatch: " + path.name)

def scan_file(path, expected):
    verify(path, expected)
    out = {"sha256":expected,"sheets":0,"windows_compared":0,
           "constant_or_degenerate_windows":0,"comparisons":0,"alert_windows":0}
    if path.suffix.lower() == ".csv":
        with path.open(encoding="utf-8-sig", newline="") as f:
            collections = [list(csv.reader(f))]
        csv_mode = True
        wb = None
    else:
        wb = load_workbook(path, read_only=True, data_only=True)
        collections = (list(ws.values) for ws in wb.worksheets)
        csv_mode = False
    try:
        for rows in collections:
            out["sheets"] += 1
            for key, value in scan_matrix(rows, csv_mode).items():
                out[key] += value
    finally:
        if wb is not None:
            wb.close()
    return out

def controls():
    positive = 3.58 + .25*np.random.RandomState(42).standard_normal(N)
    negative = positive.copy()
    negative[-1] += .01
    p = scan_matrix([positive], False)
    n = scan_matrix([negative], False)
    assert p["windows_compared"] == n["windows_compared"] == 1
    assert p["alert_windows"] == 1 and n["alert_windows"] == 0
    assert (42,"MT19937","normal") in [LABELS[i] for i in matches(positive)]
    return {"synthetic_positive_alerts":1,"synthetic_negative_alerts":0}

def run(root):
    # Verify all sources first; no partial evaluation on altered sample.
    for rel, expected in FILES.items():
        verify(root/rel, expected)
    result = {"scope":"targeted exact affine signature screen only",
              "numpy":np.__version__, "signatures":len(LABELS), "min_length":N,
              "normalized_max_error_threshold":TOL,"controls":controls(),
              "files":{rel:scan_file(root/rel, h) for rel,h in FILES.items()}}
    result["totals"] = {"files":len(FILES)}
    for k in ("sheets","windows_compared","constant_or_degenerate_windows",
              "comparisons","alert_windows"):
        result["totals"][k] = sum(v[k] for v in result["files"].values())
    return result

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("private_root", type=Path)
    opt = ap.parse_args()
    print(json.dumps(run(opt.private_root), sort_keys=True, indent=2))
