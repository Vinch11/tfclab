"""Aggregate-only audit of instrumented running Pmax across protocols, no physiology prediction."""
import hashlib
import json
import math
import statistics as st
import sys
from pathlib import Path

import openpyxl
from scipy.stats import binomtest

SHA = "e95871d0dc9bb8c357126827426824383ac06c794192eeb1831bdced1e6eb2bf"
N = 9
MARGIN = .05

def prepare(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected source SHA256")
    sheet = openpyxl.load_workbook(path, data_only=True, read_only=True)["Experiment 1"]
    if (sheet.max_row, sheet.max_column) != (12, 13):
        raise ValueError("Unexpected dimensions")
    cols = (3, 8, 13)
    if [sheet.cell(2, c).value for c in cols] != ["AO3'1", "AO3'2", "AO30s"]:
        raise ValueError("Unexpected protocol headers")
    if [sheet.cell(3, c).value for c in cols] != ["Pmax/kg"] * 3:
        raise ValueError("Unexpected measure headers")
    rows = []
    seen = set()
    for r in sheet.iter_rows(min_row=4, max_row=12, values_only=True):
        keys = [r[c-2] for c in cols]
        if keys[0] is None or len(set(keys)) != 1 or keys[0] in seen:
            raise ValueError("Missing, duplicate or unaligned subject")
        seen.add(keys[0])
        vals = [r[c-1] for c in cols]
        if not all(isinstance(v, (int,float)) and not isinstance(v,bool)
                   and math.isfinite(v) and v > 0 for v in vals):
            raise ValueError("Missing or nonpositive measurement: audit stops")
        rows.append(vals)
    return rows

def compare(rows, source, target):
    x = [r[source] for r in rows]
    y = [r[target] for r in rows]
    n = len(y)
    e = [(a-b)/b for a,b in zip(x,y)]
    raw = [a-b for a,b in zip(x,y)]
    b0 = [abs(st.median(y[:i]+y[i+1:])-y[i])/y[i] for i in range(n)]
    mae = st.mean(map(abs,e))
    bias = st.mean(e)
    sd = st.stdev(e)
    hits = sum(abs(v) <= MARGIN for v in e)
    ci = binomtest(hits,n).proportion_ci(confidence_level=.95,method="exact")
    # Max of 8 other residuals; descriptive, not a 90% conformal interval.
    coverage = 0
    widths = []
    for i in range(n):
        q = max(abs(v) for j,v in enumerate(e) if j != i)
        if q < 1:
            lo,hi = x[i]/(1+q),x[i]/(1-q)
            coverage += lo <= y[i] <= hi
            widths.append(100*(hi-lo)/x[i])
        else:
            coverage += 1
            widths.append(math.inf)
    return {
        "n":n, "mae_rel_pct":100*mae, "rmse_rel_pct":100*math.sqrt(st.mean(v*v for v in e)),
        "bias_rel_pct":100*bias, "loa_rel_pct":[100*(bias-1.96*sd),100*(bias+1.96*sd)],
        "mae_w_kg":st.mean(map(abs,raw)), "bias_w_kg":st.mean(raw),
        "within_5pct":hits, "hit_ci95_pct":[100*ci.low,100*ci.high],
        "b0_loo_median_mae_rel_pct":100*st.mean(b0),
        "max_other_errors_descriptive_coverage":coverage,
        "max_other_errors_descriptive_median_width_pct_of_prediction":
            st.median(widths) if math.isfinite(st.median(widths)) else None,
        "formal_90pct_interval":"unbounded; 8 calibration residuals cannot support rank 9",
        "screen": {"complete":n==N,"mae":mae<=MARGIN,"bias":abs(bias)<=MARGIN/2,
                   "within":hits/n>=.9,"beats_b0":mae<st.mean(b0)}
    }

if __name__=="__main__":
    rows=prepare(Path(sys.argv[1]))
    report={"sha256":SHA,"primary_ao3_1_vs_ao30":compare(rows,0,2),
            "sensitivity_ao3_2_vs_ao30":compare(rows,1,2),
            "retest_ao3_1_vs_ao3_2":compare(rows,0,1)}
    print(json.dumps(report,indent=2,sort_keys=True,allow_nan=False))
