"""Research-only external aerobic pilot; no raw athlete rows or dates exported.
Frozen protocol: docs/historical-physiology-external-aerobic-protocol.md.
Requires numpy and openpyxl. Public research data: DOI 10.5281/zenodo.10841412.
"""
import argparse
import collections
import datetime
import hashlib
import io
import json
import math
import pathlib
import zipfile
import numpy as np
import openpyxl

SHA="4a1f1f0aa22f3561c43f88a1826e0715cffb27b60e90f9f580c0c3c2dff31904"
SPORTS=("Cycling","Running")


def num(v):
    if isinstance(v,bool):
        return None
    try:
        n=float(v)
        return n if math.isfinite(n) else None
    except (ValueError,TypeError):
        return None


def bounds(v,a,b):
    return v is not None and a<=v<=b


def agree(a,b,tol=.1):
    return a is not None and b is not None and abs(a-b)<=tol+1e-9


def date(v):
    return v.date() if isinstance(v,datetime.datetime) else v if isinstance(v,datetime.date) else None


def group_split(dob):
    # Used only as a conservative block inside this analysis; never exported.
    h=hashlib.sha256(("TFCL-trinity-v1|"+dob.isoformat()).encode()).hexdigest()
    n=int(h[:8],16)%100
    return h,"train" if n<60 else "calibration" if n<80 else "test"


def load(path, allow_running_velocity=False):
    raw=pathlib.Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SHA:
        raise ValueError("unexpected source hash")
    result={s:[] for s in SPORTS}
    exclusions={s:collections.Counter() for s in SPORTS}
    secondary={s:collections.Counter() for s in SPORTS}
    qa={s:collections.Counter() for s in SPORTS}
    def book(z,name):
        return openpyxl.load_workbook(io.BytesIO(z.read(name)),data_only=True,read_only=True)
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        with_book=book(z,"data/Data_Summary.xlsx")
        summary=list(with_book.active.values); with_book.close()
        if len(summary)!=836 or len({r[1] for r in summary[1:]})!=835:
            raise ValueError("unexpected summary rows")
        for r in summary[1:]:
            sport=str(r[3]).strip()
            if sport not in SPORTS:
                continue
            e=exclusions[sport]
            e["total"]+=1
            dob,td=date(r[6]),date(r[7])
            if not dob or not td:
                e["date_unreadable"]+=1; continue
            age=td.year-dob.year-((td.month,td.day)<(dob.month,dob.day))
            if not 18<=age<=80:
                e["not_adult_or_out_of_scope"]+=1;continue
            mass,vo2=num(r[12]),num(r[9])
            if not bounds(mass,35,160):
                e["mass_out_of_scope"]+=1;continue
            if not bounds(vo2,15,100):
                e["vo2_out_of_scope"]+=1;continue
            try:
                w=book(z,"data/"+r[1])
                try:
                    stages=list(w["Sheet2"].values)
                    ref={str(k):num(v) for k,v,*_ in w["Sheet3"].values if isinstance(k,str)}
                    detail={str(k):num(v) for k,v,*_ in w["Sheet1"].values if isinstance(k,str)}
                finally:
                    w.close()
            except (KeyError,ValueError,TypeError):
                e["unreadable_workbook"]+=1;continue
            if not agree(vo2,ref.get("VO2max")):
                e["vo2_reference_disagreement"]+=1;continue
            if not agree(mass,detail.get("Weight")):
                qa[sport]["mass_disagreement"]+=1
            allowed_headers={"Actual Power"}
            if sport=="Running" and allow_running_velocity:
                allowed_headers.add("Velocity")
            if not stages or str(stages[0][0]).strip() not in allowed_headers:
                e["stage_header_unexpected"]+=1;continue
            loads=[num(stage[0]) for stage in stages[1:]]
            positive=[v for v in loads if v is not None and v>0]
            if len(positive)<3 or any(b<=a for a,b in zip(positive,positive[1:])):
                e["stage_load_invalid"]+=1;continue
            maxload=positive[-1]
            if not bounds(maxload,*( (50,800) if sport=="Cycling" else (8,30) )):
                e["max_load_out_of_scope"]+=1;continue
            # Audit missing positive HR/lactate/VO2 without using them as predictors.
            for col,tag in [(1,"HR"),(2,"VO2"),(3,"lactate")]:
                if any(num(stage[col]) is None or num(stage[col])<=0 for stage in stages[1:] if num(stage[0]) is not None and num(stage[0])>0):
                    qa[sport]["positive_stage_missing_"+tag]+=1
            scale=mass if sport=="Cycling" else 1
            threshold=num(r[8]); secondary[sport]["eligible_primary_rows"]+=1
            if not agree(threshold,ref.get("Load @ Tlac")):
                secondary[sport]["reference_disagreement"]+=1; threshold=None
            elif not (0<threshold<maxload):
                secondary[sport]["threshold_outside_load_range"]+=1;threshold=None
            group,split=group_split(dob)
            # No personal fields in the output, including group keys.
            result[sport].append(dict(group=group,split=split,x=maxload/scale,vo2=vo2,
              tlac=None if threshold is None else threshold/scale,
              sex=str(r[5]).strip(), age_band="18-39" if age<40 else "40+"))
            e["included"]+=1
    return result,exclusions,secondary,qa


def stats(err):
    e=np.asarray(err,float)
    if not len(e):return None
    bias=float(e.mean()); sd=float(e.std(ddof=1)) if len(e)>1 else None
    return dict(n=len(e),mae=float(np.abs(e).mean()),rmse=float(np.sqrt((e**2).mean())),
        bias=bias,loa=None if sd is None else [bias-1.96*sd,bias+1.96*sd])


def radius(errors,groups,level=.90):
    by={}
    for e,g in zip(errors,groups):
        by[g]=max(abs(e),by.get(g,0))
    n=len(by); rank=math.ceil((n+1)*level)
    return (sorted(by.values())[rank-1] if n and rank<=n else None),n


def benchmark(rows,target,sport):
    split={key:[r for r in rows if r["split"]==key and r[target] is not None] for key in ("train","calibration","test")}
    tr,cal,te=(split[k] for k in ("train","calibration","test"))
    if any(len(x)<2 for x in (tr,cal,te)):
        raise ValueError("insufficient split")
    def xy(rs):return np.array([r["x"] for r in rs]),np.array([r[target] for r in rs])
    x,y=xy(tr);xc,yc=xy(cal);xt,yt=xy(te)
    if np.var(x)<=0:raise ValueError("constant predictor")
    coef=np.linalg.lstsq(np.c_[np.ones(len(x)),x],y,rcond=None)[0]
    pred=lambda z:coef[0]+coef[1]*z
    ec=pred(xc)-yc; et=pred(xt)-yt
    rad,g=radius(ec,[r["group"] for r in cal])
    errors={"train_mean": stats(np.repeat(y.mean(),len(te))-yt),"linear":stats(et)}
    if target=="vo2":
        base=(7+10.8*xt) if sport=="Cycling" else (3.5+.2*xt*1000/60)
        errors["acsm_load_cost"]=stats(base-yt)
    else:
        errors["median_fraction_load"]=stats(np.median(y/x)*xt-yt)
    group_ok={}
    covered=np.abs(et)<=rad if rad is not None else None
    if covered is not None:
        for i,r in enumerate(te):
            group_ok[r["group"]]=group_ok.get(r["group"],True) and bool(covered[i])
    sub={}
    for field in ("sex","age_band"):
        for key in sorted({r[field] for r in te}):
            ix=np.array([r[field]==key for r in te])
            if sum(ix)>=10:
                sub[field+"_"+key]={"errors":stats(et[ix]),"coverage":None if covered is None else float(covered[ix].mean())}
    return {"counts":{k:{"tests":len(v),"groups":len({r["group"] for r in v})} for k,v in split.items()},
            "errors":errors,"coefficients":[float(v) for v in coef],"interval_90":{"radius":rad,"calibration_groups":g,
            "test_coverage":None if covered is None else float(covered.mean()),
            "test_group_coverage":None if not group_ok else sum(group_ok.values())/len(group_ok)},"subgroups":sub}


def run(path, allow_running_velocity=False):
    data,ex,sec,qa=load(path, allow_running_velocity)
    return {s:{"admission":dict(ex[s]),"secondary_admission":dict(sec[s]),"quality_audit":dict(qa[s]),
        **{t:benchmark(data[s],t,s) for t in ("vo2","tlac")}} for s in SPORTS}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("archive")
    p.add_argument("--running-schema-sensitivity",action="store_true")
    args=p.parse_args()
    print(json.dumps(run(args.archive,args.running_schema_sensitivity),indent=2,allow_nan=False))
