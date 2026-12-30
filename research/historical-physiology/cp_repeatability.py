"""Research only. Aggregate the pinned Triska et al. S1 workbook (2017)."""
import hashlib
import json
import math
from pathlib import Path
import statistics
import sys
import xml.etree.ElementTree as ET
import zipfile

SOURCE_SHA256 = "734745bf2602201dc2c2e2894ac2ccdab1d5bc1550acec2fc048ca5e706059de"


def summarize(pairs, divisor, margin):
    if not all(math.isfinite(x) and x > 0 for x in (divisor, margin)):
        raise ValueError("Invalid unit divisor or resolution margin")
    differences = []
    missing = 0
    for first, second in pairs:
        if first is None or second is None:
            missing += 1
            continue
        if not all(math.isfinite(x) and x > 0 for x in (first, second)):
            raise ValueError("Invalid parameter estimate")
        differences.append((second - first) / divisor)
    if len(differences) < 2:
        raise ValueError("Insufficient pairs for agreement limits")
    bias = statistics.mean(differences)
    sd = statistics.stdev(differences)
    lower, upper = bias - 1.96 * sd, bias + 1.96 * sd
    return dict(n=len(differences), excluded=missing, bias=bias, sd=sd,
                mae=statistics.mean(map(abs, differences)), lower=lower, upper=upper,
                within=sum(abs(x) <= margin for x in differences),
                feasible=len(differences) >= 8,
                resolves=len(differences) >= 8 and lower >= -margin and upper <= margin)


def analyze(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SOURCE_SHA256:
        raise ValueError("Unexpected source workbook")
    with zipfile.ZipFile(path) as workbook:
        sheet = ET.fromstring(workbook.read("xl/worksheets/sheet1.xml"))
    def value(column, row):
        text = sheet.findtext(f".//{{*}}c[@r='{column}{row}']/{{*}}v")
        return float(text) if text is not None else None
    def pairs(first, second):
        return [(value(first, i), value(second, i)) for i in range(4, 14)]
    return {"CP_W": summarize(pairs("D", "F"), 1, 10),
            "Wprime_kJ": summarize(pairs("E", "G"), 1000, 2)}


if __name__ == "__main__":
    print(json.dumps(analyze(Path(sys.argv[1])), indent=2))
