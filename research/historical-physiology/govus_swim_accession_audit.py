"""Schema-only check of the preregistered Govus public accession.
Does not read metabolite values, output IDs, or make physiological predictions.
Requires openpyxl; input stays outside Git.
"""
import argparse
import hashlib
import json
from pathlib import Path
from openpyxl import load_workbook

SHA256 = "f935165af942309fc1f38587c16e56117cadcb4b6ac030b8aac496832cf2c03a"

def audit(path):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != SHA256:
        raise ValueError("Unexpected accession SHA256; stop before parsing.")
    wb = load_workbook(path, read_only=True, data_only=True)
    try:
        dimensions = {s.title: [s.max_row, s.max_column] for s in wb}
        headers = {
            s.title: {str(x).strip().lower() for x in next(s.values) if x is not None}
            for s in wb if not s.title.startswith("dict_")
        }
        wide = wb["wide_data"]
        if next(wide.values)[0] != "athlete_id":
            raise ValueError("Unexpected participant key")
        n_ids = len({v for (v,) in wide.iter_rows(min_row=2, max_col=1, values_only=True)
                     if v is not None})
        all_headers = set.union(*headers.values())
        required = {
            "individual_age": {"age", "age_years", "adult_status"},
            "stroke": {"stroke", "swimming_stroke", "technique"},
            "sprint_speed": {"sprint_speed", "peak_speed", "vpeak", "vmax", "speed"},
            "independent_aerobic_anchor": {"vo2max", "vo2peak", "critical_speed", "cs", "css", "vma"},
        }
        present = {k: sorted(v & all_headers) for k, v in required.items()}
        # Fail closed for this immutable accession. Presence of columns would not
        # itself establish protocol compatibility or eligibility.
        return {
            "sha256": digest, "dimensions_including_header": dimensions,
            "unique_key_count_wide": n_ids, "required_header_hits": present,
            "plasma_lactic_acid_header": "lactic_acid" in headers["wide_data"],
            "log2_plasma_lactic_acid_header": "log2_lactic_acid" in headers["log2fc_wide_data"],
            "eligible_pairs": 0, "fit_performed": False,
            "reason": "Adult/stroke and mechanical/independent aerobic inputs not established in this accession."
        }
    finally:
        wb.close()

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("workbook", type=Path)
    print(json.dumps(audit(p.parse_args().workbook), indent=2, sort_keys=True))
