"""Research-only aggregate schema audit for two actually retained CC0 files.
No individual values, keys, or records emitted. Not a physiological test.
Usage: python duplessis_accession_audit.py /private/path/duplessis-0.txt /private/path/duplessis-5.txt
"""
import csv
import hashlib
import io
import json
import sys
from pathlib import Path

EXPECTED = (
    ("f70da8bd06c9da70c2e0993347b50d301ab94a24fab2f12b2f2f36715f8126b2",
     ("Time", "VO2", "CWR")),
    ("afeaa6068b2d9b8ad9fdbb16252aa996e7592f829c16ed739441ed0da8ed3dc4",
     ("Power", "Cadence", "Torque", "CWR", "Sprint", "Use", "Condition")),
)


def audit(path, expected):
    digest, header = expected
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError("Fingerprint mismatch; no output, do not substitute")
    rows = csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""))
    if tuple(next(rows)) != header:
        raise ValueError("Schema mismatch")
    n = 0
    for row in rows:
        if len(row) != len(header):
            raise ValueError("Nonrectangular CSV")
        n += 1
    return {"bytes": len(raw), "sha256": digest, "columns": len(header),
            "rows": n, "header": header,
            "adult_id_lactate_columns_present": False}


def main():
    if len(sys.argv) != 3:
        raise SystemExit("Supply both retained files (not the unretained main CSV)")
    evidence = [audit(p, e) for p, e in zip(sys.argv[1:], EXPECTED)]
    print(json.dumps({"scope": "two retained supplementary exemplars only",
                      "files": evidence, "admissible_pairs": 0,
                      "fit_executed": False, "main_csv_retained": False},
                     sort_keys=True))


if __name__ == "__main__":
    main()
