"""Research-only replay of real T3 W4 and VO2, no fabricated measurement date."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from clarkAerobicPersistence import SHA, Stop, read_source, cohort

CODE = '''
import fs from "node:fs";
import {buildSignatureProfile as build,SIGNATURE_CATALOG} from "./signatureProfileReview.mjs";
const pairs=JSON.parse(fs.readFileSync(0,"utf8"));
let counts={n:pairs.length,w4Review:0,vo2Review:0,noScalar:0,sameViews:0,locked:0,noAutomaticTest:0,notMetabolic:0};
for(const pair of pairs){
 const subjectKey="ref-review-subject";
 const base={subjectKey,sport:"bike",origin:"existing_test_report",context:"lab",date:null,
    dependencyKey:"ref-gxt-t3",review:"accepted",provenanceReviewed:true,
    sensorReviewed:true,protocolReviewed:true,maximalityReviewed:true};
 const evidence=Object.entries(pair).map(([id,value])=>{
  const c=SIGNATURE_CATALOG.bike[id];
  return {...base,metric:id,unit:c.unit,kind:c.kind,method:c.method,value,
   key:id==="vo2peak"?"ref-gxt-vo2":"ref-gxt-w4",
   ...(id==="lactate4mmol_power"?{lactateProtocol:{concentrationMmolL:4,startPowerW:100,stepPowerW:40,stageSeconds:240,sampling:"stage_end",determination:"reported"}}:{})};
 });
 const y=build({subjectKey,sport:"bike",objective:"bike_tt",asOf:"2026-12-21",
                 requestedTargets:["vo2peak"],coverage:{},evidence});
 const w4=y.profile?.metrics.find(r=>r.id==="lactate4mmol_power");
 const vo2=y.profile?.metrics.find(r=>r.id==="vo2peak");
 if(w4?.state==="needs_review"&&w4.testingAction==="review_source")counts.w4Review++;
 if(vo2?.state==="needs_review"&&vo2.testingAction==="review_source")counts.vo2Review++;
 if([w4,vo2].every(m=>m?.displayValue===null&&m.observations.length===0))counts.noScalar++;
 if([y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile].every(v=>v===y.profile))counts.sameViews++;
 if(!y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&y.views.hierarchy.candidateRanking===null)counts.locked++;
 if([w4,vo2].every(m=>m?.testingAction==="review_source"&&!m.testingWaived&&!m.usedForPlan&&!m.usedForLimiter))counts.noAutomaticTest++;
 if(y.profile.goalFit===null&&y.profile.score===null&&y.profile.metrics.filter(m=>["lt1","lt2","mlss","critical_power","pma","ftp_reported","vlamax"].includes(m.id)).every(m=>m.displayValue===null))counts.notMetabolic++;
}
console.log(JSON.stringify(counts));
'''

def main(source):
    people,_=cohort(read_source(source))
    vals=[{"lactate4mmol_power":r[2]["w4"],"vo2peak":r[2]["vo2"]} for r in people]
    run=subprocess.run(["node","--input-type=module","-e",CODE],cwd=Path(__file__).resolve().parent,
                       input=json.dumps(vals),text=True,capture_output=True,check=True)
    stats=json.loads(run.stdout)
    if stats["n"]!=15 or any(v!=15 for v in stats.values()):
        raise Stop("REPLAY_GUARD_FAILED")
    print(json.dumps({"source_sha256":SHA,"source_date":"protocol_order_only_not_calendar",
                      "counts":stats,"candidate":False},sort_keys=True))

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path)
    try: main(p.parse_args().source)
    except Stop as e:
        print(json.dumps({"status":"blocked","reason":str(e)}));sys.exit(2)
    except Exception:
        print(json.dumps({"status":"blocked","reason":"REPLAY_INPUT_OR_EXECUTION_FAILED"}));sys.exit(3)
