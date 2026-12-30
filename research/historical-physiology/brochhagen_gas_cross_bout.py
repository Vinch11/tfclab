#!/usr/bin/env python3
"""Frozen exploratory RA gas-derived oxidative dose -> separate RS lactate.
Aggregate only; no individual values or identifiers printed."""
import argparse
import hashlib
import json
import math
from collections import Counter
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
import brochhagen_glycolytic as prior

NEW_SHA = "10ca4da03a1d1045defd781d09e27713df0e68c51dd46624bc7d493f79b7622a"
OLD_SHA = "ce5bfb38f92af8f49d9f19dedda1d5f71136f39f9c3d8943a1a364813d4199e4"
# Sensors Table 3-CM means match original fixed 20.9 kJ/L convention
# (e.g. RA W_AER 188.8 incl breaks vs 190.9 individual), not a
# post-value choice. Original RA fixed Wtot/Waer/Wana columns 21/22/23
# zero-indexed; no other conventions tried.
TOL = 0.051
HEAD = ("Participant", "Wana_3CM", "Waer_3CM", "Wtot_3CM",
        "Wana_MPM", "Waer_MPM", "Waer_cor_MPM", "Wtot_MPM", "Wtot_cor_MPM",
        "Wana_Offset", "Waer_Offset", "Waer_cor_Offset", "Wtot_Offset",
        "Wtot_cor_Offset", "Wana_Mongin", "Waer_Mongin", "Waer_cor_Mongin",
        "Wtot_Mongin", "Wtot_cor_Mongin")
MODELS = {"B0": (), "B1": (0,), "B2": (1,), "B3": (0, 1),
          "old_M1": (0, 1, 2, 3), "M1": (0, 1, 4)}
def checked(path, digest):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
        raise ValueError("source hash mismatch")
    return load_workbook(path, read_only=True, data_only=True)
def numeric(x):
    return type(x) in (float, int) and math.isfinite(x)
def new_ra(w):
    ws = w["Repeated accelerationd with COD"]
    if tuple(next(ws.values)) != HEAD:
        raise ValueError("new worksheet headers disagree")
    out = {}
    for row in ws.iter_rows(min_row=2, values_only=True):
        k = row[0]
        if k in ("Mean", "SD") or all(v is None for v in row):
            continue
        if type(k) is not int or k in out:
            raise ValueError("nonunique or noninteger study ID")
        out[k] = row[:4]
    if len(out) != 12:
        raise ValueError("unexpected participant count")
    return out
def load(old, new):
    # Schema/overlap QC before accessing RS target columns.
    w, s = checked(old, OLD_SHA), checked(new, NEW_SHA)
    a = prior.rows(w["Anthropometric characteristics"], 1,
                   [(0, 1, "Age (y)"), (0, 3, "Body mass (kg)")])
    b = prior.rows(w["Interval Shuttle Run Test"], 1,
                   [(0, 1, "VO2peak (ml/min/kg)")])
    ra = prior.rows(w["Repeated accelerations"], 2,
                    [(0, 1, "Vpeak (m/s)"), (0, 2, "ACCpeak (m/s2)"),
                     (0, 3, "DECpeak (m/s2)"), (0, 15, "Including breaks"),
                     (1, 21, "WTOT 3-CM fix (kJ)"),
                     (1, 22, "WAER 3-CM fix (kJ)"),
                     (1, 23, "WANA 3-CM fix (kJ)")])
    z = new_ra(s)
    if not a.keys() == b.keys() == ra.keys() == z.keys():
        raise ValueError("unmatched study key sets")
    counts = [0, 0, 0]
    joint = 0
    for k in sorted(z):
        oldvals = [ra[k][23], ra[k][22], ra[k][21]]
        newvals = list(z[k][1:4])
        ok = [numeric(u) and numeric(v) and abs(u-v) <= TOL
              for u, v in zip(oldvals, newvals)]
        counts = [c + int(q) for c, q in zip(counts, ok)]
        joint += int(all(ok))
    qc = {"matching_keys": len(z), "agree_fixed_including_breaks": dict(zip(
          ("Wana", "Waer", "Wtot"), counts)), "all_three_agree": joint,
          "tolerance_kJ": TOL}
    if joint != 12:
        return None, {"qc": qc, "reason": "cross-file provenance gate failed before target load"}
    rs = prior.rows(w["Repeated sprints"], 2,
                    [(0, 6, "Lactatepre (mmol/l)"), (0, 7, "Lactatepeak (mmol/l)")])
    if rs.keys() != z.keys():
        raise ValueError("unmatched target")
    usable, excluded = [], Counter()
    for k in sorted(z):
        age, mass, vo2, v, acc, dec, gas, pre, post = (
            a[k][1], a[k][3], b[k][1], ra[k][1], ra[k][2], ra[k][3],
            z[k][2], rs[k][6], rs[k][7])
        if not all(numeric(q) for q in (age,mass,vo2,v,acc,dec,gas,pre,post)):
            excluded["non_numeric"] += 1
        elif not 18 <= age <= 30:
            excluded["age"] += 1
        elif min(mass,vo2,v,acc,abs(dec),gas) <= 0 or pre < 0 or post < pre:
            excluded["invalid"] += 1
        else:
            usable.append([v,vo2,acc,abs(dec),gas/mass,post-pre])
    return np.asarray(usable), {"qc": qc, "excluded": dict(excluded)}
def evaluate(a, info):
    if a is None:
        return info
    if len(a) < 11:
        return {**info, "n":len(a), "reason":"insufficient complete cases for frozen interval"}
    prior.MODELS = MODELS
    out = prior.evaluate(a, info["excluded"])
    out["qc"] = info["qc"]
    out["scope"] = "RA gas-derived net aerobic energy per kg including breaks; separate RS capillary lactate peak minus pre; randomized visit order unknown"
    out["candidate"] = "M1 = B3 + RA measured-gas-derived Waer_3CM / mass"
    out["old_M1"] = "frozen previously rejected mechanical comparator"
    out["gain_vs_B3"] = ((out["models"]["B3"]["mae"]-out["models"]["M1"]["mae"])
                         / out["models"]["B3"]["mae"])
    return out
if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("original_xlsx")
    p.add_argument("new_xlsx")
    args=p.parse_args()
    print(json.dumps(evaluate(*load(args.original_xlsx,args.new_xlsx)),indent=2,
                     sort_keys=True,allow_nan=False))
