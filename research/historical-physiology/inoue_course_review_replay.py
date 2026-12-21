"""Private source replay through isolated objective review with no fabricated dates."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path
from inoue_mtb_goal_fit_screen import SHA, read, die

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    path=parser.parse_args().source
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        die("Source hash mismatch before parsing")
    a,b,c,g,audit=read(path)
    # Only the chronological pre1 times. No row key, sex, group, dates or post result.
    # The published protocol attests order, NOT calendar dates for individuals.
    code='''
import fs from "node:fs";
import {buildSignatureObjectivePerformanceReview as build} from "./signatureObjectivePerformanceReview.mjs";
const times=JSON.parse(fs.readFileSync(0,"utf8"));
let counts={n:times.length,dateMissing:0,noScalar:0,sameViews:0,locked:0,noAutomaticTest:0,goalFitNull:0};
for(const timeSec of times){
 const subjectKey="ref-review-subject";
 const goalCourse={distanceM:40000,setting:"indoor_simulation",courseRef:"ref-inoue-sim"};
 const x={subjectKey,sport:"bike",objective:"bike_tt",asOf:"2026-12-21",
   evidence:[],requestedTargets:[],coverage:{},goalCourse,courseHistoryStatus:"partial",
   coursePerformances:[{subjectKey,sport:"bike",date:null,trace:"ref-study-pre1",
      dependencyKey:"ref-pre1-sim",origin:"existing_test_report",review:"accepted",
      provenanceReviewed:true,protocolReviewed:true,completed:true,timeSec,unit:"s",...goalCourse}]};
 const y=build(x),m=y.profile?.metrics.find(r=>r.id==="objective_course_time");
 if(m?.rejectedReasons?.includes("source_date_missing")&&m.state==="needs_review")counts.dateMissing++;
 if(m?.displayValue===null&&m.observations.length===0)counts.noScalar++;
 if(y.profile===y.views.compass&&y.profile===y.views.testing&&y.profile===y.views.briefLocal&&y.profile===y.views.hierarchy.profile)counts.sameViews++;
 if(!y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&y.views.hierarchy.candidateRanking===null)counts.locked++;
 if(m?.testingAction==="review_source"&&m.testingWaived===false)counts.noAutomaticTest++;
 if(y.profile.goalFit===null&&y.profile.score===null)counts.goalFitNull++;
}
console.log(JSON.stringify(counts));
'''
    run=subprocess.run(["node","--input-type=module","-e",code],
                       cwd=Path(__file__).resolve().parent,input=json.dumps(a[:,0].tolist()),
                       text=True,capture_output=True,check=True)
    stats=json.loads(run.stdout)
    if stats["n"]!=16 or any(v!=16 for v in stats.values()):
        die("Real source replay failed expected date/permission guard (no individual output)")
    print(json.dumps({"source_sha256":SHA,"source_date":"protocol_order_only_not_calendar",
                      "counts":stats,"candidate":False},sort_keys=True))

if __name__=="__main__":
    main()
