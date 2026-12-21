"""Aggregate source QC and a distinct paired lactate reference-transfer test.
Protocols simprorun_ramp_lactate_protocol.md, incline_sprint_lactate_protocol.md,
incline_lactate_reference_transfer_protocol.md. Never emits subject rows.
"""
import argparse
import hashlib
import json
import math
import re
from collections import Counter
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

SIM = {
    "data_alldata.xlsx": "6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135",
    "data_lactate_rt.xlsx": "b6bff745631d8f92b80f817b238ce85e9e122d9a788a865e9cea51d2825aee77",
    "data_participants.xlsx": "9d2c3e28fd123a3192e89f03c214a19074674bb56e1337490bac5c48b11ba259",
    "data_time_spr.xlsx": "a5008d89e2d5cbde658df5daf9361712699a2b41cecea04e8d68622bc6308abb",
    "SupplementaryFile1.xlsx": "110b4aa30c5c44a2fa8fca53c041c516f074cb54a0114d701dcd8907fe67f425",
    "Table1.xlsx": "2828b11180ff36ccb2bef4b8736480aec6c698b84f2531d55945a4caf5f7cfef",
}
BER = {
    "EPH-111-3412-s001.xlsx": "afbe53afd966ba83dbf3464908910327dcf327c06e2d1cf23dad07e68808eeb6",
    "EPH-111-3412-s002.docx": "65542b11f626b3c93ab04a5f4cb3681b03d8306346dd5b601eebf8ce84b4d6ee",
}


def require_files(directory, hashes):
    for name, expected in hashes.items():
        p = directory / name
        if hashlib.sha256(p.read_bytes()).hexdigest() != expected:
            raise ValueError("unexpected source hash")


def rows(workbook, name, header_row):
    tbl = list(workbook[name].values)
    hdr = tbl[header_row-1]
    return hdr, [r for r in tbl[header_row:] if any(v is not None for v in r)]


def keys(raw):
    a = [r[0] for r in raw]
    if any(v is None or v == "" for v in a):
        raise ValueError("missing source key")
    return set(a)


def sim_qc(directory):
    require_files(directory, SIM)
    headers, rr, unique = {}, {}, {}
    for name in SIM:
        if name == "Table1.xlsx":
            continue  # Publisher's correlation tables; no individual reference.
        wb = load_workbook(directory/name, read_only=True, data_only=True)
        headers[name], rr[name] = rows(wb, wb.sheetnames[0], 1)
        wb.close()
        if headers[name][0] != "id":
            raise ValueError("unexpected key schema")
        unique[name] = keys(rr[name])
        if len(unique[name]) != len(rr[name]):
            raise ValueError("duplicate key")
    common = set.intersection(*(unique[n] for n in SIM if n not in ("Table1.xlsx", "SupplementaryFile1.xlsx")))
    if tuple(headers["data_lactate_rt.xlsx"]) != ("id", "R", "WU", "POST"):
        raise ValueError("unexpected ramp schema")
    if tuple(headers["data_time_spr.xlsx"]) != ("id", "laser", "watch"):
        raise ValueError("unexpected sprint schema")
    if any(any(str(h).lower() in ("age", "alter", "age_years") for h in hs) for hs in headers.values()):
        raise ValueError("age schema differs from frozen QC")
    return {"source_rows": {n: len(v) for n,v in rr.items()},
            "explicit_common_keys_four_repo_files": len(common),
            "age_attested": 0, "three_post_ramp_samples_or_documented_LaRT": 0,
            "sprint_split_columns": 0, "admitted": 0,
            "status": "ineligible_age_and_reference_not_attested_no_fit"}


def positive_number(v):
    # The source stores all immediate lactate concentrations as decimal-point
    # strings. Parse strictly; no comma, sentinel, rounding or imputation.
    if isinstance(v,str) and re.fullmatch(r"[0-9]+\.[0-9]+",v):
        v=float(v)
    return float(v) if isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v) and v>0 else None


def berlin_pairs(directory):
    require_files(directory, BER)
    wb = load_workbook(directory/"EPH-111-3412-s001.xlsx", read_only=True, data_only=True)
    bga = {}
    counts = {}
    duplicate = {}
    for c, name in (("H", "Supplement 1"), ("N", "Supplement 2")):
        h, rr = rows(wb, name, 2)
        if tuple(h) != ("Patienten-ID","Probe","pH","Lac","HCO3-act","BE(B)"):
            raise ValueError("unexpected BGA schema")
        counts[c] = keys(rr)
        vals = {}
        duplicate[c] = set()
        for r in rr:
            if str(r[1]) != "3":
                continue
            if r[0] in vals:
                duplicate[c].add(r[0])
            vals[r[0]] = positive_number(r[3])
        bga[c] = vals
    mh,m = rows(wb, "Supplement 3", 2)
    ah,a = rows(wb, "Supplement 5", 2)
    wb.close()
    if tuple(mh) != ("ID","S1_alt_N","S2_alt_N","S3_alt_N","S_total_alt_N","S1_alt_H","S2_alt_H","S3_alt_H","S_total_alt_H") or tuple(ah) != ("ID","Weight","Height_cm","Age","Sex","VO2max"):
        raise ValueError("unexpected mechanic/demographics schema")
    mk,ak=keys(m),keys(a)
    if len(mk)!=len(m) or len(ak)!=len(a):
        raise ValueError("duplicate mechanical or age key")
    overlap=mk & counts["N"] & counts["H"] & ak
    if overlap:
        raise ValueError("schema differs from frozen QC; do not score mechanical model")
    common=sorted(counts["N"] & counts["H"])
    pairs=[]
    excluded=Counter()
    for k in common:
        if k in duplicate["N"] or k in duplicate["H"]:
            excluded["ambiguous_duplicate_sprint_3"]+=1
        elif k not in bga["N"] or k not in bga["H"]:
            excluded["missing_sprint_3"]+=1
        elif bga["N"][k] is None or bga["H"][k] is None:
            excluded["nonpositive_or_nonfinite"]+=1
        else:
            pairs.append((bga["N"][k],bga["H"][k]))
    qc={"mechanical_keys":len(mk),"demographic_keys":len(ak),
        "mechanical_age_key_overlap":len(mk&ak),"BGA_keys_N":len(counts["N"]),
        "BGA_keys_H":len(counts["H"]),"BGA_exact_overlap":len(common),
        "mechanical_BGA_N_exact_overlap":len(mk&counts["N"]),
        "mechanical_BGA_H_exact_overlap":len(mk&counts["H"]),
        "mechanical_admitted":0,"lab_only_paired":len(pairs),
        "lab_only_excluded":dict(excluded),"duplicate_sprint_3_keys_N":len(duplicate["N"]),
        "duplicate_sprint_3_keys_H":len(duplicate["H"]),"individual_order_available":False}
    return qc,np.array(pairs,dtype=float)


def exact_ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,
            float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]


def lab_evaluate(src, target):
    n=len(target); ix=np.arange(n)
    out={}; err={}
    for model in ("B0","LAB"):
        errors=[]; radii=[]
        for i in ix:
            train=ix[ix!=i]
            pred=float(np.median(target[train])) if model=="B0" else src[i]
            errors.append(pred-target[i])
            cal=[]
            for j in train:
                nested=train[train!=j]
                p=float(np.median(target[nested])) if model=="B0" else src[j]
                cal.append(abs(p-target[j]))
            rank=math.ceil((len(cal)+1)*.9)
            radii.append(float(np.sort(cal)[rank-1]) if rank<=len(cal) else math.inf)
        e=np.asarray(errors); ae=abs(e); rad=np.asarray(radii); finite=np.isfinite(rad)
        nf=int(finite.sum()); covered=int(sum(ae[finite]<=rad[finite]))
        m={"n":n,"mae":float(ae.mean()),"rmse":float(np.sqrt(np.mean(e**2))),
           "bias":float(e.mean()),"within_1":int(sum(ae<=1)),
           "median_absolute_error":float(np.median(ae)),"finite_bands":nf,
           "covered_finite":covered,"coverage_finite":covered/nf if nf else None,
           "coverage_ci95":exact_ci(covered,nf) if nf else None,
           "median_finite_width":float(np.median(2*rad[finite])) if nf else None}
        out[model]=m;err[model]=ae
    a,b=out["LAB"],out["B0"]
    gain=(b["mae"]-a["mae"])/b["mae"] if b["mae"]>0 else None
    improved=int(sum(err["LAB"]<err["B0"]))
    checks={"mae_le_1":a["mae"]<=1,"gain_ge_15pct":gain is not None and gain>=.15,
            "improved_ge_two_thirds":improved/n>=2/3,"abs_bias_le_half":abs(a["bias"])<=.5,
            "within_1_ge_80pct":a["within_1"]/n>=.8,
            "coverage_ge_80pct":a["finite_bands"]==n and a["covered_finite"]/n>=.8,
            "width_le_4":a["finite_bands"]==n and a["median_finite_width"]<=4}
    return {"models":out,"lab_relative_gain":gain,"lab_individually_improved":improved,
            "criteria":checks,"criteria_met":sum(checks.values())}


def main():
    p=argparse.ArgumentParser()
    p.add_argument("sim",type=Path);p.add_argument("berlin",type=Path)
    args=p.parse_args()
    sim=sim_qc(args.sim);qc,pairs=berlin_pairs(args.berlin)
    result={"SimProRun":sim,"Berlin_QC":qc,"scientific_admission":False,"exploratory_only":True}
    if len(pairs)>=12:
        result["Berlin_lactate_only_N_to_H"]=lab_evaluate(pairs[:,0],pairs[:,1])
        result["Berlin_lactate_only_H_to_N"]=lab_evaluate(pairs[:,1],pairs[:,0])
    else:
        result["Berlin_lactate_only"]={"status":"insufficient_pairs"}
    print(json.dumps(result,sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
