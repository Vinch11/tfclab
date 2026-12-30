"""Aggregate-only file integrity and admission audit; no fitted models."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import math
import openpyxl

SAIDI_SHA = "5f7313bc447cfdfebc515225153c88863ca011d1a932d78c4f32a62fffb8c274"
BIZAS_SHA = "2d3c9641485ef8be34f0fa3c283455047e30bbba834a39f16ac755802d0af650"

def check(path, expected):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != expected:
        raise ValueError("unexpected source SHA256")
    return digest

def saidi(path):
    digest = check(path, SAIDI_SHA)
    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    counts = []
    try:
        for ws in workbook:
            rows = list(ws.values)
            labels = [r[0] for r in rows if r[0] is not None]
            header = sum(isinstance(v, str) and v.strip().casefold() == "joueurs"
                         for v in labels)
            age = sum(isinstance(v, str) and v.strip().casefold() in {"age", "âge"}
                      for r in rows for v in r)
            counts.append({"rows": ws.max_row, "columns": ws.max_column,
                           "key_headers": header, "nonheader_key_cells": len(labels)-header,
                           "age_headers": age})
    finally:
        workbook.close()
    if any(c["nonheader_key_cells"] or c["age_headers"] for c in counts):
        raise ValueError("unexpected key/age schema: stop for review")
    return {"sha256": digest, "sheets": counts, "admitted": 0,
            "reason": "no participant join key or individual adult age; no fit"}

def bizas(path, preliminary):
    digest = check(path, BIZAS_SHA)
    with path.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.reader(stream))
    if rows[0] != ["Unnamed: 0", "Unnamed: 1", "Lac1", "Lac2", "Lac3", "Lac4",
                   "Lac1.1", "Lac2.1", "Lac3.1", "Lac4.1", "Lac1.2",
                   "Lac2.2", "Lac3.2", "Lac4.2"]:
        raise ValueError("unexpected lactate header")
    subjects = [r for r in rows[1:] if len(r) == 14 and r[1].startswith("Subject ")]
    def finite(r):
        try:
            return all(math.isfinite(float(x)) for x in r[2:])
        except (ValueError, TypeError):
            return False
    if preliminary.exists():
        raise ValueError("new preliminary file available: use frozen protocol, not this snapshot")
    return {"sha256": digest, "subject_rows": len(subjects),
            "unique_subject_keys": len({r[1] for r in subjects}),
            "rows_with_12_finite_lactate_values": sum(finite(r) for r in subjects),
            "preliminary_acquired": False, "admitted": 0,
            "reason": "preliminary file absent, condition block mapping and adult ages not independently resolved; no fit"}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--saidi", type=Path, required=True)
    parser.add_argument("--bizas-lactate", type=Path, required=True)
    parser.add_argument("--bizas-preliminary", type=Path, required=True)
    args = parser.parse_args()
    print(json.dumps({"Saidi": saidi(args.saidi),
                      "Bizas": bizas(args.bizas_lactate, args.bizas_preliminary)},
                     sort_keys=True, indent=2))

if __name__ == "__main__":
    main()
