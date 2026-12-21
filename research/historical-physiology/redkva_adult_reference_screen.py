#!/usr/bin/env python3
"""Distinct adult-only exploratory contrast; original all-cohort gate remains failed."""
import argparse
import json
import numpy as np
from fvt_sport_reference_screen import SPORT_SHA, wb, check, numeric, bounded, direction

def read_adult(path):
    w=wb(path,SPORT_SHA)
    try:
        check(w.sheetnames==["Running","Cycle ergometer"],"sport sheet names")
        tables={}
        for name in w.sheetnames:
            s=w[name]
            check((s.max_row,s.max_column)==(19,26),"sport dimensions")
            r=list(s.values)
            check(r[1][1]=="Age" and r[1][6]=="VO2max (mL/kg/min)","sport headers")
            records={}
            for row in r[2:16]:
                k,age=row[0],row[1]
                check(numeric(k) and int(k)==k and k not in records,"sport linkage")
                check(numeric(age),"sport missing age")
                records[int(k)]=(age,row)
            check(len(records)==14,"sport cohort")
            check(all(not numeric(row[0]) for row in r[16:]),"sport additional numeric codes")
            tables[name]=records
        run=tables["Running"];bike=tables["Cycle ergometer"]
        check(set(run)==set(bike),"sport code agreement")
        check(all(run[k][0]==bike[k][0] for k in run),"sport age agreement")
        keys=sorted(k for k in run if 18<=run[k][0]<80)
        check(len(keys)==13,"unexpected adult cohort")
        a=np.array([run[k][1][6] for k in keys])
        b=np.array([bike[k][1][6] for k in keys])
        check(all(bounded(run[k][1][6],10,100) and bounded(bike[k][1][6],10,100) for k in keys),"sport VO2 unit")
        return {"source_sha256":SPORT_SHA,"entrants":14,"adult_n":len(keys),"excluded_age":1,
                "original_B_status":"not_evaluated_age_QC","status":"evaluated_adult_only_exploratory",
                "primary_run_to_bike":direction(a.astype(float),b.astype(float)),
                "secondary_bike_to_run":direction(b.astype(float),a.astype(float)),
                "scientificCandidate":False,"prescriptionAllowed":False,"testWaiverAllowed":False}
    finally:
        w.close()

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("xlsx")
    print(json.dumps(read_adult(p.parse_args().xlsx),indent=2,sort_keys=True,allow_nan=False))
