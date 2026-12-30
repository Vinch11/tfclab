"""Research only. Aggregate-only Tortu correction S1 QC and frozen A/C fallback.
No linkage to Wingate mechanical B, no G-index or coaching admission.
"""
from pathlib import Path
import argparse
import hashlib
import io
import json
import math
import zipfile
from collections import Counter

import numpy as np
import openpyxl

SHA256 = "1bcbd3c6217c6b05a185327d74840889760aef91d656379683e9ae19968945de"


def workbook(z, fragment):
    paths = [n for n in z.namelist() if fragment in n and n.endswith(".xlsx")]
    if len(paths) != 1:
        raise ValueError("archive workbook count mismatch")
    return openpyxl.load_workbook(io.BytesIO(z.read(paths[0])), data_only=True)


def numeric(value):
    if isinstance(value, bool) or not isinstance(value, (float, int)) or not math.isfinite(value):
        raise ValueError("nonfinite/non-numeric cell")
    return float(value)


def share(sheet, start):
    # Three systems, in fixed order; only overall columns A:E and M:Q.
    if sheet.cell(2, start).value != "Overall Energy Contribution":
        raise ValueError("unexpected denominator")
    if [sheet.cell(i, start).value for i in range(4, 8)] != [
        "Aerobic", "Anaerobic Lactic", "Anaerobic ALactic", "Total"
    ]:
        raise ValueError("unexpected labels")
    k = np.array([numeric(sheet.cell(i, start + 2).value) for i in range(4, 8)])
    p = []
    for i in range(4, 7):
        cell = sheet.cell(i, start + 4)
        number = numeric(cell.value)
        p.append(number * (100 if "%" in cell.number_format else 1))
    p = np.array(p)
    if k[-1] <= 0 or np.any(k[:3] < 0) or abs(k[:3].sum() - k[-1]) > .5:
        raise ValueError("energy component QC")
    if np.any((p < 0) | (p > 100)) or abs(p.sum() - 100) > .5:
        raise ValueError("share sum QC")
    if np.max(abs(p - 100*k[:3]/k[-1])) > .5:
        raise ValueError("share fraction QC")
    return float(p[1])


def load_data(path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != SHA256:
        raise ValueError("archive SHA256 mismatch")
    with zipfile.ZipFile(path) as z:
        a = workbook(z, "/A. Descriptive")
        b = workbook(z, "/B. Wingate")
        c = workbook(z, "/All-analyzed")
        rows = list(a.active.values)
        if tuple(rows[0][:7]) != ("Athletes", "Age (y)", "Experience (y)", "Height (cm)", "Body weight (kg)", "VO2 (L.min-1)", "VO2 (ml.kg.min-1)"):
            raise ValueError("A schema mismatch")
        if len(rows[1:]) != 33 or len({str(r[0]) for r in rows[1:]}) != 33:
            raise ValueError("A cohort mismatch")
        akeys = {str(r[0]) for r in rows[1:]}
        if akeys != set(c.sheetnames):
            raise ValueError("A/C key mismatch")
        br = list(b.active.values)
        if "Group" != br[0][0] or "Work Time [s]" != br[0][7]:
            raise ValueError("B schema mismatch")
        b_counts = Counter(r[7] for r in br[1:])
        if b_counts != {30:42, 10:108} or len({r[0] for r in br[1:]}) != 1:
            raise ValueError("B inventory mismatch")
        exclusions = Counter()
        data = []
        independent_qc = Counter()
        vo2_errors = []
        for r in rows[1:]:
            if r[1] == "16-18":
                exclusions["age_ambiguous"] += 1
                continue
            if r[1] not in {"19-21", "22-24", "25-26"}:
                raise ValueError("unexpected age band")
            # Diagnostic of each component separately, independent of other failures.
            # Same frozen gates and exclusion priority for the joint model.
            anchor_ok = False
            try:
                mass, vo2_abs, vo2 = (numeric(r[i]) for i in (4,5,6))
                if min(mass, vo2_abs, vo2) <= 0:
                    raise ValueError("invalid anchor domain")
                delta = abs(1000*vo2_abs/mass - vo2)
                vo2_errors.append(delta)
                anchor_ok = delta <= 1
                independent_qc["anchor_consistent"] += int(anchor_ok)
            except ValueError:
                pass
            energy_ok = False
            energy_reason = None
            try:
                sheet = c[str(r[0])]
                if sheet.cell(1,1).value != "Wingate (30sn)" or sheet.cell(1,13).value != "3x10sn":
                    raise ValueError("protocol QC")
                smt, ist = share(sheet,1), share(sheet,13)
                energy_ok = True
                independent_qc["both_energy_tables_consistent"] += 1
            except ValueError as exc:
                energy_reason = str(exc)
                independent_qc[energy_reason] += 1
            if not anchor_ok:
                exclusions["vo2_consistency"] += 1
            elif not energy_ok:
                exclusions[energy_reason] += 1
            else:
                data.append((smt,vo2,ist))
        audit = {"a_rows":33,"c_keys":33,"b_rows":150,"b_30sec":42,"b_10sec":108,
                 "mechanical_admissible":0,"exclusions":dict(exclusions),"lab_pairs":len(data),
                 "independent_component_qc":dict(independent_qc),
                 "vo2_abs_difference_median":float(np.median(vo2_errors)) if vo2_errors else None}
        return np.asarray(data), audit


def predict(x, y, test):
    if not x.shape[1]:
        return np.repeat(y.mean(),len(test))
    sd = x.std(axis=0)
    if not np.all(sd > 0):
        raise ValueError("zero training SD")
    mean = x.mean(axis=0)
    a = np.column_stack((np.ones(len(x)), (x-mean)/sd))
    if np.linalg.matrix_rank(a) != a.shape[1]:
        raise ValueError("singular design")
    beta = np.linalg.lstsq(a,y,rcond=None)[0]
    return np.column_stack((np.ones(len(test)), (test-mean)/sd)) @ beta


def nested_loao(x,y):
    n=len(y); out=np.empty(n); half=np.empty(n)
    idx=np.arange(n)
    for i in idx:
        train=idx[idx!=i]
        out[i]=predict(x[train],y[train],x[[i]])[0]
        errors=[]
        for j in train:
            inner=train[train!=j]
            errors.append(abs(predict(x[inner],y[inner],x[[j]])[0]-y[j]))
        rank=min(len(errors),math.ceil(.9*(len(errors)+1)))
        half[i]=sorted(errors)[rank-1]
    return out,half


def metrics(y,p,half=None):
    e=p-y
    result={"mae":float(np.mean(abs(e))),"rmse":float(np.sqrt(np.mean(e**2))),
            "bias":float(e.mean()),"within_10":int(sum(abs(e)<=10)),
            "outside_domain":int(sum((p<0)|(p>100)))}
    if half is not None:
        result.update(covered=int(sum(abs(e)<=half)),median_width=float(np.median(2*half)))
    return result


def icc_absolute(a,b):
    # two-way mixed absolute-agreement single measure (descriptive across protocols)
    v=np.column_stack([a,b]); n,k=v.shape
    gm=v.mean(); mr=v.mean(1); mc=v.mean(0)
    msr=k*np.sum((mr-gm)**2)/(n-1)
    msc=n*np.sum((mc-gm)**2)/(k-1)
    mse=np.sum((v-mr[:,None]-mc[None,:]+gm)**2)/((n-1)*(k-1))
    denom=msr+(k-1)*mse+k*(msc-mse)/n
    return float((msr-mse)/denom) if denom>0 else None


def pilot(data):
    n=len(data)
    if n < 20:
        return {"status":"blocked_lt20"}
    if data.shape!=(n,3) or not np.isfinite(data).all():
        raise ValueError("invalid pilot array")
    smt,vo2,y=data.T
    result={}
    p={}
    for name,x in (("M0",np.empty((n,0))),("M1",vo2[:,None]),("M2",smt[:,None]),("M3",data[:,:2])):
        pr,half=nested_loao(x,y)
        p[name]=pr
        result[name]=metrics(y,pr,half)
    result["LAB"]=metrics(y,smt)
    err=smt-y; sd=err.std(ddof=1)
    result["LAB"].update(loa=[float(err.mean()-1.96*sd),float(err.mean()+1.96*sd)],
                         icc_a1=icc_absolute(smt,y))
    m2,m3=result["M2"],result["M3"]
    improved=int(sum(abs(p["M3"]-y)<abs(p["M2"]-y)))
    gain=(m2["mae"]-m3["mae"])/m2["mae"] if m2["mae"]>0 else None
    gates={"mae":m3["mae"]<=10,"gain":gain is not None and gain>=.1,"improved":improved/n>=.7,
           "within":m3["within_10"]/n>=.8,"coverage":m3["covered"]/n>=.8,
           "width":m3["median_width"]<=20,"domain":m3["outside_domain"]==0}
    return {"status":"exploratory_lab_transfer_only","n":n,"models":result,
            "M3_gain_vs_M2":gain,"M3_improved_vs_M2":improved,"criteria":gates,
            "gates_passed":sum(gates.values()),
            "mechanical_admission":False,"coach_admission":False}


def selftest():
    x=np.arange(20,dtype=float); y=15+0.5*x
    d=np.column_stack((x,40+(x%3),y))
    r=pilot(d)
    assert r["models"]["M2"]["mae"]<1e-10
    assert r["mechanical_admission"] is False
    assert pilot(d[:19])["status"]=="blocked_lt20"
    try:
        pilot(np.column_stack((x,x,y)))
        raise AssertionError("singular accepted")
    except ValueError as exc:
        assert str(exc)=="singular design"
    print("3 synthetic safeguards passed; no scientific evidence")


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("archive",nargs="?")
    parser.add_argument("--selftest",action="store_true")
    args=parser.parse_args()
    if args.selftest:
        selftest()
    else:
        if not args.archive:
            parser.error("archive required")
        d,a=load_data(args.archive)
        report={"audit":a,"analysis":pilot(d)}
        print(json.dumps(report,indent=2,sort_keys=True,allow_nan=False))

if __name__=="__main__":
    main()
