"""Stage 76 research-only external ramp transfer. No individual outputs.

Input: directory containing the 74 exact CC BY 4.0 files from
smnnlt/vo2max-processing commit 4ac52e608e131f7da3c6d0f40ac7abd17ef458b4.
Reference: Nolte, Rein & Quittmann (2023), doi:10.1007/s40279-023-01903-3.
Optional --trinity exact source archive for the unchanged stage-4 pilot.
"""
import argparse
import collections
import csv
import hashlib
import json
import math
import pathlib
import numpy as np

MANIFEST = "6e9cb9034253fab08e16bec7a60c4223e3255bfd242ec9d1bea6d45cda7743f8"

def source_paths(root):
    return [root/"data"/"participants.csv", root/"data"/"results.csv"] + [
        root/"data"/"ramptests"/f"{i:02}" for i in range(1,73)]

def verify(root):
    lines = "".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(root).as_posix()}\n"
                    for p in sorted(source_paths(root)))
    if hashlib.sha256(lines.encode()).hexdigest() != MANIFEST:
        raise ValueError("unexpected source manifest")

def read_csv(path):
    with path.open(newline="") as f:
        return list(csv.DictReader(f))

def terminal_speed(path):
    lines = path.read_text(encoding="latin1").splitlines()
    a, b = lines.index("[Data]"), lines.index("[Start]")
    params = [l[2:].split(",", 2) for l in lines[:a] if l.startswith("P=")]
    ids = [int(p[0]) for p in params]
    li, vi = ids.index(339), ids.index(354)
    if float(params[vi][1]) != 1000 or params[vi][2] != "Geschw.":
        raise ValueError("speed schema")
    vals = [l.split("=",1)[1].split(",") for l in lines[a+1:b] if l.startswith("B") and "=" in l]
    if not vals or any(len(row) != len(params)+1 for row in vals):
        raise ValueError("record shape")
    running = [float(row[vi+1])/1000 for row in vals if int(row[li+1])>0]
    if not running or any(not math.isfinite(x) or x<=0 for x in running):
        raise ValueError("positive load speed")
    # Channel 354 is km/h: 2.8 m/s corresponds to 10.08 km/h,
    # and the planned +0.15 m/s steps correspond to +0.54 km/h.
    if abs(running[0]-10.08)>.02 or any(y<x for x,y in zip(running,running[1:])):
        raise ValueError("ramp chronology")
    levels = sorted(set(running))
    if len(levels)<3 or any(abs(y-x-.54)>.02 for x,y in zip(levels,levels[1:])):
        raise ValueError("ramp steps")
    if not 8<=running[-1]<=30:
        raise ValueError("speed range")
    return running[-1]

def load(root):
    verify(root)
    participants, reference = (read_csv(root/"data"/p) for p in ("participants.csv","results.csv"))
    if len(participants)!=72 or len(reference)!=72 or any(
        p["p"].zfill(2)!=f"{i:02}" for i,p in enumerate(participants,1)):
        raise ValueError("source row alignment")
    # Source comparison.Rmd iterates lexical files, row-matched participant
    # mass, then writes results.csv without row names. tm_30 is VO2_rel.
    excluded = collections.Counter()
    rows=[]
    for i,(p,r) in enumerate(zip(participants,reference),1):
        try:
            x=terminal_speed(root/"data"/"ramptests"/f"{i:02}")
            y=float(r["tm_30"])
            if not math.isfinite(y) or not 15<=y<=100:
                raise ValueError("reference range")
            if not p["overall_id"]:
                raise ValueError("group missing")
        except (ValueError, KeyError) as exc:
            excluded[str(exc) if isinstance(exc, ValueError) and str(exc) in (
                "speed schema","record shape","positive load speed","ramp chronology","ramp steps","speed range","reference range","group missing") else "schema invalid"]+=1
            continue
        rows.append((x,y,p["overall_id"]))
    return rows,excluded

def stats(errors,groups):
    e=np.asarray(errors,float)
    if not len(e): return None
    b=float(e.mean()); sd=float(e.std(ddof=1)) if len(e)>1 else None
    within=np.abs(e)<=5+1e-12
    by={}
    for g,v in zip(groups,within):
        by[g]=by.get(g, True) and bool(v)
    return dict(n=len(e),groups=len(by),mae=float(np.abs(e).mean()),rmse=float(np.sqrt((e**2).mean())),bias=b,
                loa=None if sd is None else [b-1.96*sd,b+1.96*sd],
                within5=int(within.sum()),outside5=int((~within).sum()),
                groups_all_within5=sum(by.values()))

def run(root,trinity=None):
    rows,excluded=load(root)
    out={"source_manifest_sha256":MANIFEST,"eligible":len(rows),"excluded":dict(excluded),
        "trinity_affine":"not executed: exact source archive required","baseline":None,"affine":None}
    if not rows:return out
    x=np.array([r[0] for r in rows]); y=np.array([r[1] for r in rows]); g=[r[2] for r in rows]
    error=3.5+.2*x*1000/60-y
    out["baseline"]=stats(error,g)
    if trinity:
        from external_aerobic_pilot import load as old_load, benchmark
        # The original pilot verifies the exact archive SHA itself.
        data,*_=old_load(trinity)
        frozen=benchmark(data["Running"],"vo2","Running")
        a,b=frozen["coefficients"]; radius=frozen["interval_90"]["radius"]
        err=a+b*x-y
        result=stats(err,g)
        result["coefficients"]=[a,b]; result["radius"]=radius
        if radius is not None:
            ok=np.abs(err)<=radius
            by={}
            for group,v in zip(g,ok): by[group]=by.get(group,True) and bool(v)
            result["interval_covered"]=int(ok.sum())
            result["interval_groups_all_covered"]=sum(by.values())
            result["interval_width"]=2*radius
        out["affine"]=result; out["trinity_affine"]="executed unchanged from original training and calibration splits"
    return out

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("root",type=pathlib.Path)
    p.add_argument("--trinity")
    args=p.parse_args()
    print(json.dumps(run(args.root,args.trinity),indent=2,allow_nan=False))
