"""Exploratory temporal sprint+VO2max → lactate; no raw output.
Nutrients 14:508 (2022), DOI 10.3390/nu14030508, CC BY 4.0.
Protocol: hydrogen_soccer_temporal_lactate_protocol.md.
Uses the same frozen numerical evaluator as Chen 2026.
"""
import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
import chen2026_lactate_transfer as evaluator

XLSX_SHA = "0cfc767c6905774251f0b7d1b7bf74cc1b8f35fd268fb3e1fc864fd0baae5153"
EVALUATOR_SHA = "4b9924f54c76af705ed5552db40d2774c84045d62fdf74049ef11bb6cf0f97b0"


def read_pairs(path):
    evaluator.require_hash(path, XLSX_SHA)
    evaluator.require_hash(Path(evaluator.__file__), EVALUATOR_SHA)
    wb = load_workbook(path, read_only=True, data_only=True)
    if wb.sheetnames != ["Sheet1", "Sheet2"]:
        raise ValueError("unexpected sheets")
    # Explicit test-1/test-2 headers and label units.
    h = list(wb["Sheet1"].iter_rows(max_row=3, values_only=True))
    s = list(wb["Sheet2"].iter_rows(max_row=3, values_only=True))
    if (h[0][6] != "Test 1" or h[0][9] != "Test 2" or
        tuple(h[1]) != ("Participant", "Age", "Height", "Weight", "Fat", "VO2max", "Water", "USG", "La", "USG", "La") or
        h[2][5] != "(ml/kg/min)" or h[2][8].lower() != "(mmol/l)" or h[2][10].lower() != "(mmol/l)" or
        s[0][2] != "Test 1" or s[0][5] != "Test 2" or
        tuple(s[1]) != ("Participant", "Sprint No", "Time 15 m", "Time 30 m", "Borg", "Time 15 m", "Time 30 m", "Borg") or
        s[2][3] != "(s)"):
        raise ValueError("unexpected headers or units")
    metadata = {}
    for r in wb["Sheet1"].iter_rows(min_row=4, values_only=True):
        if not isinstance(r[0], str) or not r[0] or r[0] in metadata:
            raise ValueError("missing or duplicate participant label in metadata")
        metadata[r[0]] = r
    # Sheet2 is keyed by a named participant at sprint 1, then explicit sprint
    # numbers 2..15 until next named block. Require these boundaries. No
    # joining by inter-sheet row position, no unknown key, no filling across
    # missing reset or malformed group. Reject entire ambiguous file.
    blocks = {}
    current = None
    n_sprint_rows = 0
    for r in wb["Sheet2"].iter_rows(min_row=4, values_only=True):
        n_sprint_rows += 1
        key, number = r[:2]
        if number == 1:
            if current is not None and len(blocks[current]) != 15:
                raise ValueError("incomplete preceding sprint block")
            if not isinstance(key, str) or key not in metadata or key in blocks:
                raise ValueError("unmatched or duplicate block key")
            current = key
            blocks[current] = []
        if current is None or number != len(blocks[current])+1 or number > 15:
            raise ValueError("ambiguous participant block")
        if number != 1 and key not in (None, current):
            raise ValueError("unexpected participant change within block")
        blocks[current].append(r[3])  # Test 1 time 30m only
    wb.close()
    if any(len(v) != 15 for v in blocks.values()):
        raise ValueError("incomplete sprint block")
    rejected = Counter()
    accepted = []
    for key, r in metadata.items():
        if not isinstance(r[1], (int, float)) or not 18 <= r[1] <= 21:
            rejected["outside_adult_study_age"] += 1
            continue
        if key not in blocks:
            rejected["no_explicit_sprint_key"] += 1
            continue
        if r[6] not in ("HRW", "Placebo"):
            rejected["unknown_first_condition"] += 1
            continue
        try:
            t = np.array(blocks[key], dtype=float)
            vo2, pre, post = np.array([r[5], r[8], r[10]], dtype=float)
        except (ValueError, TypeError):
            rejected["missing_or_nonnumeric"] += 1
            continue
        if not np.all(np.isfinite(t)) or not all(np.isfinite([vo2, pre, post])):
            rejected["nonfinite"] += 1
            continue
        if np.any(t <= 0) or vo2 <= 0 or min(pre, post) < 0:
            rejected["invalid_value"] += 1
            continue
        decrement = 100*(t.sum()/(15*t.min())-1)
        accepted.append((30/t[0], vo2, decrement, pre, post, 1 if r[6] == "HRW" else 2))
    a = np.array(accepted, dtype=float)
    qc = {"source_rows": len(metadata), "sprint_rows": n_sprint_rows, "keyed_sprint_blocks": len(blocks),
          "admitted": len(a), "excluded": dict(rejected),
          "group_counts": {str(k): int(sum(a[:, 5] == k)) for k in (1, 2)} if len(a) else {}}
    return a, qc


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("xlsx")
    args = p.parse_args()
    pairs, qc = read_pairs(args.xlsx)
    result = evaluator.run(pairs, qc)
    # This reference is immediate lactate concentration, not change from rest.
    if "baseline_followup_lactate_abs_change_median" in result:
        result["visit_to_visit_lactate_abs_difference_median"] = result.pop("baseline_followup_lactate_abs_change_median")
    print(json.dumps(result, indent=2, sort_keys=True, allow_nan=False))
