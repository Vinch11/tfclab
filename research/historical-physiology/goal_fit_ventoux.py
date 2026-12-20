"""Research-only Goal Fit performance pilot, step 89, aggregate output.
Reuse exact step 84 parser. No raw identifiers, measurements, or rows exported.
"""
import argparse
import collections
import hashlib
import json
import math
from pathlib import Path
import numpy as np
import openpyxl
from lactate_threshold_paired import SHA, HEADERS, empty, positive, curve, w4_linear, metric, coverage

DAYS = {"-14d 00h 00m": -20160, "-7d 00h 00m": -10080,
        "46d 00h 00m": 66240, "62d 00h 00m": 89280}
KEYS = {"tt1": ("-7d 00h 00m","ExercSubmax","Pout_av_tot"),
        "tt2": ("46d 00h 00m","ExercSubmax","Pout_av_tot"),
        "race": ("62d 00h 00m","Race","PioRaPower")}

def admission(row):
    if row is None or row[9] != "W":
        return None, "missing_or_schema"
    if not empty(row[5]) or not empty(row[10]):
        return None, "source_note"
    v = positive(row[8])
    return (v, None) if v is not None else (None, "missing_or_nonpositive")

def design(data, ids, cols):
    return np.array([[1., *[data[col][i] for col in cols]] for i in ids],float)

def evaluate(data, groups):
    selectors={"B1_TT1_affine": ["tt1"],"B2_W4_affine": ["w4"],
               "M1_TT1_W4_affine": ["tt1","w4"]}
    train,cal,test = groups
    output={"n": [len(train),len(cal),len(test)],"models":{},"secondary":None}
    full = len(train)>=12 and len(cal)>=9 and len(test)>=9
    output["status"]="full_screen_eligible" if full else "primary_not_admissible_descriptive_only"
    if len(train)<12 or len(test)<9:
        return output
    y={k:np.array([data["race"][i] for i in ids],float)
       for k,ids in zip(("train","cal","test"),groups)}
    pred={"B0_TT1_identity":{k:np.array([data["tt1"][i] for i in ids],float)
                             for k,ids in zip(("cal","test"),(cal,test))}}
    for name,cols in selectors.items():
        X=design(data,train,cols)
        coef,_,rank,_=np.linalg.lstsq(X,y["train"],rcond=None)
        if rank!=len(cols)+1:
            output["models"][name]={"status":"rank_deficient"}
            continue
        pred[name]={k:design(data,ids,cols)@coef
                    for k,ids in zip(("cal","test"),(cal,test))}
    for name,p in pred.items():
        ec=p["cal"]-y["cal"]
        et=p["test"]-y["test"]
        rank=math.ceil((len(ec)+1)*.9)
        radius=float(np.sort(abs(ec))[rank-1]) if len(ec)>=9 and rank<=len(ec) else None
        output["models"][name]={"test":metric(et),
            "interval90":{"radius":radius,"width":None if radius is None else 2*radius,
            "coverage":None if radius is None else coverage(et,radius)}}
    if "M1_TT1_W4_affine" in pred and "B1_TT1_affine" in pred:
        m=output["models"]["M1_TT1_W4_affine"]
        b=output["models"]["B1_TT1_affine"]["test"]["mae"]
        delta=b-m["test"]["mae"]; relative=delta/b if b>0 else None
        interval=m["interval90"]
        output["primary" if full else "descriptive_gain"]={"gain_W":delta,"relative_gain":relative,
          "screen":None if not full else {"mae_le_10":m["test"]["mae"]<=10,
                    "gain_ge_2":delta>=2,
                    "gain_ge_10pct":relative is not None and relative>=.1,
                    "cover_ge_90":interval["coverage"] is not None and interval["coverage"]["rate"]>=.9,
                    "radius_le_10":interval["radius"] is not None and interval["radius"]<=10}}
    idx=[j for j,i in enumerate(test) if i in data["tt2"]]
    if len(idx)>=5:
        yy=y["test"][idx]
        output["secondary"]={"n":len(idx),"TT2_identity":metric(
            np.array([data["tt2"][test[j]] for j in idx])-yy)}
        for name in ("B0_TT1_identity","B1_TT1_affine","M1_TT1_W4_affine"):
            if name in pred:
                output["secondary"][name]=metric(pred[name]["test"][idx]-yy)
    else:
        output["secondary"]={"n":len(idx),"status":"suppressed_below_five"}
    return output

def main(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        raise ValueError("Source SHA mismatch")
    w=openpyxl.load_workbook(path,data_only=True,read_only=True)
    rows=iter(w["Sheet1"].values)
    if next(rows)!=HEADERS:
        raise ValueError("Header mismatch")
    rows=[r for r in rows if r[0]=="CHDR1514"]
    ids=sorted({r[1] for r in rows})
    if len(rows)!=4312 or len(ids)!=49:
        raise ValueError("Matrix mismatch")
    if len({(r[1],r[2],r[4],r[6]) for r in rows})!=len(rows):
        raise ValueError("Duplicate source key")
    order=sorted(ids,key=lambda i:hashlib.sha256(
        ("TFCL-GoalFit-89-v1|"+str(i)).encode()).hexdigest())
    partitions=[order[:23],order[23:36],order[36:]]
    if any(set(a)&set(b) for j,a in enumerate(partitions) for b in partitions[j+1:]):
        raise ValueError("Partition overlap")
    c=collections.defaultdict(list); raw={key:{} for key in KEYS}
    rev={v:k for k,v in KEYS.items()}
    for r in rows:
        if r[2] in DAYS and int(r[3])!=DAYS[r[2]]:
            raise ValueError("Timestamp offset mismatch")
        if r[2]=="-14d 00h 00m" and r[4]=="LactMax":
            c[r[1]].append(r)
        k=rev.get((r[2],r[4],r[6]))
        if k is not None:
            raw[k][r[1]]=r
    data={key:{} for key in ("w4",*KEYS)}
    exclusions={key:collections.Counter() for key in data}
    for i in ids:
        cc,why=curve(c[i])
        if why is None:
            v,why=w4_linear(*cc)
        if why is not None:
            exclusions["w4"][why]+=1
        else:
            data["w4"][i]=v
        for key in KEYS:
            v,why=admission(raw[key].get(i))
            if why is not None:
                exclusions[key][why]+=1
            else:
                data[key][i]=v
    groups=[[i for i in g if all(i in data[k] for k in ("w4","tt1","race"))]
            for g in partitions]
    return {"source_sha":SHA,"partition_sizes":[len(g) for g in partitions],
            "admitted":{k:len(v) for k,v in data.items()},"exclusions":exclusions,
            "comparison":evaluate(data,groups),"deployment_allowed":False}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("xlsx",type=Path)
    print(json.dumps(main(p.parse_args().xlsx),indent=2,sort_keys=True,allow_nan=False))
