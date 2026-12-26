#!/usr/bin/env python3
"""Step 86 supplementary audit: publisher table 2, aggregate only."""
import argparse, hashlib, json, re
from pathlib import Path
from statistics import mean
import xml.etree.ElementTree as ET
SHA="87594e0525b4d512c67a60f1174ab3ce84361b13bc6aa3e03105dc25a5aca9e1"
def number(cell):
    txt="".join(cell.itertext()).strip()
    hits=re.findall(r"[-+−]?\d+(?:\.\d+)?",txt)
    if len(hits)!=1: raise ValueError("ambiguous table cell")
    return float(hits[0].replace("−","-"))
def evaluate(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA: raise ValueError("XML hash mismatch")
    root=ET.parse(path).getroot()
    t=next(t for t in root.iter("table-wrap") if t.get("id")=="pone.0313698.t002")
    rows=t.findall(".//tbody/tr")
    if len(rows)!=11: raise ValueError("unexpected participant count")
    ids=set(); n=[]; p=[]; reported_n=[]; reported_p=[]
    for row in rows:
        a=row.findall("td")
        if len(a)!=7: raise ValueError("wrong number of cells")
        id_=number(a[0])
        if id_ in ids: raise ValueError("duplicate participant")
        ids.add(id_)
        rn,vn,dn,rp,vp,dp=map(number,a[1:])
        if min(rn,vn,rp,vp)<=0: raise ValueError("nonpositive oxygen uptake")
        n.append(100*(vn-rn)/rn);p.append(100*(vp-rp)/rp)
        reported_n.append(dn);reported_p.append(dp)
    def summary(x,reported):
        return {"n":len(x),"symmetric_within_3pct":sum(abs(v)<=3+1e-10 for v in x),
            "above_plus_3pct":sum(v>3+1e-10 for v in x),"below_minus_3pct":sum(v< -3-1e-10 for v in x),
            "mean_signed_percent":mean(x),"mean_absolute_percent":mean(map(abs,x)),
            "reported_percent_symmetric_within_3pct":sum(abs(v)<=3+1e-10 for v in reported)}
    return {"source_sha256":SHA,"normal":summary(n,reported_n),"primed":summary(p,reported_p),
        "both_within":sum(abs(a)<=3+1e-10 and abs(b)<=3+1e-10 for a,b in zip(n,p))}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("xml",type=Path)
    print(json.dumps(evaluate(p.parse_args().xml),sort_keys=True,indent=2))
