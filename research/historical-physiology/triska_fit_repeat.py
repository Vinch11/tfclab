#!/usr/bin/env python3
"""Aggregate-only, no fitting; S1 of Triska et al. (2017)."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import binomtest

SHA = "734745bf2602201dc2c2e2894ac2ccdab1d5bc1550acec2fc048ca5e706059de"
FIT=np.asarray([2.,10.])
MARGINS=np.asarray([5.,15.])
NAMES=("CP","Wprime")

def count(mask, exceed):
    n=int(mask.sum())
    if not n:
        return {"n":0,"events":0,"status":"not_evaluable"}
    k=int(exceed[mask].sum())
    ci=binomtest(k,n).proportion_ci(confidence_level=.95,method="exact")
    # Upper one-sided 95% equals upper endpoint of a two-sided 90% exact interval.
    up=binomtest(k,n).proportion_ci(confidence_level=.90,method="exact").high
    return dict(n=n,events=k,risk=k/n,exact_95=[ci.low,ci.high],upper_one_sided_95=up)

def desc(e):
    b=float(e.mean()); sd=float(e.std(ddof=1))
    return dict(bias=b,mae=float(np.abs(e).mean()),rmse=float(np.sqrt((e**2).mean())),
                loa_descriptive=[b-1.96*sd,b+1.96*sd])

def contrast(x,pct,i,j):
    d=x[:,j]-x[:,i]
    rel=100*d/x[:,i]
    exceed=np.abs(rel)>MARGINS
    good=pct[:,i]<=FIT
    good_both=good&(pct[:,j]<=FIT)
    results={}
    for k,name in enumerate(NAMES):
        results[name]=dict(native=desc(d[:,k]),relative_percent=desc(rel[:,k]),
                           all=count(np.ones(len(x),bool),exceed[:,k]),
                           first_fit_clean=count(good[:,k],exceed[:,k]),
                           first_fit_not_clean=count(~good[:,k],exceed[:,k]),
                           both_fits_clean=count(good_both[:,k],exceed[:,k]))
    event=exceed.any(axis=1)
    results["joint"]=dict(all=count(np.ones(len(x),bool),event),
                          first_fit_clean=count(good.all(axis=1),event),
                          first_fit_not_clean=count(~good.all(axis=1),event),
                          both_fits_clean=count(good_both.all(axis=1),event))
    for name in (*NAMES,"joint"):
        p=results[name]["first_fit_clean"]
        results[name]["screen"]={"n_ge_30":p["n"]>=30,
                                 "risk_le_10pct":p.get("risk",1)<=.1,
                                 "upper_95_le_20pct":p.get("upper_one_sided_95",1)<=.2}
    return results

def run(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        raise ValueError("unapproved source hash")
    w=load_workbook(path,read_only=True,data_only=True)
    if w.sheetnames!=["Supporting Data Set"]:
        raise ValueError("unexpected sheet")
    s=w.active
    if (s.max_row,s.max_column)!=(34,19):
        raise ValueError("unexpected size")
    rows=list(s.values)
    if rows[0][0]!="Participant" or list(rows[2][1:])!=["CP","W´"]*9:
        raise ValueError("unexpected schema")
    if any(v is not None for r in rows[13:] for v in r):
        raise ValueError("nonempty trailing rows")
    subjects=rows[3:13]
    if len(set(r[0] for r in subjects))!=10 or any(not isinstance(r[0],(int,float)) for r in subjects):
        raise ValueError("unexpected subject linkage")
    a=np.asarray([r[1:] for r in subjects],float)
    if a.shape!=(10,18) or not np.isfinite(a).all() or np.any(a[:,:6]<=0) or np.any(a[:,6:]<0):
        raise ValueError("invalid measurements")
    x=a[:,:6].reshape(10,3,2)
    se=a[:,6:12].reshape(10,3,2)
    pct=a[:,12:].reshape(10,3,2)
    mismatch=np.abs(100*se/x-pct)
    # QC before any endpoint analysis. Percent fields must be percentage points.
    out=dict(version="triska-fit-repeat-v1",n=10,source_sha256=SHA,
             units_qc={"max_abs_percent_residual":float(mismatch.max()),
                       "pass":bool(np.all(mismatch<=.1)),
                       "median_CP":float(np.median(x[:,:,0])),
                       "median_Wprime":float(np.median(x[:,:,1]))})
    if not out["units_qc"]["pass"]:
        out.update(status="stopped_units_qc",scientificCandidate=False,prescriptionAllowed=False)
        return out
    # S1's native units use W and J if medians match article's CP hundreds of W and W′ tens of kJ.
    if not 100<=out["units_qc"]["median_CP"]<=500 or not 1000<=out["units_qc"]["median_Wprime"]<=100000:
        out.update(status="stopped_native_units",scientificCandidate=False,prescriptionAllowed=False)
        return out
    out.update(status="evaluated_exploratory",native_units=["W","J"],
               primary_I_II=contrast(x,pct,1,2),secondary_F_I=contrast(x,pct,0,1),
               scientificCandidate=False,prescriptionAllowed=False)
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("xlsx",type=Path)
    print(json.dumps(run(p.parse_args().xlsx),indent=2,sort_keys=True,allow_nan=False))
