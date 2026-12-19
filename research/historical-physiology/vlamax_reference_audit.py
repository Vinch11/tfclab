"""Arithmetic traceability of cycling blood-lactate rates in Harnish A1; research only."""
from collections import defaultdict
from decimal import Decimal as D, InvalidOperation
import hashlib
import json
from pathlib import Path
from statistics import median
import sys
import xml.etree.ElementTree as ET

SHA = "c3f281618ab0da75f068965a1f92b52638b4413c301f6f4e3e597c577bc2ae27"
COLUMNS = ("HLa-1", "Pk BLC", "Talac", "VLamax")


def assess(row):
    try:
        pre, peak, alactic, rate = (D(str(row[name])) for name in COLUMNS)
    except (InvalidOperation, KeyError):
        return None
    if not all(x.is_finite() for x in (pre, peak, alactic, rate)):
        return None
    if not (0 <= pre <= peak and 0 <= alactic and alactic + D(".5") < 15 and rate > 0):
        return None
    delta = peak - pre
    low_delta = max(D(0), delta - D(".1"))
    high_delta = peak + D(".05") - max(D(0), pre - D(".05"))
    def compatible(time_half_unit):
        # Cross multiplication includes exact endpoint ties.
        longest = 15 - max(D(0), alactic - time_half_unit)
        shortest = 15 - alactic - time_half_unit
        return (rate + D(".0005")) * longest >= low_delta and (
            rate - D(".0005")) * shortest <= high_delta
    return (compatible(D(".5")), compatible(D(0)), abs(delta / (15-alactic) - rate))


def summarize(rows):
    visits = defaultdict(dict)
    for row in rows:
        subject, visit = row["Subj #"], row["Session"]
        if not subject or visit not in ("1", "2") or visit in visits[subject]:
            raise ValueError("Invalid or ambiguous visit")
        visits[subject][visit] = assess(row)
    report = {}
    residuals = []
    for visit in ("1", "2"):
        observed = [v[visit] for v in visits.values() if visit in v]
        usable = [v for v in observed if v is not None]
        report[visit] = dict(rows=len(observed), invalid=len(observed)-len(usable),
                             wide=sum(v[0] for v in usable), exact_time=sum(v[1] for v in usable))
        residuals.extend(v[2] for v in usable)
    pairs = sum(all(v.get(k) is not None and v[k][0] for k in ("1","2"))
                for v in visits.values())
    return dict(by_visit=report, participants=len(visits), both_compatible=pairs,
                median_abs=float(median(residuals)) if residuals else None,
                max_abs=float(max(residuals)) if residuals else None)


def read_source(path):
    data = Path(path).read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA:
        raise ValueError("Unknown source revision")
    table, = [w for w in ET.fromstring(data).iter("table-wrap") if w.findtext("label") == "Table A1"]
    names = ["".join(c.itertext()).strip() for c in table.findall(".//thead/tr/*")]
    if len(set(names)) != len(names) or not set(COLUMNS + ("Subj #","Session")).issubset(names):
        raise ValueError("Unexpected columns")
    return [dict(zip(names, ("".join(c.itertext()).strip() for c in row), strict=True))
            for row in table.findall(".//tbody/tr")]


if __name__ == "__main__":
    print(json.dumps(summarize(read_source(sys.argv[1])), allow_nan=False))
