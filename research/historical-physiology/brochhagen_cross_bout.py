#!/usr/bin/env python3
"""Separate RA-to-RS concentration-response transfer; aggregate only."""
import argparse
import hashlib
import json
import math
from collections import Counter
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
import brochhagen_glycolytic as prior

def load(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != prior.SHA:
        raise ValueError("source hash mismatch")
    w = load_workbook(path, read_only=True, data_only=True)
    ant = prior.rows(w["Anthropometric characteristics"], 1,
                     [(0, 1, "Age (y)"), (0, 3, "Body mass (kg)")])
    aer = prior.rows(w["Interval Shuttle Run Test"], 1, [(0, 1, "VO2peak (ml/min/kg)")])
    ra = prior.rows(w["Repeated accelerations"], 2,
                    [(0, 1, "Vpeak (m/s)"), (0, 2, "ACCpeak (m/s2)"), (0, 3, "DECpeak (m/s2)")])
    rs = prior.rows(w["Repeated sprints"], 2,
                    [(0, 6, "Lactatepre (mmol/l)"), (0, 7, "Lactatepeak (mmol/l)")])
    if not ant.keys() == aer.keys() == ra.keys() == rs.keys():
        raise ValueError("unmatched study keys")
    usable, excluded = [], Counter()
    for k in sorted(ant):
        a,b,r,s = ant[k],aer[k],ra[k],rs[k]
        age,mass,vo2,v,acc,dec,pre,post = a[1],a[3],b[1],r[1],r[2],r[3],s[6],s[7]
        if not all(type(x) in (float,int) and math.isfinite(x) for x in (age,mass,vo2,v,acc,dec,pre,post)):
            excluded["non_numeric"] += 1
        elif not 18 <= age <= 30:
            excluded["age"] += 1
        elif min(mass,vo2,v,acc,abs(dec)) <= 0 or pre < 0 or post < pre:
            excluded["invalid"] += 1
        else:
            usable.append([v,vo2,acc,abs(dec),post-pre])
    return np.asarray(usable), dict(excluded)

def evaluate(a, excluded):
    # At n>=11 the prior evaluator's inner quantile index is feasible without clipping.
    if len(a)<11:
        return {"n":len(a),"excluded":excluded,"reason":"insufficient complete cases for frozen interval"}
    prior.MODELS = {"B0":(), "B1":(0,), "B2":(1,), "B3":(0,1), "M1":(0,1,2,3)}
    out = prior.evaluate(a,excluded)
    out["scope"] = "RA separate-visit mechanics and J1 VO2peak to RS lactate rise; randomized visit order unknown; not temporal, external or glycolytic flux validation"
    return out

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("workbook")
    print(json.dumps(evaluate(*load(p.parse_args().workbook)),indent=2,sort_keys=True,allow_nan=False))
