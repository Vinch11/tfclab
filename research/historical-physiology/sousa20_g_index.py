"""Frozen separate-effort G-Index research screen; no clinical or coaching admission.
Source: Sousa et al. 2017, DOI 10.1371/journal.pone.0179378, S1 CC BY.
Protocol: docs/historical-physiology-sousa20-g-index-protocol.md.
Only aggregate output; do not commit source XLSX or participant data.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np
import openpyxl

SHA="f1a3ef0a2c7fac99282e01273cd133b7f2b275b3c1345bf5df1c1b464f290820"
MODELS={"M0":(), "M1":(0,), "M2":(0,1), "M3":(0,1,2)}

def require(ok,msg):
    if not ok: raise ValueError(msg)

def number(v):
    return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)

def keyed(rows):
    out={}
    for r in rows:
        k=r[0]
        require(number(k) and k==int(k) and k>0 and k not in out,"invalid/duplicate participant key")
        out[k]=r
    return out

def load(path):
    require(hashlib.sha256(Path(path).read_bytes()).hexdigest()==SHA,"source fingerprint mismatch")
    w=openpyxl.load_workbook(path,data_only=True,read_only=True)
    require(w.sheetnames==["Physiological Variables","Mechanical Variables"],"sheet mismatch")
    p=list(w.worksheets[0].values); m=list(w.worksheets[1].values); w.close()
    require(len(p)==35 and len(m)==15,"row count mismatch")
    require(p[0][0]=="OXYGEN CONSUPTION (ml O2)" and p[19][0]=="RELATIVE CONTRIBUTION ( %)" and p[3][0]==p[22][0]=="Subject" and m[2][0]=="SUBJECT","units/identity mismatch")
    for row,start,labels in ((p[2],1,("TOTAL","OXIDATIVE PATHWAY","PHOSPHAGEN PATHWAY","GLYCOLYTIC PATHWAY","COMBINED ANAEROBIC PATHWAYS")),
                              (p[21],1,("OXIDATIVE PATHWAY","PHOSPHAGEN PATHWAY","GLYCOLYTIC PATHWAY","COMBINED ANAEROBIC PATHWAYS")),
                              (m[1],1,("Pmax","Pmean","PmeanAO10s","WAO10s","displacementAO10s"))):
        require(tuple(row[start+4*i] for i in range(len(labels)))==labels,"source measurement header mismatch")
    for row,count in ((p[3],5),(p[22],4),(m[2],5)):
        for i in range(count):
            require(tuple(row[1+4*i:4+4*i])==("AO10s","AO20s","AO30s"),"protocol header mismatch")
    a,b,c=keyed(p[4:16]),keyed(p[23:35]),keyed(m[3:15])
    require(len(a)==12 and a.keys()==b.keys()==c.keys(),"participant key mismatch")
    out=[]; qc=0
    for k in a:
        for i in range(3):
            total,oxid,phos,gly,ana=[a[k][1+4*j+i] for j in range(5)]
            rel=[b[k][1+4*j+i] for j in range(4)]
            require(all(number(v) and v>0 for v in (total,oxid,phos,gly,ana)) and all(number(v) and 0<=v<=100 for v in rel),"invalid energy value")
            require(max(abs(rel[j]-100*v/total) for j,v in enumerate((oxid,phos,gly,ana)))<=.5 and abs(sum(rel[:3])-100)<=.5 and abs(rel[1]+rel[2]-rel[3])<=.5,"energy proportion consistency mismatch")
            qc+=1
        pp,mp,early=c[k][2],c[k][6],c[k][10]
        require(all(number(v) and v>0 for v in (pp,mp,early)) and pp>=max(mp,early),"bad mechanical values")
        late=2*mp-early
        require(late>0 and pp>=late,"bad second-half mechanical mean")
        out.append((mp,pp,late/early,b[k][11],b[k][10]))
    require(qc==36,"incomplete energy QC")
    return np.asarray(out,dtype=float),qc

def pred(x,y,test):
    if not x.shape[1]: return float(y.mean())
    sd=x.std(axis=0); mu=x.mean(axis=0)
    require((sd>0).all(),"constant predictor")
    a=np.column_stack((np.ones(len(x)),(x-mu)/sd))
    w,_,rank,_=np.linalg.lstsq(a,y,rcond=None)
    require(rank==a.shape[1],"singular fit")
    val=float(np.r_[1,(test-mu)/sd]@w)
    require(math.isfinite(val),"non-finite prediction")
    return val

def metrics(p,y,r=None):
    e=p-y; ae=abs(e)
    result={"MAE_pp":float(ae.mean()),"RMSE_pp":float(np.sqrt(np.mean(e**2))),"bias_pp":float(e.mean()),"within_10pp":int(sum(ae<=10)),"outside_0_100":int(sum((p<0)|(p>100)))}
    if r is not None:
        result.update({"internal_coverage_count":int(sum(ae<=r)),"median_internal_full_width_pp":float(np.median(2*r))})
    return result

def screen(rows):
    n=len(rows)
    require(n>=12 and rows.shape==(n,5) and np.isfinite(rows).all(),"insufficient or invalid complete adult pairs")
    require(((0<=rows[:,3:])&(rows[:,3:]<=100)).all() and (rows[:,:3]>0).all(),"invalid predictor or criterion")
    y=rows[:,3]; ids=np.arange(n)
    out={}; errs={}
    for key,cols in MODELS.items():
        x=rows[:,cols]; predictions=[]; radii=[]
        for i in ids:
            tr=ids[ids!=i]
            predictions.append(pred(x[tr],y[tr],x[i]))
            inner=[]
            for j in tr:
                itr=tr[tr!=j]
                inner.append(abs(pred(x[itr],y[itr],x[j])-y[j]))
            order=sorted(inner); radii.append(order[min(len(order),math.ceil(.9*(len(order)+1)))-1])
        p=np.asarray(predictions); r=np.asarray(radii)
        out[key]=metrics(p,y,r); errs[key]=abs(p-y)
    out["LAB20"]=metrics(rows[:,4],y)
    m=out["M3"]; b=out["M2"]["MAE_pp"]
    require(b>0,"zero comparator error")
    gates={"MAE_le_5pp":m["MAE_pp"]<=5,"within_10pp_ge_75pct":m["within_10pp"]/n>=.75,
           "gain_ge_10pct_vs_M2":m["MAE_pp"]<=.9*b,"no_worse_M0_M1":all(m["MAE_pp"]<=out[k]["MAE_pp"] for k in ("M0","M1")),
           "no_outside_0_100":m["outside_0_100"]==0,"internal_coverage_ge_80pct":m["internal_coverage_count"]/n>=.8,
           "median_internal_width_le_20pp":m["median_internal_full_width_pp"]<=20}
    return {"n":n,"scope":"adult male, tethered treadmill; randomly ordered separate efforts; internal LOAO only","models":out,
            "M3_vs_M2_gain_pct":100*(1-m["MAE_pp"]/b),"athletes_improved_vs_M2":int(sum(errs["M3"]<errs["M2"])),
            "gates":gates,"passed":sum(gates.values()),"total":len(gates),"scientificCandidate":False,"prescriptionAllowed":False}

def selftest():
    rng=np.random.default_rng(20261221)
    v=rng.uniform(1,10,(18,3))
    y=30+v[:,0]+.5*v[:,1]+5*v[:,2]+rng.normal(0,.05,18)
    good=screen(np.column_stack((v,y,y)))
    require(good["models"]["M3"]["MAE_pp"]<.2 and good["M3_vs_M2_gain_pct"]>10 and not good["scientificCandidate"],"synthetic positive control failed")
    for bad in (np.ones((11,5)),np.ones((12,5))):
        try: screen(bad)
        except ValueError: pass
        else: raise AssertionError("fail-closed control failed")
    print("synthetic controls pass",flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__); p.add_argument("workbook",nargs="?"); p.add_argument("--selftest",action="store_true"); a=p.parse_args()
    if a.selftest: selftest()
    if a.workbook:
        try:
            rows,qc=load(a.workbook); result=screen(rows); result["energy_qc_passed"]=qc
            print(json.dumps(result,indent=2,allow_nan=False))
        except ValueError as ex:
            print(json.dumps({"status":"blocked","reason":str(ex),"scientificCandidate":False,"prescriptionAllowed":False}))
            raise SystemExit(2)
