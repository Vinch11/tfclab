#!/usr/bin/env python3
"""Protocol and frozen runner — 25 Dec 2026, before evaluation of RA gas mean.

Primary v1 of e18ea980 asked for measured mean net oxygen uptake in RA, no
lactate input, independent RS response. The new Sensors supplementary workbook
did not contain this measured mean/time series. Separate phase 2
(9406d599, 041bfe58) stopped on the frozen cross-file provenance gate:
12 key matches but 0/12 three-energy agreement, no RS target opened, no fit.
No re-linking, alternate energy variant, unit conversion or use of Sensors data.

A genuinely different file route for the ORIGINAL gas-mean hypothesis is now
available: exact previously licensed Frontiers Datasheet1.xlsx, SHA256
ce5bfb38f92af8f49d9f19dedda1d5f71136f39f9c3d8943a1a364813d4199e4.
During phase-2 header audit, RA explicitly reports VO2mean 3-CM (ml/min/kg)
(column 13 zero-indexed), independent of GPS model. This column was never
used in the two earlier G-Index reports. The source's methods 2.2 and 2.4
report measured breath-by-breath gas and net oxygen uptake throughout;
it is an author-derived mean of gas measurements (not the raw time series).
Only that published RA mean used, no imputation/reconstruction, not the
simulated MPM column, no gas from target RS. Window exactly as reported
in this table; raw series/rest inclusion cannot be independently checked.
Distinct from primary v1 fully verified exercise window: exploratory
author-reported signal only. Data and target of this already studied
cohort not new; known previous scores, no confirmatory claim. No new
participant, no new independent centre, no temporal claim because RA and
RS visit order unknown. No retest or coach review.

Hypothesis: added RA measured-gas mean may carry distinct oxidative-response
information, beyond RA Vpeak and measured J1 VO2peak, for lactate rise on
separate RS visit. This is not a direct glycolytic measure or replacement
for VLamax, and cannot be inferred from Nolio/Garmin. Use one new signal
only, no feature selection, no scores from preceding failed file route.
All metric, model, and interval gates remain EXACTLY as v1 (MAE<=1 mmol/L,
gain>=15% vs strongest fixed baseline, >=2/3 individually improved,
abs bias<=0.5, >=80% within +/-1, coverage>=80%, median total finite
width<=4). Compare B0 mean, B1 Vpeak RA, B2 J1 VO2peak, B3 B1+B2 and
fixed old_M1 (B3+ACCpeak+|DECpeak|) on identical complete cases.
Candidate M1=B3+RA VO2mean 3-CM. n>=11 or stop. Existing frozen evaluator
ridge alpha=1 train-only, LOAO nested residual bands at nominal 90%;
no tuning. Outcome RS capillary lactate peak minus pre (1/3/5/7 min
sampling), distinct visit, no RS features. Target blood concentration
response rather than flux; no sprint MSS, MAS or true ASR; intermittent
sports men 18–30, not endurance or sprint-fresh. Report aggregate only.
This route uses a previously unexamined physiological signal, not rerun
or recalibration of a rejected mechanical candidate (old model comparator
fixed). No consumer implications even if positive; independent data,
temporal/retest and coach evaluation remain necessary. No changes stable,
UI, plans, rank, IA/DET, zones, Nolio, no transfer/contact/merge/deploy.
"""
import argparse
import hashlib
import json
import math
from collections import Counter
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
import brochhagen_glycolytic as prior

SHA = "ce5bfb38f92af8f49d9f19dedda1d5f71136f39f9c3d8943a1a364813d4199e4"
MODELS = {"B0": (), "B1": (0,), "B2": (1,), "B3": (0, 1),
          "old_M1": (0, 1, 2, 3), "M1": (0, 1, 4)}
def load(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != SHA:
        raise ValueError("source hash mismatch")
    w = load_workbook(path, read_only=True, data_only=True)
    ant = prior.rows(w["Anthropometric characteristics"],1,
                     [(0,1,"Age (y)"),(0,3,"Body mass (kg)")])
    aer = prior.rows(w["Interval Shuttle Run Test"],1,
                     [(0,1,"VO2peak (ml/min/kg)")])
    ra = prior.rows(w["Repeated accelerations"],2,
                    [(0,1,"Vpeak (m/s)"),(0,2,"ACCpeak (m/s2)"),
                     (0,3,"DECpeak (m/s2)"),(0,13,"VO2mean 3-CM (ml/min/kg)")])
    rs = prior.rows(w["Repeated sprints"],2,
                    [(0,6,"Lactatepre (mmol/l)"),(0,7,"Lactatepeak (mmol/l)")])
    if not ant.keys() == aer.keys() == ra.keys() == rs.keys():
        raise ValueError("unmatched study keys")
    usable, excluded = [], Counter()
    for k in sorted(ant):
        a,b,r,s = ant[k],aer[k],ra[k],rs[k]
        age,mass,vo2,v,acc,dec,gas,pre,post = (a[1],a[3],b[1],r[1],r[2],r[3],r[13],s[6],s[7])
        if not all(type(q) in (float,int) and math.isfinite(q)
                   for q in (age,mass,vo2,v,acc,dec,gas,pre,post)):
            excluded["non_numeric"] += 1
        elif not 18 <= age <= 30:
            excluded["age"] += 1
        elif min(mass,vo2,v,acc,abs(dec),gas) <= 0 or pre < 0 or post < pre:
            excluded["invalid"] += 1
        else:
            usable.append([v,vo2,acc,abs(dec),gas,post-pre])
    return np.asarray(usable),dict(excluded)
def evaluate(a, excluded):
    if len(a) < 11:
        return {"n":len(a),"excluded":excluded,"reason":"insufficient complete cases for frozen interval"}
    prior.MODELS=MODELS
    out=prior.evaluate(a,excluded)
    out["scope"]="RA measured-gas-derived VO2mean 3-CM; separate RS capillary lactate rise; context order unknown"
    out["candidate"]="M1 = B3 + RA VO2mean 3-CM (ml/min/kg)"
    out["old_M1"]="previously rejected frozen mechanical comparator"
    out["gain_vs_B3"]=(out["models"]["B3"]["mae"]-out["models"]["M1"]["mae"])/out["models"]["B3"]["mae"]
    return out
if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("original_xlsx")
    args=p.parse_args()
    print(json.dumps(evaluate(*load(args.original_xlsx)),indent=2,sort_keys=True,allow_nan=False))
