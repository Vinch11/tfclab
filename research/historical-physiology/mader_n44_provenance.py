#!/usr/bin/env python3
"""Aggregate-only documentary audit. No participant-level output; no physiological fit."""
import argparse, hashlib, json, re
from pathlib import Path
EXPECTED={
 "origin_test":"757ee93873f5c6c2a8d98808d5586c524c959b35",
 "stable_test":"8554ae77484c5b6ec4d9c253888583d3e80c0bbc",
 "reference":"e577d23c0566103fe271d88d08d3ebd5ec01c673",
 "model":"85b069719d2ebb36c47b4811efec0b13029fc241",
 "literature":"5bb9c5f52346eb89eb0880e1f2f691235341a0a5",
}
def load_checked(path, expected):
    b=Path(path).read_bytes()
    if hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()!=expected:
        raise ValueError("unapproved Git blob")
    return b.decode("utf-8")
def cases(s):
    pattern=r'it\("([^"]+)", \(\) => \{\s*const result = calibrateVLamaxFromMLSS\(([^)]+)\);\s*expect\(result\)\.toBeGreaterThanOrEqual\(([^)]+)\);\s*expect\(result\)\.toBeLessThanOrEqual\(([^)]+)\);'
    return [(m[2],float(m[3]),float(m[4])) for m in re.finditer(pattern,s)]
def audit(files):
    d={k:load_checked(v,EXPECTED[k]) for k,v in files.items()}
    old,new=cases(d["origin_test"]),cases(d["stable_test"])
    if len(old)!=4 or len(new)!=4: raise ValueError("unexpected test structure")
    ref=json.loads(d["reference"])
    rows=ref["data"]
    if not isinstance(rows,list): raise ValueError("unexpected reference structure")
    # Keys only: no IDs, no values from reference records.
    common=set.intersection(*(set(row) for row in rows))
    required={"mlss","source_doi","protocol","split"}
    return {
        "documentary_only":True,
        "training_panel_size_claimed":44,
        "reference_records_in_internal_file":len(rows),
        "reference_common_field_names":sorted(common),
        "reference_records_with_all_literal_audit_fields":sum(required<=set(row) for row in rows),
        "reference_labeled_internal": "Internal Dataset" in ref["source"],
        "archetype_assertion_tests_before":len(old),
        "archetype_assertion_tests_after":len(new),
        "same_inputs":sum(v[0]==w[0] for v,w in zip(old,new)),
        "changed_bounds":sum(v[1:]!=w[1:] for v,w in zip(old,new)),
        "bounds_shift_up_on_both_ends":sum(w[1]>v[1] and w[2]>v[2] for v,w in zip(old,new)),
        "all_tests_before":len(re.findall(r"^\s*it\(",d["origin_test"],re.M)),
        "all_tests_after":len(re.findall(r"^\s*it\(",d["stable_test"],re.M)),
        "stable_test_explicit_not_ground_truth":"not the laboratory ground truth" in d["stable_test"],
        "literature_explicit_group_only":"statistiques de GROUPE" in d["literature"],
        "model_claims_n44":"N=44 laboratory profiles" in d["model"],
        "model_claims_rmse":all(x in d["model"] for x in ["RMSE 3.7%","RMSE 11.3%"])
    }
if __name__=="__main__":
    p=argparse.ArgumentParser()
    for key in EXPECTED:p.add_argument(key)
    print(json.dumps(audit(vars(p.parse_args())),sort_keys=True,indent=2))
