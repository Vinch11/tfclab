"""Private real S1 performance replay, aggregate protection counts only."""
import argparse
import json
import subprocess
from pathlib import Path
from czuba_swim_goal_fit import extract

CODE = '''
import fs from "node:fs";
import {buildSignatureObjectivePerformanceReview as build} from "./signatureObjectivePerformanceReview.mjs";
const pairs=JSON.parse(fs.readFileSync(0,"utf8"));
let counts={n:pairs.length,rows:pairs.length*2,dateMissing:0,noScalar:0,sameViews:0,locked:0,noAutomaticTest:0,goalFitNull:0,cssUnchanged:0};
for(const pair of pairs){
 const subjectKey="ref-review-subject";
 const base={subjectKey,sport:"swim",objective:"swim_event",asOf:"2026-12-21",evidence:[],requestedTargets:[],coverage:{},
   swimHistoryStatus:"partial"};
 // Pool length/stroke/timing documented; departure type and dates not attested.
 const x={...base,goalSwimPool:{distanceM:200,poolLengthM:25,stroke:"freestyle",start:null,timing:"electronic",poolRef:"ref-study-pool"},
   swimPerformances:pair.map((timeSec,i)=>({subjectKey,sport:"swim",date:null,
      trace:"ref-study-s1-"+i,dependencyKey:"ref-s1-swim-"+i,origin:"existing_test_report",
      review:"accepted",provenanceReviewed:true,protocolReviewed:true,completed:true,finishMeasured:true,
      timeSec,unit:"s",distanceM:i===0?100:200,poolLengthM:25,stroke:"freestyle",start:null,
      timing:"electronic",poolRef:"ref-study-pool"}))};
 const y=build(x),m=y.profile?.metrics.find(r=>r.id==="objective_swim_pool_time");
 if(m?.rejectedReasons?.includes("source_date_missing")&&m.state==="needs_review")counts.dateMissing++;
 if(m?.displayValue===null&&m.observations.length===0)counts.noScalar++;
 if(y.profile===y.views.compass&&y.profile===y.views.testing&&y.profile===y.views.briefLocal&&y.profile===y.views.hierarchy.profile)counts.sameViews++;
 if(!y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&y.views.hierarchy.candidateRanking===null)counts.locked++;
 if(m?.testingAction==="review_source"&&m.testingWaived===false)counts.noAutomaticTest++;
 if(y.profile.goalFit===null&&y.profile.score===null)counts.goalFitNull++;
 if(JSON.stringify(y.profile.metrics.find(r=>r.id==="css"))===JSON.stringify(build({ ...base,swimHistoryStatus:undefined }).profile.metrics.find(r=>r.id==="css")))counts.cssUnchanged++;
}
console.log(JSON.stringify(counts));
'''

def main(directory):
    a=extract(directory,'s002.pdf',1,4)
    vals=[[v[0],v[2]] for _,v in sorted(a.items())]
    p=subprocess.run(["node","--input-type=module","-e",CODE],cwd=Path(__file__).resolve().parent,
                     input=json.dumps(vals),text=True,capture_output=True,check=True)
    stats=json.loads(p.stdout)
    if stats['rows']!=30 or any(v!=15 for k,v in stats.items() if k!='rows'):
        raise SystemExit('replay_guard_failed')
    print(json.dumps({'counts':stats,'source_date':'protocol_order_only_not_calendar','candidate':False},sort_keys=True))

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('directory',type=Path);main(p.parse_args().directory)
