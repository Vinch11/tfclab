#!/usr/bin/env python3
"""Stage 81 - 12-week paired laboratory anchor persistence, aggregate output only."""
import hashlib
import json
import math
import statistics as st
import sys
from pathlib import Path
from openpyxl import load_workbook
from scipy.stats import binomtest

XLS_SHA="8368bab49bc025e88b57082cbfe457bfc5acc960a73b37cb1f524c96f9225813"
READ_SHA="4671e9b99316a17df9484d8c3c4f3dce69848fccc6a4aac95b7c082f346d7810"
EXPECTED=24
TARGETS={"w2_5":(43,184,20.0), "wmax_after_load":(78,215,25.0)}

def numeric(x):
    return type(x) in (float,int) and math.isfinite(x)

def positive(x):
    return numeric(x) and x>0

def metric(errors,tol):
    n=len(errors)
    if n<2:
        raise ValueError("Insufficient pairs")
    bias=st.mean(errors)
    sd=st.stdev(errors)
    mae=st.mean(abs(e) for e in errors)
    count=sum(abs(e)<=tol+1e-10 for e in errors)
    ci=binomtest(count,n).proportion_ci(confidence_level=.95,method="exact")
    return {"n":n,"bias_W":bias,"mae_W":mae,"rmse_W":math.sqrt(st.mean(e*e for e in errors)),
            "median_abs_W":st.median(abs(e) for e in errors),"loa_W":[bias-1.96*sd,bias+1.96*sd],
            "tolerance_W":tol,"within_n":count,"within_fraction":count/n,
            "within_exact95":[ci.low,ci.high],"predictive_interval_coverage":None}

def assess(pairs,tol,expected):
    errors=[a-b for a,b in pairs]
    target=[b for a,b in pairs]
    base=[st.median(target[:i]+target[i+1:])-b for i,b in enumerate(target)]
    p=metric(errors,tol)
    p["missing_pairs"]=expected-len(pairs)
    p["gates"]={"complete":len(pairs)==expected, "bias":abs(p["bias_W"])<=tol/2,
                "mae":p["mae_W"]<=tol/2,"fraction":p["within_fraction"]>=.9}
    q=metric(base,tol)
    return {"identity":p,"other_subjects_post_median_LOO":q,
            "paired_mae_difference_W":p["mae_W"]-q["mae_W"]}

def interpolate(values):
    """Unique rising adjacent crossing only; no extrapolation or gap filling."""
    powers=range(140,381,40)
    found=[]
    for j in range(len(values)-1):
        a,b=values[j],values[j+1]
        if numeric(a) and numeric(b) and a<=2.5<=b and b>a:
            found.append(powers[j]+40*(2.5-a)/(b-a))
    unique=[]
    for v in found:
        if not any(abs(v-w)<1e-9 for w in unique):
            unique.append(v)
    # A repeated plateau at the target is not a unique value.
    plateau=any(numeric(a) and numeric(b) and a==b==2.5
                for a,b in zip(values,values[1:]))
    if plateau or len(unique)>1:
        return None,"ambiguous"
    if not unique:
        return None,"no_adjacent_rising_crossing"
    return unique[0],"unique"

def main(xls,readme):
    data=Path(xls).read_bytes()
    read=Path(readme).read_bytes()
    if hashlib.sha256(data).hexdigest()!=XLS_SHA or hashlib.sha256(read).hexdigest()!=READ_SHA:
        raise ValueError("Unexpected original digest")
    if "Licenses placed on the data: CC BY 4.0" not in read.decode("utf-8-sig"):
        raise ValueError("License missing")
    wb=load_workbook(xls,read_only=True,data_only=True)
    s=wb["Ark1"]
    rows=list(s.values)
    wb.close()
    h0,h1,h2=rows[:3]
    assert h0[0]=="ID" and h0[147]=="Post test " and h1[4]=="Group"
    for index in (43,184):
        assert h1[index]=="Power output at 2.5 mmol/l (calculated from linear regression)" and h2[index]=="W"
    for index in (78,215):
        assert h1[index]=='Maximal aerobic power output "Wmax"' and h2[index]=="W"
    assert h1[36]==h1[177]=="Blood lactate concentration (mmol/l)"
    for offset in (36,177):
        assert [int(str(h2[offset+i]).replace("at","").replace("W","").strip()) for i in range(7)]==list(range(140,381,40))
    records=[r for r in rows[3:] if type(r[0]) is int]
    if len(records)!=EXPECTED or len(set(r[0] for r in records))!=EXPECTED:
        raise ValueError("Unexpected subject linkage")
    groups={"usual":[r for r in records if str(r[4]).lower()=="c"],
            "acceleration":[r for r in records if str(r[4]).lower()=="i"]}
    if any(len(g)!=12 for g in groups.values()):
        raise ValueError("Unexpected group linkage")
    out={"dataset_sha256":XLS_SHA,"readme_sha256":READ_SHA,"bytes":len(data),
         "initial_n_publication":30,"completed_n":len(records),"withdrawals":6,
         "targets":{},"lactate_crossing_audit":{}}
    for target,(a,b,tol) in TARGETS.items():
        def pairs(rs):
            return [(r[a],r[b]) for r in rs if positive(r[a]) and positive(r[b])]
        out["targets"][target]={"all":assess(pairs(records),tol,24),
                                "groups":{k:assess(pairs(g),tol,12) for k,g in groups.items()}}
    same_support=0
    for r in records:
        pre=[numeric(v) for v in r[36:43]]
        post=[numeric(v) for v in r[177:184]]
        same_support+=int(pre==post)
    out["lactate_crossing_audit"]["same_observed_step_support_n"]=same_support
    for label,offset,idx in (("pre",36,43),("post",177,184)):
        status={"unique":0,"ambiguous":0,"no_adjacent_rising_crossing":0}
        errs=[]
        for r in records:
            estimate,key=interpolate(r[offset:offset+7])
            status[key]+=1
            if estimate is not None and positive(r[idx]):
                errs.append(estimate-r[idx])
        out["lactate_crossing_audit"][label]={"status":status,"verified_n":len(errs),
            "interpolation_abs_mean_W":st.mean(abs(e) for e in errs) if errs else None,
            "within_1W_rounding_n":sum(abs(e)<=1.00000001 for e in errs)}
    print(json.dumps(out,indent=2,sort_keys=True,allow_nan=False))

if __name__=="__main__":
    main(sys.argv[1],sys.argv[2])
