"""Private Clark T3 actual TTPO technical replay, no fabricated date or row output."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from clarkTtEconomyPilot import SHA, pdf_tables, cohort, Stop

CODE = '''
import fs from "node:fs";
import {buildSignatureObjectivePerformanceReview as build} from "./signatureObjectivePerformanceReview.mjs";
const powers=JSON.parse(fs.readFileSync(0,"utf8"));
let counts={n:powers.length,dateMissing:0,noScalar:0,sameViews:0,locked:0,noAutomaticTest:0,goalFitNull:0,notMetabolic:0};
for(const meanPowerW of powers){
 const subjectKey="ref-review-subject", goalCourse={distanceM:20000,setting:"indoor_simulation",courseRef:"ref-clark-sim"};
 const x={subjectKey,sport:"bike",objective:"bike_tt",asOf:"2026-12-21",
   evidence:[],requestedTargets:[],coverage:{},goalCourse,coursePowerHistoryStatus:"partial",
   coursePowerPerformances:[{subjectKey,sport:"bike",date:null,trace:"ref-study-t3",
     dependencyKey:"ref-t3-sim",origin:"existing_test_report",review:"accepted",
     provenanceReviewed:true,protocolReviewed:true,sensorReviewed:true,averagingReviewed:true,
     completed:true,method:"whole_completed_course_mean_power",meanPowerW,unit:"W",...goalCourse}]};
 const y=build(x),m=y.profile?.metrics.find(r=>r.id==="objective_course_mean_power");
 if(m?.rejectedReasons?.includes("source_date_missing")&&m.state==="needs_review")counts.dateMissing++;
 if(m?.displayValue===null&&m.observations.length===0)counts.noScalar++;
 if(y.profile===y.views.compass&&y.profile===y.views.testing&&y.profile===y.views.briefLocal&&y.profile===y.views.hierarchy.profile)counts.sameViews++;
 if(!y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&y.views.hierarchy.candidateRanking===null)counts.locked++;
 if(m?.testingAction==="review_source"&&m.testingWaived===false)counts.noAutomaticTest++;
 if(y.profile.goalFit===null&&y.profile.score===null)counts.goalFitNull++;
 if(m?.unit==="W"&&m.validity==="not_admitted"&&!m.usedForLimiter&&!m.usedForPlan&&
   y.profile.metrics.filter(r=>["critical_power","pma","ftp_reported","record_power_20min","economy"].includes(r.id)).every(r=>r.displayValue===null))counts.notMetabolic++;
}
console.log(JSON.stringify(counts));
'''

def main(source):
    people,_=cohort(pdf_tables(source))
    vals=[rows[2]["tt"] for _,rows in people]  # T3 only, no keys or individual post values
    run=subprocess.run(["node","--input-type=module","-e",CODE],
        cwd=Path(__file__).resolve().parent,input=json.dumps(vals),text=True,capture_output=True,check=True)
    stats=json.loads(run.stdout)
    if stats["n"]!=15 or any(v!=15 for v in stats.values()):
        raise Stop("REPLAY_GUARD_FAILED")
    print(json.dumps({"source_sha256":SHA,"source_date":"protocol_order_only_not_calendar",
                      "counts":stats,"candidate":False},sort_keys=True))

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path)
    try:
        main(p.parse_args().source)
    except Stop as e:
        print(json.dumps({"status":"blocked","reason":str(e)}));sys.exit(2)
    except Exception:
        print(json.dumps({"status":"blocked","reason":"REPLAY_INPUT_OR_EXECUTION_FAILED"}));sys.exit(3)
