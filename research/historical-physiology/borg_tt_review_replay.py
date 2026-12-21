"""Private, aggregate-only replay of Borg TT1 distance-bin means against local review."""
import argparse
import json
from pathlib import Path
import subprocess
from borg_tt_bin_power_v2 import EXPECTED,load
CODE = '''
import fs from "node:fs";
import {buildSignatureObjectivePerformanceReview as build} from "./signatureObjectivePerformanceReview.mjs";
const powers=JSON.parse(fs.readFileSync(0,"utf8"));
let counts={n:powers.length,bothBlockers:0,noScalar:0,sameViews:0,locked:0,noAutomaticTest:0,notMetabolic:0};
for(const meanPowerW of powers){
 const subjectKey="ref-review-subject",goalCourse={distanceM:20000,setting:"indoor_simulation",courseRef:"ref-borg-sim"};
 const x={subjectKey,sport:"bike",objective:"bike_tt",asOf:"2026-12-21",
   evidence:[],requestedTargets:[],coverage:{},goalCourse,coursePowerHistoryStatus:"partial",
   coursePowerPerformances:[{subjectKey,sport:"bike",date:null,trace:"ref-study-tt1",
     dependencyKey:"ref-tt1-sim",origin:"existing_test_report",review:"accepted",
     provenanceReviewed:true,protocolReviewed:true,sensorReviewed:true,averagingReviewed:false,
     completed:true,method:"equal_distance_bin_mean_power",meanPowerW,unit:"W",...goalCourse}]};
 const y=build(x),m=y.profile?.metrics.find(r=>r.id==="objective_course_mean_power");
 if(m?.rejectedReasons?.includes("source_date_missing")&&m.rejectedReasons.includes("distance_bin_mean_not_temporal_mean")&&m.state==="needs_review")counts.bothBlockers++;
 if(m?.displayValue===null&&m.observations.length===0)counts.noScalar++;
 if(y.profile===y.views.compass&&y.profile===y.views.testing&&y.profile===y.views.briefLocal&&y.profile===y.views.hierarchy.profile)counts.sameViews++;
 if(!y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&y.views.hierarchy.candidateRanking===null&&y.views.hierarchy.existingHierarchy==="unchanged")counts.locked++;
 if(m?.testingAction==="review_source"&&m.testingWaived===false)counts.noAutomaticTest++;
 if(y.profile.goalFit===null&&y.profile.score===null&&m?.validity==="not_admitted"&&!m.usedForLimiter&&!m.usedForPlan&&
   y.profile.metrics.filter(r=>["critical_power","pma","ftp_reported","record_power_20min","economy"].includes(r.id)).every(r=>r.displayValue===null))counts.notMetabolic++;
}
console.log(JSON.stringify(counts));
'''
def main(path):
    rows,_,_=load(path)
    powers=[r[2] for r in rows]  # TT1 only, no keys or TT2 values passed to review.
    p=subprocess.run(["node","--input-type=module","-e",CODE],cwd=Path(__file__).resolve().parent,
                     input=json.dumps(powers),text=True,capture_output=True,check=True)
    stats=json.loads(p.stdout)
    if stats["n"]!=30 or any(v!=30 for v in stats.values()):
        raise ValueError("review guard failed")
    print(json.dumps({"source_sha256":EXPECTED,"counts":stats,"admission":False},sort_keys=True))
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path)
    try: main(p.parse_args().source)
    except (ValueError,OSError,subprocess.CalledProcessError) as exc:
        p.exit(2,"STOP: review replay failed\n")
