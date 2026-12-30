"""Private XLSX to local Node arithmetic helper, aggregate only, no identifiers."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path
from openpyxl import load_workbook
from denardi_tte_screen import SHA, fail

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    path=parser.parse_args().source
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        fail("Source hash mismatch before parsing")
    w=load_workbook(path,data_only=True,read_only=True)
    s=w["Foglio1"]
    rows=list(s.iter_rows(min_row=3,values_only=True))
    data={}
    for name,vcol,dcol,tcol,factor in [
        ("TTE_CON",7,36,37,1.1),("TTE_PBC",7,68,69,1.1),
        ("VT1_CON",8,None,14,1),("VT1_PBC",8,None,46,1),
        ("VT2_CON",11,None,25,1),("VT2_PBC",11,None,57,1)]:
        data[name]=[[3000 if dcol is None else row[dcol-1],row[tcol-1],row[vcol-1]*factor/3.6]
                    for row in rows]
    w.close()
    code='''
import fs from "node:fs";
import {auditRunReferenceExposure as audit} from "./runReferenceExposureAudit.mjs";
const input=JSON.parse(fs.readFileSync(0,"utf8"));
const result=Object.fromEntries(Object.entries(input).map(([k,rs])=>[k,{
  n:rs.length,conflicts:rs.filter(r=>!audit(...r).consistent).length
}]));
console.log(JSON.stringify(result));
'''
    r=subprocess.run(["node","--input-type=module","-e",code],
                     cwd=Path(__file__).resolve().parent,input=json.dumps(data),
                     text=True,capture_output=True,check=True)
    result=json.loads(r.stdout)
    expected={"TTE_CON":10,"TTE_PBC":6,"VT1_CON":9,"VT1_PBC":9,"VT2_CON":11,"VT2_PBC":12}
    if set(result)!=set(expected) or any(result[k]!={"n":12,"conflicts":v} for k,v in expected.items()):
        fail("Mismatch to frozen Python eligibility screens (no individual output)")
    print(json.dumps({"source":SHA,"matches_frozen_counts":True,"conditions":result},sort_keys=True))

if __name__=="__main__":
    main()
