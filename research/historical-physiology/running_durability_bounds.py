"""Audit aggregate paired durability measures, Hunter and Muniz-Pumares (2025)."""
import argparse
from decimal import Decimal
import hashlib
import json
from math import hypot, sqrt
from pathlib import Path
import xml.etree.ElementTree as ET

from season_lactate_bounds import paired_bounds


def inputs(first, last):
    values = [Decimal(x.strip()) for cell in (first, last) for x in cell.split("±")]
    m1, sd1, m2, sd2 = values
    precision = {v.as_tuple().exponent for v in values}
    if len(precision) != 1:
        raise ValueError("Mixed precision requires separate rounding intervals")
    step = Decimal(10) ** precision.pop()
    return paired_bounds(18, float(m1), float(m2), float(sd1), float(sd2), float(step / 2))


def extract(path):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != "f6d1cff960b273ae594534b26692e25d1046988a6fd02cbf03b4d57188f17b97":
        raise ValueError("Unexpected article revision")
    table, = [t for t in ET.fromstring(data).iter("table-wrap") if t.findtext("label") == "TABLE 3"]
    result = {}
    for row in table.findall(".//tbody/tr"):
        label, pre, post, effect = [" ".join("".join(c.itertext()).split()) for c in row]
        result[label.rstrip("*")] = inputs(pre, post)
    result["relative VO2peak"] = inputs("56.7 ± 7.2", "53.4 ± 6.3")
    result["absolute VO2peak"] = inputs("3.64 ± 0.81", "3.37 ± 0.71")
    # The discussion supplies paired differences for relative VO2 at LT.
    result["relative VO2 at LT, from paired change"] = {
        "rmse": [hypot(mu, sqrt(17/18)*sd) for mu,sd in ((2.65,2.25),(2.75,2.35))]}
    return result


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("article", type=Path)
    print(json.dumps(extract(cli.parse_args().article), ensure_ascii=False, indent=2))
