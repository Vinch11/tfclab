"""Aggregate-only replay of TFCL's pinned running component on Quittmann V1."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
from statistics import mean
import subprocess

from openpyxl import load_workbook


WORKBOOK_SHA = "bafce7a588750a5f0ce89ae4205455cf61b41ef0d8d354addbd2fe84d037ca7f"
EPS = 1e-12
NODE = """
const fs = require('node:fs');
const {estimateVLamaxCap,canEstimateVLamaxCap} = require(process.argv[1]);
const outputs = JSON.parse(fs.readFileSync(0,'utf8')).map(fields => {
  const input = {vma:null,paceThresholdSecPerKm:null,...fields};
  const {value,method,confidence} = estimateVLamaxCap(input);
  return {value,method,confidence,available:canEstimateVLamaxCap(input)};
});
process.stdout.write(JSON.stringify(outputs));
"""


def replay(inputs, bundle):
    run = subprocess.run(["node", "-e", NODE, str(bundle.resolve())],
                         input=json.dumps(inputs, allow_nan=False), text=True,
                         check=True, capture_output=True)
    return json.loads(run.stdout)


def errors(predictions, targets):
    residuals = [x - y for x, y in zip(predictions, targets, strict=True)]
    return dict(mae=mean(map(abs, residuals)), bias=mean(residuals),
                rmse=math.sqrt(mean(e*e for e in residuals)),
                within_002=sum(abs(e) <= .02 + EPS for e in residuals))


def evaluate(workbook, bundle):
    if sha256(workbook.read_bytes()).hexdigest() != WORKBOOK_SHA:
        raise ValueError("Unexpected workbook version")
    book = load_workbook(workbook, read_only=True, data_only=True)
    try:
        table = iter(book["Supplement_R1"].values)
        headers = next(table)
        rows = [dict(zip(headers, row, strict=True)) for row in table]
    finally:
        book.close()
    if len(rows) != 16 or len({r["ID"] for r in rows}) != 16 or any(r["ID"] is None for r in rows):
        raise ValueError("Unexpected cohort membership")
    durations = [r["t_test_LB_2"] for r in rows]
    prior = [r["Vlamax_LB_tinter_2"] for r in rows]
    target = [r["Vlamax_LB_tinter_3"] for r in rows]
    if not all(math.isfinite(x) and x > 0 for x in durations + prior + target):
        raise ValueError("Missing or invalid primary measurements")
    controls = replay([{}, {"vlamaxRunMeasured": .503}, {"vlamaxRunMeasured": 1.25}], bundle)
    if [(c["method"], c["value"]) for c in controls] != [
            ("insufficient", 0), ("mesure_labo", .5), ("mesure_labo", .9)]:
        raise ValueError("Pinned component did not reproduce software controls")
    mechanical = replay([{"sprint15sDistance": 100} if d == 15 else {} for d in durations], bundle)
    reused = replay([{"vlamaxRunMeasured": x} for x in prior], bundle)
    if any(v["method"] != "mesure_labo" for v in reused):
        raise ValueError("Prior lactate pathway returned unexpected method")
    values = [v["value"] for v in reused]
    delta = [abs(v-y) - abs(x-y) for v, x, y in zip(values, prior, target, strict=True)]
    return dict(n=len(rows), exact_15s=durations.count(15), controls=len(controls),
                mechanical_insufficient=sum(v["method"] == "insufficient" for v in mechanical),
                prior_only_available=sum(v["available"] for v in reused),
                confidence_values=sorted({v["confidence"] for v in reused}),
                changed=sum(abs(x-v) > EPS for x, v in zip(prior, values, strict=True)),
                prior_outside_component_range=sum(x < .2 or x > .9 for x in prior),
                better=sum(d < -EPS for d in delta), worse=sum(d > EPS for d in delta),
                equal=sum(abs(d) <= EPS for d in delta), component=errors(values, target),
                persistence=errors(prior, target))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("bundle", type=Path)
    args = parser.parse_args()
    print(json.dumps(evaluate(args.workbook, args.bundle), indent=2))
