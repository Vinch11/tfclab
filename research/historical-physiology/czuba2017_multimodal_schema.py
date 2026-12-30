#!/usr/bin/env python3
"""Aggregate-only schema/key audit, not a physiological model. Requires pdftotext."""
import collections
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

FILES = {
    "swim": ("pone.0180380.s002.pdf", "f0e8d7b6267ed844f0fce6ed32a7091ed94242f43712fee973426a21cdbe2528", (6,)),
    "leg_ramp": ("pone.0180380.s005.pdf", "f51d478566e31500ef3f6807eebd15c172dc4005e22036b654321dadb48b071c", (16, 8)),
    "arm_wingate": ("pone.0180380.s006.pdf", "7d5e81cffb36dfd079cac5de1f21e9a2295dc45b43868ae5ee32324040779c51", (10, 10)),
}
ROW = re.compile(r"^\s*[HC]\s+\d+\s+")
NUMBER = re.compile(r"[-+]?\d+(?:[.,]\d+)?")
def audit(folder: Path):
    summaries, keys = {}, {}
    for kind, (filename, expected_sha, widths) in FILES.items():
        path = folder / filename
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected_sha:
            raise ValueError(f"{kind}: hash mismatch")
        t = subprocess.check_output(["pdftotext", "-layout", str(path), "-"], text=True)
        sections = [[line.split() for line in page.splitlines() if ROW.match(line)]
                    for page in t.split("\f")]
        sections = [rows for rows in sections if rows]
        if len(sections) != len(widths):
            raise ValueError(f"{kind}: number of sections")
        sets = []
        for rows, width in zip(sections, widths):
            if any(len(r) != width for r in rows):
                raise ValueError(f"{kind}: unexpected width")
            # Validate fields structurally; avoid returning values or keys.
            if any(not all(NUMBER.fullmatch(v) for v in r[2:]) for r in rows):
                raise ValueError(f"{kind}: nonnumeric field")
            ks = {tuple(r[:2]) for r in rows}
            if len(ks) != len(rows):
                raise ValueError(f"{kind}: duplicate group/subject")
            sets.append(ks)
        common = set.intersection(*sets)
        keys[kind] = common
        summaries[kind] = {
            "rows_by_section": [len(s) for s in sections],
            "common_keys": len(common),
            "group_counts": dict(sorted(collections.Counter(k[0] for k in common).items())),
            "age_marker_present": bool(re.search(r"\bage\b", t, re.I)),
        }
    joined = set.intersection(*keys.values())
    return {
        "sources": summaries,
        "distinct_joined_keys": len(joined),
        "joined_group_counts": dict(sorted(collections.Counter(k[0] for k in joined).items())),
        "same_modality_maximal_short_and_aerobic_anchor": 0,
        "adult_individually_attested": 0,
        "admissible_g_index_pairs": 0,
        "model_fit": False,
        "why": ["leg ramp != arm Wingate or pool swim",
                "swim 100/200m != independent maximal aerobic measurement",
                "lactate 3min after two Wingates != peak of single sprint",
                "no individual age in the three prespecified supplements"],
    }
if __name__ == "__main__":
    print(json.dumps(audit(Path(sys.argv[1])), indent=2, sort_keys=True))
