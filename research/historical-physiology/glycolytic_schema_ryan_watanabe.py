"""Read-only schema audit of two author-released files; never output individual rows.
Usage: python research/historical-physiology/glycolytic_schema_ryan_watanabe.py RYAN.xlsx WATANABE.docx
Frozen phase I: 5275b589 and 9d3553b0. No fit or scientific admission.
"""
import argparse
import hashlib
import json
from pathlib import Path
import openpyxl
from docx import Document

RYAN_SHA = "cbaacf3151109cdc2c16e623bda805c7910e90e3330db404c9d0c38073ea6550"
WATANABE_SHA = "575ccd2e348389af3b00f58b489ae99f33a17b90f8e435f96e3f3f0844b006b9"
RYAN_HEADER = (
    "Participant Code", "Height (m)", "Body Mass (kg)", "Endomorphy",
    "Mesomorphy", "Ectomorphy", "Chest 3RM (kg)", "Squat 3RM (kg)",
    "Peak Power Output (W)", "Mean Power Output (W)",
    "Minimum Power Output (W)", "Fatigue Index (%)", "Time to peak (s)",
)
WAT_HEADER = ("Participant", "vV̇O2peak", "vV̇O2peak+2", "vV̇O2peak+4",
              "vV̇O2peak+6", "vV̇O2peak+8", "vV̇O2peak+10")

def checked(path, expected):
    digest = hashlib.sha256(Path(path).read_bytes()).hexdigest()
    if digest != expected:
        raise ValueError("unapproved source hash: refusing to parse")
    return digest

def audit(ryan, watanabe):
    rh = checked(ryan, RYAN_SHA)
    wh = checked(watanabe, WATANABE_SHA)
    wb = openpyxl.load_workbook(ryan, read_only=True, data_only=True)
    try:
        if len(wb.worksheets) != 1:
            raise ValueError("unexpected worksheets")
        sh = wb.worksheets[0]
        head = tuple(next(sh.iter_rows(min_row=2, max_row=2, values_only=True)))
        if head != RYAN_HEADER or (sh.max_row, sh.max_column) != (38, 13):
            raise ValueError("unexpected Ryan-Stewart schema")
        r = {"sha256": rh, "sheet_count": 1, "rows_including_headers": sh.max_row,
             "columns": sh.max_column, "potential_data_rows": sh.max_row - 2,
             "available_mechanical_columns": 3,
             "missing_required_fields": ["individual_age", "MAP", "pre_sprint_lactate",
                                         "5min_post_sprint_lactate"],
             "admissible_pairs": 0}
    finally:
        wb.close()
    doc = Document(watanabe)
    if len(doc.tables) != 4:
        raise ValueError("unexpected Watanabe tables")
    for t in doc.tables:
        if (len(t.rows), len(t.columns)) != (17, 7) or tuple(c.text.strip() for c in t.rows[0].cells) != WAT_HEADER:
            raise ValueError("unexpected Watanabe schema")
    titles = [p.text for p in doc.paragraphs if p.text.startswith("Supplemental Table")]
    prefixes = ["Supplemental Table 1 The individual changes in velocity constant representing lactate exchange ability",
                "Supplemental Table 2 The individual changes in velocity constant representing lactate removal ability",
                "Supplemental Table 3 The individual changes in quantity of lactate accumulated",
                "Supplemental Table 4 The individual changes in blood lactate concentrations at the onset of recovery"]
    if len(titles) != 4 or any(not t.startswith(p) for t, p in zip(titles, prefixes)):
        raise ValueError("unexpected Watanabe table definitions")
    w = {"sha256": wh, "table_count": 4, "rows_including_headers_per_table": 17,
         "columns_per_table": 7,
         "relative_speed_levels": 6,
         "modeled_outputs": ["gamma1", "gamma2", "QLaA", "La(0)"],
         "missing_required_fields": ["individual_age", "absolute_vVO2peak",
                                     "individual_VO2peak", "measured_peak_lactate"],
         "admissible_pairs": 0}
    return {"research_only": True, "ryan_stewart": r, "watanabe": w,
            "fit_executed": False, "admissible_pairs_total": 0}

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("ryan")
    p.add_argument("watanabe")
    a = p.parse_args()
    print(json.dumps(audit(a.ryan, a.watanabe), sort_keys=True, indent=2))
