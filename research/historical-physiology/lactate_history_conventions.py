"""Research only. Compare two definitions of a 15-s cycling blood lactate rate."""
from collections import defaultdict
from datetime import date
from decimal import Decimal as D
from hashlib import sha256
from math import hypot, sqrt
from statistics import mean
import json
import sys

from vlamax_reference_audit import assess, read_source
from vlamax_prior_power import split_pairs

CORRECTED = "power_drop_3.5pct"
UNCORRECTED = "whole_sprint"
CEILING = D(".38")
MARGIN = D(".02")


def route(record, as_of, requested):
    """Structured metadata triage after source verification, never an admission."""
    if record.get("sport") != "bike" or record.get("seconds") != 15:
        return "outside_protocol"
    if record.get("unit") != "mmol/L/s" or record.get("convention") not in (CORRECTED, UNCORRECTED):
        return "verify_existing_source"
    if not all(isinstance(record.get(k), str) and record[k].strip()
               for k in ("source_ref", "sprint_ref", "sampling_protocol")):
        return "verify_existing_source"
    try:
        measured = date.fromisoformat(record["date"])
        cutoff = date.fromisoformat(as_of)
        value = D(str(record["value"]))
    except (KeyError, ValueError, ArithmeticError, TypeError):
        return "verify_existing_source"
    if not value.is_finite() or value <= 0 or measured >= cutoff:
        return "verify_existing_source"
    if requested == "historical_observation":
        return "describe_dated_source"
    if requested == record["convention"]:
        return "review_protocol_match"
    return "incompatible_or_unvalidated"


def visit(row):
    check = assess(row)
    if not check or not all(check[:2]):
        raise ValueError("Reference formula cannot be verified")
    published = D(row["VLamax"])
    change = D(row["Pk BLC"]) - D(row["HLa-1"])
    whole = change / 15
    plo, phi = published - D(".0005"), published + D(".0005")
    wlo, whi = max(D(0), change-D(".1"))/15, (change+D(".1"))/15
    gap = published-whole
    # Interval rectangles conservatively allow unknown dependence of rounding.
    delta_lo, delta_hi = plo-whi, phi-wlo
    return dict(corrected=published, whole=whole, gap=gap,
                large=abs(gap)>MARGIN,
                large_certain=delta_lo>MARGIN or delta_hi < -MARGIN,
                large_possible=delta_hi>MARGIN or delta_lo < -MARGIN,
                flip=(published>CEILING)!=(whole>CEILING),
                flip_certain=(plo>CEILING and whi<=CEILING) or (wlo>CEILING and phi<=CEILING),
                flip_possible=(phi>CEILING and wlo<=CEILING) or (whi>CEILING and plo<=CEILING))


def external(constant, n=50, average=.42, sd=.11, half=.005):
    # Table 2, Meixner et al. 2026. Sample SD to empirical population SD.
    c = float(constant)
    scale = sqrt((n-1)/n)
    lo, hi = c-average-half, c-average+half
    return dict(constant=c, bias=c-average, bias_bounds=[lo,hi],
                rmse=hypot(c-average,scale*sd),
                rmse_bounds=[hypot(max(lo,-hi,0),scale*(sd-half)),
                             hypot(max(abs(lo),abs(hi)),scale*(sd+half))])


def summarize(records):
    errors = [x["gap"] for x in records]
    return dict(n=len(records), mean_gap=float(mean(errors)),
                mae=float(mean(map(abs, errors))), maximum=float(max(map(abs, errors))),
                **{k:sum(x[k] for x in records) for k in
                   ("large","large_certain","large_possible","flip","flip_certain","flip_possible")})


def analyze(xml):
    rows = read_source(xml)
    pairs = defaultdict(dict)
    for row in rows:
        key, session = row["Subj #"].strip(), row["Session"]
        if not key or session not in ("1","2") or session in pairs[key]:
            raise ValueError("Ambiguous subject/visit")
        pairs[key][session] = visit(row)
    if len(pairs)!=30 or any(set(p)!= {"1","2"} for p in pairs.values()):
        raise ValueError("Expected 30 complete pairs")
    training = sorted(pairs, key=lambda k: sha256(("Harnish-A1-step10-v1|"+k).encode()).hexdigest())[:10]
    fixed = {k:mean(pairs[i]["2"][k] for i in training) for k in ("corrected","whole")}
    original, _, _ = split_pairs(rows)
    if [float(pairs[i]["2"]["corrected"]) for i in training] != list(original[:,2]):
        raise ValueError("Step 10 training partition differs")
    return dict(visits={j:summarize([p[j] for p in pairs.values()]) for j in ("1","2")},
                external={k:external(v) for k,v in fixed.items()})


if __name__ == "__main__":
    print(json.dumps(analyze(sys.argv[1]), indent=2, allow_nan=False))
