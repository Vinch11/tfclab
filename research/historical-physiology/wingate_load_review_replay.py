"""Private in-process replay of 72 actual peak-power observations, aggregates only."""
import json, subprocess, sys
from pathlib import Path
from wingate_load_portability import read, LOADS

def run(path):
    data,_=read(path)
    # No actual subject identifiers/dates, no fictitious maximality/quality certificate.
    rows=[{"value":float(row[j,0]),"load":load} for row in data for j,load in enumerate(LOADS)]
    module = Path(__file__).with_name("signatureProfileReview.mjs").resolve().as_uri()
    # Dynamic import uses locally resolved module; no network or data export.
    js="""
import fs from 'node:fs';
const {buildSignatureProfile}=await import(process.argv[1]);
const rows=JSON.parse(fs.readFileSync(0,'utf8'));
const c={rows:0,review:0,noScalar:0,noApr:0,qualityReason:0,protocolReason:0,views:0,locked:0};
for(const [i,r] of rows.entries()){
 const subjectKey='ref-local-replay', input={sport:'bike',objective:'observation_only',subjectKey,
 asOf:'2026-12-21',evidence:[{metric:'mpp',sport:'bike',subjectKey,unit:'W',value:r.value,
 key:'ref-local-'+i,dependencyKey:'ref-local-effort-'+i,date:null,kind:'protocol_reference',
 method:'validated_maximal_sprint_power',origin:'existing_test_report',context:'lab',review:'pending',
 provenanceReviewed:true,protocolReviewed:false,sensorReviewed:false,maximalityReviewed:false,
 sprintProtocol:{family:'wingate_fixed_load',durationSec:30,loadPctBodyMass:r.load}}],
 requestedTargets:['mpp'],coverage:{mpp:{history:'partial',tests:'partial'}}};
 const y=buildSignatureProfile(input),m=y.profile.metrics.find(x=>x.id==='mpp'),a=y.profile.metrics.find(x=>x.id==='apr');
 c.rows++;c.review+=m.testingAction==='review_source';c.noScalar+=m.displayValue===null;
 c.noApr+=a.displayValue===null;c.qualityReason+=m.sprintProtocolStatuses.includes('trial_quality_not_documented');
 c.protocolReason+=m.sprintProtocolStatuses.includes('protocol_not_documented');
 c.views+=[y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile].every(x=>x===y.profile);
 c.locked+=y.profile.metrics.every(x=>!x.testingWaived&&!x.usedForLimiter&&!x.usedForPlan)&&
 !y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&
 y.views.hierarchy.candidateRanking===null&&y.views.hierarchy.existingHierarchy==='unchanged';
}
if(Object.values(c).some(v=>v!==rows.length))process.exit(2);
console.log(JSON.stringify(c));
"""
    result=subprocess.run(["node","--input-type=module","-e",js,module],input=json.dumps(rows),
      text=True,check=True,capture_output=True)
    return json.loads(result.stdout)
if __name__=="__main__":
    try: print(json.dumps(run(sys.argv[1]),sort_keys=True))
    except (ValueError,TypeError,KeyError,subprocess.CalledProcessError) as e:
        print("STOP: source or replay rejected",file=sys.stderr);sys.exit(2)
