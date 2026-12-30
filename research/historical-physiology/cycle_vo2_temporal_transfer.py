"""Research only. Wagner 2021, protocol step 83; aggregates only.

Extract Dataset.sav from source S1 7z locally, then run with SAV path.
Optional --trinity exact original archive enables frozen affine transfer.
"""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
import pyreadstat
from scipy.stats import binomtest

BASEL_SHA = "9073ba3b820b227a5091baeccf4a6fdd33ad184a62bb15c9ee81efcff81a4dcd"
SLOTS = np.array([7,10,13,16,19,21], float)

def slot(value):
    if not np.isfinite(value):
        return None
    d = abs(SLOTS-value)
    return int(SLOTS[np.argmin(d)]) if d.min() <= .5 else None

def metric(error, tolerance, radius=None):
    e=np.asarray(error,float)
    if len(e)<2 or not np.isfinite(e).all():
        raise ValueError("Nonfinite or insufficient admitted errors")
    n=len(e); bias=float(e.mean()); sd=float(e.std(ddof=1))
    mae=float(abs(e).mean())
    def cov(r):
        hits=int(sum(abs(e)<=r)); ci=binomtest(hits,n).proportion_ci(method="exact")
        return {"hits":hits,"n":n,"fraction":hits/n,"ci95":[ci.low,ci.high],"radius":float(r)}
    return {"n":n,"mae":mae,"rmse":float(np.sqrt(np.mean(e**2))),"bias":bias,
            "loa_descriptive":[bias-1.96*sd,bias+1.96*sd],
            "max_absolute_error":float(abs(e).max()),"within_tolerance":cov(tolerance),
            "interval_coverage":None if radius is None else cov(radius)}

def frozen_trinity(path):
    if path is None:
        return None
    import external_aerobic_pilot as orig
    data,*_=orig.load(path)
    r=orig.benchmark(data["Cycling"],"vo2","Cycling")
    assert [r["counts"][k]["tests"] for k in ("train","calibration","test")]==[147,45,66]
    assert [r["counts"][k]["groups"] for k in ("train","calibration","test")]==[86,26,39]
    assert abs(r["interval_90"]["radius"]-13.748)<.001
    assert abs(r["errors"]["linear"]["mae"]-3.298)<.001
    tr=[x["vo2"] for x in data["Cycling"] if x["split"]=="train"]
    return {"coefficients":r["coefficients"],"radius":r["interval_90"]["radius"],
            "training_mean":float(np.mean(tr)),"internal_mae":r["errors"]["linear"]["mae"],
            "source_sha":orig.SHA,"counts":r["counts"]}

def evaluate(pairs, model):
    # #7 mass is used only for the simultaneous comparator, never temporal.
    y=pairs.VO2PeakrelR_7.to_numpy()
    x6=(pairs.PmaxR_6/pairs.Mass_6).to_numpy()
    x7=(pairs.PmaxR_7/pairs.Mass_7).to_numpy()
    prior_vo2=pairs.VO2PeakrelR_6.to_numpy()
    out={}
    for tag,x in [("prior_6",x6),("same_7",x7)]:
        cost=metric(7+10.8*x-y,5)
        entry={"mechanical":cost,"affine":None,"trinity_train_mean":None,"six_screen":None}
        if model is not None:
            b,m=model["coefficients"]; rad=model["radius"]
            a=metric(b+m*x-y,5,rad)
            entry["affine"]=a
            entry["six_screen"]={"MAE":a["mae"]<=3,"bias":abs(a["bias"])<=1,
                "within":a["within_tolerance"]["fraction"]>=.90,
                "beats_mechanical":a["mae"]<cost["mae"],
                "coverage":a["interval_coverage"]["fraction"]>=.90,"radius":rad<=5}
            entry["trinity_train_mean"]=metric(np.ones_like(y)*model["training_mean"]-y,5)
            entry["beats_prior_measured_vo2"]=a["mae"]<metric(prior_vo2-y,5)["mae"]
        out[tag]=entry
    out["prior_measured_vo2"]=metric(prior_vo2-y,5)
    out["prior_PPO_W"]=metric(pairs.PmaxR_6-pairs.PmaxR_7,25)
    return out

def run(sav,trinity=None):
    digest=hashlib.sha256(Path(sav).read_bytes()).hexdigest()
    if digest!=BASEL_SHA:
        raise ValueError("Source SAV hash mismatch")
    columns=["ID","T","Time","time_x","Age","Mass","PmaxR","VO2PeakrelR","VO2peakabsR"]
    d,_=pyreadstat.read_sav(str(sav),usecols=columns)
    if len(d)!=126 or d.ID.nunique()!=18 or d.duplicated(["ID","T"]).any():
        raise ValueError("Invalid pair matrix")
    if set(d["T"])!=set(range(1,8)) or not (d.groupby("ID").size()==7).all():
        raise ValueError("Invalid visit set")
    # Use explicit code T and IDs, never sort by time-of-day as chronology.
    p=d[d["T"]==6].merge(d[d["T"]==7],on="ID",suffixes=("_6","_7"),validate="one_to_one")
    good=np.ones(len(p),dtype=bool)
    for k in (6,7):
        good &= p[f"Mass_{k}"].between(35,160)
        good &= p[f"PmaxR_{k}"].between(50,800)
        good &= p[f"VO2PeakrelR_{k}"].between(15,100)
        good &= p[f"Age_{k}"].between(18,40)
    v=p[good]
    same=[slot(a) is not None and slot(a)==slot(b) and slot(a)==c
          for a,b,c in zip(v.Time_6,v.Time_7,v.time_x_6)]
    primary=v[same]
    model=frozen_trinity(trinity)
    return {"sav_sha":digest,"people_expected":18,"matrix_rows":len(d),
            "chronological_pairs":len(v),"excluded_invalid":18-len(v),
            "excluded_slot_mismatch":len(v)-len(primary),"primary_pairs":len(primary),
            "reference_relative_consistency_max":float(abs(d.VO2peakabsR/d.Mass-d.VO2PeakrelR).max()),
            "affine_source":model,"primary":evaluate(primary,model),
            "all_chronological_sensitivity":evaluate(v,model)}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("sav",type=Path);p.add_argument("--trinity",type=Path)
    args=p.parse_args()
    print(json.dumps(run(args.sav,args.trinity),sort_keys=True,indent=2,allow_nan=False))
