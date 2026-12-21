#!/usr/bin/env python3
"""Frozen Borg 20 km lab paired distance-bin power experiment; aggregate output only."""
import argparse
import csv
import hashlib
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np
from scipy.stats import beta

EXPECTED = "3ab4e13cf238c96ea89137bf4b7ed79734a864c21748b513551c196b6697f277"
COLS = ["Participant", "Condition_name", "Condition", "Trial", "Distance",
        "Power", "Cadence", "HR", "PPO", "Power_relative_to_PPO",
        "Max_HR", "HR_percent_max"]
MODELS = {"B0": (), "B1": (0,), "M2": (0, 1)}

def load(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != EXPECTED:
        raise ValueError("archive SHA256 mismatch")
    by_id = defaultdict(list)
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != COLS:
            raise ValueError("unexpected CSV schema")
        for r in reader:
            by_id[r["Participant"]].append(r)
    accepted = []
    rejected = Counter()
    ratios = {"Power_relative_to_PPO": [], "HR_percent_max": []}
    missing = Counter()
    for ident, rows in by_id.items():
        try:
            if not ident or len(rows) != 40:
                raise ValueError("row_count")
            group, = {r["Condition_name"] for r in rows}
            condition, = {r["Condition"] for r in rows}
            if (group, condition) not in {("FB","1"), ("None","2")}:
                # The mapping is checked as a source integrity issue, not inferred.
                raise ValueError("condition_mapping")
            tmp = defaultdict(dict)
            for r in rows:
                t, k = int(r["Trial"]), int(r["Distance"])
                if t not in (1, 2) or not 1 <= k <= 20 or k in tmp[t]:
                    raise ValueError("trial_distance")
                tmp[t][k] = r
            if any(set(tmp[t]) != set(range(1,21)) for t in (1,2)):
                raise ValueError("incomplete_trial")
            a = np.array([[[float(tmp[t][k][c]) for c in ("Power","PPO")]
                           for k in range(1,21)] for t in (1,2)])
            if not np.isfinite(a).all() or np.any(a <= 0):
                raise ValueError("nonpositive_or_nonfinite")
            if not np.all(a[:,:,1] == a[0,0,1]):
                raise ValueError("inconsistent_ramp_reference")
            x, y = a[:,:,0].mean(axis=1)
            p = a[0,0,1]
            unavailable = set()
            def positive_or_none(value):
                try:
                    v=float(value)
                    return v if np.isfinite(v) and v>0 else None
                except (ValueError,TypeError):
                    return None
            for t in (1,2):
                for k in range(1,21):
                    r = tmp[t][k]
                    hr,maxhr=(positive_or_none(r[c]) for c in ("HR","Max_HR"))
                    for col,value in (("HR",hr),("Max_HR",maxhr)):
                        if value is None:
                            missing[col+"_rows"]+=1
                            unavailable.add(col)
                    values=[("Power_relative_to_PPO",float(r["Power"])/p)]
                    if hr is not None and maxhr is not None:
                        values.append(("HR_percent_max",hr/maxhr))
                    for col,expected in values:
                        try:
                            v=float(r[col])
                            if np.isfinite(v):
                                ratios[col].append((abs(v-expected),abs(v-100*expected)))
                        except (ValueError,TypeError):
                            pass
            for col in unavailable:
                missing[col+"_participants"] += 1
            if unavailable:
                missing["any_HR_unavailable_participants"] += 1
            accepted.append((ident,group,float(x),float(p),float(y)))
        except (ValueError,TypeError):
            rejected["integrity_or_missing"] += 1
    counts = Counter(r[1] for r in accepted)
    if counts != {"FB":15,"None":15} or len(by_id) != 30:
        raise ValueError(f"source integrity or completeness gate failed: counts={dict(counts)}, rejected={sum(rejected.values())}")
    audit = {c:{"n":len(v),"fraction_mae":float(np.mean(np.array(v)[:,0])),
                "percent_mae":float(np.mean(np.array(v)[:,1]))} if v else {"n":0}
             for c,v in ratios.items()}
    return accepted, audit, dict(missing)

def split(rows):
    parts = [[],[],[]]
    for g in ("FB","None"):
        group = [r for r in rows if r[1]==g]
        group.sort(key=lambda r:hashlib.sha256(("borg-tt-v1|"+r[0]).encode()).hexdigest())
        for i,row in enumerate(group):
            parts[i//5].append(row)
    if any(len({r[0] for r in p}) != 10 for p in parts) or len({r[0] for p in parts for r in p}) != 30:
        raise ValueError("split overlap")
    return [np.array([r[2:] for r in p],dtype=float) for p in parts]

def ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,
            float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]

def stats(e,rad):
    abs_e = np.abs(e)
    within = int(np.sum(abs_e<=10))
    cover = int(np.sum(abs_e<=rad))
    return {"n":len(e),"mae_W":float(abs_e.mean()),"rmse_W":float(np.sqrt(np.mean(e**2))),
            "bias_W_pred_minus_obs":float(e.mean()),"max_abs_W":float(abs_e.max()),
            "within_10W":within,"within_10W_CI95":ci(within,len(e)),
            "covered_90":cover,"coverage_CI95":ci(cover,len(e)),
            "interval_width_W":float(2*rad)}

def agreement(a,b):
    e=b-a
    bias=e.mean()
    sd=e.std(ddof=1)
    return {"n":len(e),"bias_second_minus_first":float(bias),"mae":float(np.abs(e).mean()),
            "loa95_descriptive":[float(bias-1.96*sd),float(bias+1.96*sd)],
            "sd_difference":float(sd)}

def run(path):
    rows,audit,missing=load(path)
    train,cal,test=split(rows)
    estimates={}
    errors={}
    for name,cols in MODELS.items():
        if not cols:
            yp_cal,yp_test=cal[:,0],test[:,0]
        else:
            design=lambda a:np.column_stack([np.ones(len(a)),a[:,cols]])
            X=design(train)
            coef,_,rank,_=np.linalg.lstsq(X,train[:,2],rcond=None)
            if rank != X.shape[1]:
                raise ValueError("rank deficient train")
            yp_cal,yp_test=design(cal)@coef,design(test)@coef
        residual=np.sort(np.abs(yp_cal-cal[:,2]))
        k=math.ceil((len(cal)+1)*.9)
        if k>len(cal):
            raise ValueError("finite conformal radius impossible")
        rad=float(residual[k-1])
        e=yp_test-test[:,2]
        errors[name]=e
        estimates[name]=stats(e,rad)
        estimates[name]["by_group_mae_W"]={g:float(np.abs(e[i:i+5]).mean()) for g,i in (("FB",0),("None",5))}
    comparator=min(("B0","B1"),key=lambda n:estimates[n]["mae_W"])
    contrasts={}
    for name,base in (("M2",comparator),):
        m,b=estimates[name],estimates[base]
        gain=b["mae_W"]-m["mae_W"]
        pct=gain/b["mae_W"]*100 if b["mae_W"] else 0.
        better=int(np.sum(np.abs(errors[name])<np.abs(errors[base])))
        gates={"gain_5W":gain>=5,"gain_10pct":pct>=10,"individual_improved_7":better>=7,
               "mae_10W":m["mae_W"]<=10,"within_9":m["within_10W"]>=9,
               "covered_9":m["covered_90"]>=9,"width_20W":m["interval_width_W"]<=20}
        contrasts[name]={"baseline":base,"gain_W":gain,"gain_percent":pct,"individual_improved":better,
                         "gates":gates,"gates_met":sum(gates.values())}
    a=np.array([r[2:] for r in rows])
    return {"sha256":EXPECTED,"participants":len(rows),"split":[10,10,10],
            "derived_field_audit":audit,"HR_availability":missing,"predictions":estimates,"contrasts":contrasts,
            "repeatability_all_30":{"distance_bin_mean_power_W":agreement(a[:,0],a[:,2]),
                "power_over_PPO_percentage_points":agreement(100*a[:,0]/a[:,1],100*a[:,2]/a[:,1])},
            "M3":"not_evaluated_missing_HR",
            "admission":"not_evaluated_for_TFCL_beta"}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("csv",type=Path)
    args=parser.parse_args()
    try:
        print(json.dumps(run(args.csv),indent=2,sort_keys=True,allow_nan=False))
    except (ValueError,OSError) as exc:
        parser.exit(2, f"STOP: {exc}\n")

if __name__=="__main__":
    main()
