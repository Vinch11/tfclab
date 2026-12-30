"""Private actual PRE source-review replay, aggregate only."""
import argparse,json,subprocess
from pathlib import Path
from figueiredo_tlim_goal import read,EXPECTED,Stop

JS="""
import fs from 'node:fs';
import {buildSignatureShortPowerReview as build} from './signatureShortPowerReview.mjs';
import {projectCoachPreview} from './signatureCoachPreview.mjs';
const a=JSON.parse(fs.readFileSync(0,'utf8'));
const c={n:a.length,dateMissing:0,timingUnverified:0,needsReview:0,noScalar:0,sameViews:0,locked:0,visible:0};
for(const timeSec of a){
 const subjectKey='ref-review-subject';
 const goal={distanceM:5000,courseRef:'ref-study-track',setting:'outdoor_track',trackLengthM:400,distanceReviewed:true};
 // Source-level declared track and units only; no fabricated individual date or source qualification.
 const x={subjectKey,sport:'run',objective:'5k',asOf:'2026-12-21',goalRunSetting:'outdoor_track',
   goalRunCourse:goal,evidence:[],requestedTargets:[],coverage:{},runHistoryStatus:'partial',
   runPerformances:[{...goal,subjectKey,sport:'run',trace:'ref-pre-chrono',dependencyKey:'ref-pre-effort',
    origin:'existing_test_report',date:null,review:'pending',provenanceReviewed:true,protocolReviewed:false,
    completed:false,timeSec,unit:'s',timeConventionReviewed:true,timing:null,timingReviewed:false}]};
 const y=build(x),m=y.profile.metrics.find(r=>r.id==='objective_run_course_time');
 if(m.rejectedReasons.includes('source_date_missing'))c.dateMissing++;
 if(m.rejectedReasons.includes('timing_method_not_verified'))c.timingUnverified++;
 if(m.state==='needs_review'&&m.testingAction==='review_source')c.needsReview++;
 if(m.displayValue===null&&m.observations.length===0)c.noScalar++;
 if(y.views.compass===y.profile&&y.views.testing===y.profile&&y.views.briefLocal===y.profile&&y.views.hierarchy.profile===y.profile)c.sameViews++;
 if(!y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&y.profile.score===null&&y.profile.goalFit===null&&y.views.hierarchy.candidateRanking===null&&y.profile.metrics.every(r=>!r.testingWaived&&!r.usedForPlan&&!r.usedForLimiter))c.locked++;
 const p=projectCoachPreview(y).rows.find(r=>r.id==='objective_run_course_time');
 if(p.state==='needs_review'&&p.value===null&&p.reviewLabels.includes('Date de la source inconnue')&&p.reviewLabels.includes('Méthode de chronométrage non vérifiée'))c.visible++;
}
console.log(JSON.stringify(c));
"""
def main(path):
    d,_=read(path)
    p=subprocess.run(["node","--input-type=module","-e",JS],cwd=Path(__file__).resolve().parent,input=json.dumps(d[:,0].tolist()),capture_output=True,text=True,check=True)
    c=json.loads(p.stdout)
    if c["n"]!=36 or any(v!=36 for v in c.values()):raise Stop("replay_guard")
    print(json.dumps({"sha256":EXPECTED,"participants":36,"counts":c,"admission":False},sort_keys=True))
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("xlsx",type=Path)
    try: main(p.parse_args().xlsx)
    except (Stop,ValueError,OSError,subprocess.CalledProcessError) as e:
        p.exit(2,"STOP: replay input or guard failed\n")
