"""Audit the immutable Bizas accessions. No physiological values or identifiers output."""
import argparse
import csv
import hashlib
import json
from pathlib import Path

FILES={
 "lactate": ("2d3c9641485ef8be34f0fa3c283455047e30bbba834a39f16ac755802d0af650",1485),
 "pretests": ("66a5a3accbe9c896b17d769eedd5d9d0ae106174908c828d90a5b240c08adc72",1760),
 "sprint30": ("c680326a8ca8a7857f979aee99404cf7ade9f864e20863028e2963bdf07bce92",9388),
}

def audit(root):
    # Verify the complete immutable file set before CSV parsing.
    for stem,(sha,nbytes) in FILES.items():
        b=(root/f"bizas-{stem}.csv").read_bytes()
        if len(b)!=nbytes or hashlib.sha256(b).hexdigest()!=sha:
            raise ValueError(f"{stem}: accession fingerprint mismatch")
    result={}
    keys={}
    for stem in FILES:
        with (root/f"bizas-{stem}.csv").open(encoding="utf-8-sig",newline="") as stream:
            rows=list(csv.reader(stream))
        if len(rows)<3 or any(len(r)!=len(rows[0]) for r in rows):
            raise ValueError("unexpected CSV shape")
        # First two columns compare literal key pairs in memory only. They are
        # not labeled in the file; count overlap without asserting pseudonyms.
        k=[(r[0],r[1]) for r in rows[2:] if r[0].strip()]
        if any(not y.strip() for x,y in k) or len(set(k))!=len(k):
            raise ValueError("incomplete or duplicate apparent key")
        keys[stem]=set(k)
        headers={x.strip().casefold() for row in rows[:2] for x in row}
        checks={
            "age_fields":sorted(headers & {"age","age (years)","age_years","adult","adult_status"}),
            "mss_field": "max speed" in headers,
            "yoyo_terminal_field": "mav" in headers,
            "preliminary_acceleration_field":bool(headers & {"10m","10 m","0-10m","0-10 m","40m","40 m","0-40 m","0-40m"}),
            "explicit_condition_names":sorted(headers & {"passive","mod","high","low intensity recovery","high intensity recovery"}),
        }
        result[stem]={"rows_including_headers_and_summary":len(rows),
                      "columns":len(rows[0]),"distinct_apparent_keys":len(k),
                      "fields":checks,"sha256":FILES[stem][0]}
    result["common_apparent_key_pairs"]=len(set.intersection(*keys.values()))
    # Exact immutable version: no age or labeled key, lactate blocks lack
    # condition headers. Never infer adult status from group age or block order.
    result["eligible_pairs"]=0
    result["fit_performed"]=False
    result["reason"]="Adult status not established; key semantics and lactate condition mapping not documented; no independent physiological aerobic anchor."
    return result

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("data_dir",type=Path)
    print(json.dumps(audit(p.parse_args().data_dir),sort_keys=True,indent=2))
