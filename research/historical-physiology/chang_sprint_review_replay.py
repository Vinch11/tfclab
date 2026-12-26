#!/usr/bin/env python3
"""Replay source qualification on Chang CON/PLA S1 peak reports, never output values."""
import argparse
import hashlib
import json
import math
import subprocess
from pathlib import Path
from openpyxl import load_workbook
from chang_repeated_sprint import EXPECTED, KEYS

JS = '''
import fs from "node:fs";
import {buildSignatureShortPowerReview as build} from "./signatureShortPowerReview.mjs";
import {projectCoachPreview} from "./signatureCoachPreview.mjs";
const values=JSON.parse(fs.readFileSync(0,"utf8"));
const counts={n:values.length,postFatigue:0,reviewSource:0,noFreshMPP:0,noReserve:0,sameViews:0,locked:0,visibleReason:0};
for(const value of values){
 const subjectKey="ref-review-subject";
 const x={subjectKey,sport:"bike",objective:"observation_only",asOf:"2026-12-21",
 evidence:[{subjectKey,sport:"bike",metric:"mpp",kind:"protocol_reference",
  method:"repeated_sprint_post_fatigue_peak",unit:"source_unit_unattested",value,date:null,
  key:"ref-report-s1",dependencyKey:"ref-sprint-block",origin:"existing_test_report",context:"lab",
  review:"pending",provenanceReviewed:true,sensorReviewed:false,protocolReviewed:false,maximalityReviewed:false,
  effortCondition:"post_fatigue"}],
 requestedTargets:["mpp"],coverage:{mpp:{history:"partial",tests:"partial"}}};
 const y=build(x),m=y.profile.metrics.find(r=>r.id==="mpp");
 if(m.sprintConditionStatus==="post_fatigue_not_fresh")counts.postFatigue++;
 if(m.state==="needs_review"&&m.testingAction==="review_source"&&!m.testingWaived)counts.reviewSource++;
 if(m.displayValue===null&&m.observations.length===0)counts.noFreshMPP++;
 if(["apr","g_index","vlamax"].every(id=>{const r=y.profile.metrics.find(m=>m.id===id);return r.displayValue===null&&r.observations.length===0;}))counts.noReserve++;
 if(y.profile===y.views.compass&&y.profile===y.views.testing&&y.profile===y.views.briefLocal&&y.profile===y.views.hierarchy.profile)counts.sameViews++;
 if(!y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&
  y.views.hierarchy.existingHierarchy==="unchanged"&&y.views.hierarchy.candidateRanking===null&&y.profile.score===null&&
  y.profile.metrics.every(m=>!m.testingWaived&&!m.usedForPlan&&!m.usedForLimiter))counts.locked++;
 const card=projectCoachPreview(y).rows.find(r=>r.id==="mpp");
 if(card.value===null&&card.count===0&&card.sprintConditionLabel==="Sprint après fatigue : pas une référence à frais")counts.visibleReason++;
}
console.log(JSON.stringify(counts));
'''

def main(source):
    if hashlib.sha256(source.read_bytes()).hexdigest()!=EXPECTED:
        raise ValueError("hash")
    b=load_workbook(source,read_only=True,data_only=True)
    s=b["Sprint power"]
    labels=[s.cell(17,c).value for c in range(5,53)]
    if set(labels)!=KEYS or len(set(labels))!=48 or s.cell(17,4).value!="Peak" or s.cell(18,4).value!="S1":
        raise ValueError("schema")
    vals=[]
    for c,k in enumerate(labels,5):
        if k.startswith(("CON-","PLA-")):
            v=s.cell(18,c).value
            if isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or v<=0:
                raise ValueError("missing")
            vals.append(v)
    b.close()
    if len(vals)!=24:
        raise ValueError("scope")
    p=subprocess.run(["node","--input-type=module","-e",JS],cwd=Path(__file__).resolve().parent,
                     input=json.dumps(vals),text=True,capture_output=True,check=True)
    counts=json.loads(p.stdout)
    if counts["n"]!=24 or any(v!=24 for v in counts.values()):
        raise ValueError("replay guard")
    print(json.dumps({"sha256":EXPECTED,"participants":12,"observations":24,"counts":counts,"admission":False},sort_keys=True))
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path)
    try: main(p.parse_args().source)
    except (ValueError,OSError,subprocess.CalledProcessError):
        p.exit(2,"STOP: replay input or guard failed\n")
