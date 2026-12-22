#!/usr/bin/env python3
"""Read only verified author supplements; emit aggregate eligibility, not personal data."""
import argparse
import hashlib
import json
import math
import re
import subprocess
from pathlib import Path
from docx import Document
from openpyxl import load_workbook

FILES = {
    "mangini": ("SupplementaryFile1.docx", "00c4f42a339e01e008bfbaeac7c34767322b4809d63cec49459af61c9cfa66d9"),
    "schranner": ("40798_2026_989_MOESM1_ESM.xlsx", "d90a6bee223ad5472a590554f01c4e8dbd4b455bfd635c0b1cba6748576cf5bc"),
    "takei": ("Datasheet1.pdf", "ebea6efd082a117af308903dbffa6877c4b12f07857c854899a03c1d7838ab0f"),
}

def verified(root, key):
    name, expected = FILES[key]
    p = root / name
    if hashlib.sha256(p.read_bytes()).hexdigest() != expected:
        raise ValueError(f"{key}: SHA256 mismatch; abort")
    return p

def norm(s):
    return " ".join(str(s).lower().split())

def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)

def main(root):
    paths = {k: verified(root, k) for k in FILES}
    doc = Document(paths["mangini"])
    dims = [[len(t.rows), len(t.columns)] for t in doc.tables]
    if dims != [[18, 6], [21, 6], [12, 9]]:
        raise ValueError("Mangini unexpected table structure")
    headers = [[norm(c.text) for c in t.rows[0].cells] for t in doc.tables]
    if not all("female athletes (n = 35)" in h and "male athletes (n = 59)" in h for h in headers[:2]) or "predictor" not in headers[2]:
        raise ValueError("Mangini unexpected header")
    captions = [norm(p.text) for p in doc.paragraphs]
    if not any("supplementary figure s1. stability of predictor selection" in t for t in captions):
        raise ValueError("Mangini unexpected figure")
    wb = load_workbook(paths["schranner"], read_only=True, data_only=True)
    s = wb["Supplementary Table S1"]
    header = tuple(s.iter_rows(min_row=4, max_row=4, values_only=True))[0]
    required = {2: "age (years)", 12: "vo2max (ml/min/kg)", 16: "max. load achieved, relative (w/kg)", 18: "reactive strength index (cm/s)", 20: "lactate clearance (%)", 22: "isometric leg strength, relative (nm/kg)"}
    for i, label in required.items():
        if norm(header[i]) != label:
            raise ValueError("Schranner schema changed")
    if norm(next(s.iter_rows(min_row=3, max_row=3, values_only=True))[0]) != "id":
        raise ValueError("Schranner ID header missing")
    # Use internal key only for counting. Never write/export IDs, rows or characteristics.
    rows = [r for r in s.iter_rows(min_row=5, values_only=True) if r[0] is not None and r[1] is not None and num(r[2])]
    if len({r[0] for r in rows}) != len(rows):
        raise ValueError("Schranner duplicate ID")
    adults = [r for r in rows if r[2] >= 18]
    missing = {label: sum(not num(r[i]) for r in adults) for i, label in required.items() if i != 2}
    complete = sum(all(num(r[i]) for i in required) for r in adults)
    # S6 and S8 are grouped metabolite results, not a separate person's glycolytic reference.
    if "mean baseline" not in norm(wb["Supplementary Table S6"]["A1"].value) or "group-specific" not in norm(wb["Supplementary Table S8"]["A1"].value):
        raise ValueError("Schranner unexpected metabolomics summary")
    wb.close()
    takei = subprocess.check_output(["pdftotext", "-layout", str(paths["takei"]), "-"], text=True)
    t = norm(takei)
    if not all(x in t for x in ["individual pre-post performance improvement", "characteristics of participants", "personal best records", "100-m", "200-m", "400-m"]):
        raise ValueError("Takei unexpected appendix structure")
    return {
        "mangini":{"table_shapes":dims,"group_summary_tables":2,"regression_table":1,"individual_rows_admissible":0,"reason":"group summaries and regression only, no paired athlete values"},
        "schranner":{"sheets":len(wb.sheetnames),"phenotype_rows_with_id_group_numeric_age":len(rows),"adults":len(adults),"complete_aerobic_strength_clearance_adults":complete,"missing_among_adults":missing,"individual_rows_admissible":0,"reason":"ramp max load, strength and lactate clearance are not sprint power and independent glycolytic reference"},
        "takei":{"figure_individual_performance_change":1,"participant_characteristics_table":1,"individual_rows_admissible":0,"reason":"no participant-level same-sport aerobic anchor and distinct lactate reference reported in appendix"},
        "g_index_fit":False,"eligible_pairs":0
    }

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("directory",type=Path)
    args=p.parse_args()
    print(json.dumps(main(args.directory),sort_keys=True,indent=2))
