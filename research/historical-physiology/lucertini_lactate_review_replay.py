"""Research-only private replay: real peaks, dates not provided; aggregate guards only."""
import hashlib, json, subprocess, sys
from pathlib import Path
from openpyxl import load_workbook
from lucertini_lactate_repeat import SHA, num
p=Path(sys.argv[1])
if hashlib.sha256(p.read_bytes()).hexdigest()!=SHA: raise ValueError("unexpected source hash")
w=load_workbook(p,read_only=True,data_only=True)
rows=[r[j] for r in list(w["Baseline+PreTrial ass. (Table1)"].values)[1:] if isinstance(r[0],int) and num(r[2]) and r[2]>=18 for j in [15,16] if num(r[j])]
module=Path(__file__).with_name("signatureProfileReview.mjs").resolve().as_uri()
js="""
import fs from 'node:fs';
const {buildSignatureProfile}=await import(process.argv[1]);
const rows=JSON.parse(fs.readFileSync(0,'utf8'));
const c={rows:0,review:0,noScalar:0,noIndexOrVlamax:0,noTest:0,views:0,locked:0};
for(const [i,value] of rows.entries()){
 const subjectKey='ref-local-replay', input={sport:'bike',objective:'observation_only',subjectKey,
 asOf:'2026-12-21',evidence:[{metric:'post_sprint_lactate_peak',sport:'bike',subjectKey,unit:'mmol/L',value,
 key:'ref-local-'+i,dependencyKey:'ref-local-effort-'+i,date:null,kind:'reported',
 method:'sampled_capillary_post_sprint_peak',origin:'existing_test_report',context:'lab',review:'pending',
 provenanceReviewed:true,protocolReviewed:false,sensorReviewed:false,maximalityReviewed:false,
 sampledLactateProtocol:{durationSec:30,loadPctBodyMass:9.8,samplingIntervalSec:60,sampleSite:'fingertip',peakRule:'next_sample_not_higher'}}],
 requestedTargets:[],coverage:{}};
 const y=buildSignatureProfile(input),m=y.profile.metrics.find(x=>x.id==='post_sprint_lactate_peak');
 c.rows++;c.review+=m.testingAction==='review_source';c.noScalar+=m.displayValue===null;
 c.noIndexOrVlamax+=['g_index','vlamax','apr'].every(id=>y.profile.metrics.find(x=>x.id===id).displayValue===null);
 c.noTest+=!y.profile.metrics.some(x=>x.testingAction==='discuss_targeted_test'||x.testingWaived);
 c.views+=[y.views.compass,y.views.testing,y.views.briefLocal,y.views.hierarchy.profile].every(x=>x===y.profile);
 c.locked+=y.profile.metrics.every(x=>!x.usedForLimiter&&!x.usedForPlan)&&
 !y.scientificCandidate&&!y.prescriptionAllowed&&!y.activationAllowed&&y.externalPayload===null&&
 y.views.hierarchy.candidateRanking===null&&y.views.hierarchy.existingHierarchy==='unchanged';
}
if(rows.length!==34||Object.values(c).some(v=>v!==rows.length))process.exit(2);
console.log(JSON.stringify(c));
"""
result=subprocess.run(["node","--input-type=module","-e",js,module],input=json.dumps(rows),
 text=True,check=True,capture_output=True)
print(json.dumps(json.loads(result.stdout),sort_keys=True))
