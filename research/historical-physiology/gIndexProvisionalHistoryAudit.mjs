/** Local-only aggregate audit (default), or explicit --manual-case for confidential local review. Reads the minimized authorized sample via stdin.
 * Default does not print individual records, IDs, dates, source labels or projections.
 */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {reviewGIndexHistory,reviewGIndexHistoryCase,reviewCurrentGIndexHistoryCase,aggregateGIndexHistory} from "./gIndexProvisionalHistoryReview.mjs";
import {projectGIndexHistoryReview} from "./signatureCoachPresentation.mjs";
const args=process.argv.slice(2);
if(args.length&&!(args.length===1&&["--manual-case","--current-manual-case"].includes(args[0])))throw Error("Unknown arguments");
const input=JSON.parse(readFileSync(0,"utf8"));
if(args.length){
 const p=projectGIndexHistoryReview(args[0]==="--current-manual-case"?reviewCurrentGIndexHistoryCase(input):reviewGIndexHistoryCase(input));
 // Defensive output boundary; no raw identifiers, no prescription, no external payload.
 assert.ok(!/trn_|usr_|spt_/.test(JSON.stringify(p)));
 assert.equal(p.manualReviewOnly,true);assert.equal(p.externalPayload,null);assert.equal(p.prescriptionAllowed,false);
 console.log(JSON.stringify(p,null,2));
}else{
const result=reviewGIndexHistory(input), projections=result.map(projectGIndexHistoryReview);
const second=reviewGIndexHistory(input);
assert.deepEqual(result,second);assert.deepEqual(projections,second.map(projectGIndexHistoryReview));
let exact=0,unavailableValue=0,missingCandidate=0;
for(let i=0;i<result.length;i++)for(let j=0;j<result[i].contexts.length;j++){
 const c=result[i].contexts[j],raw=input[i].contexts[j],p=projections[i].rows[j];
 assert.equal(c.context,raw.context);
 for(let k=0;k<c.cells.length;k++){
  const a=c.cells[k],b=p.cells[k];
  assert.equal(a.durationSec,b.durationSec);
  assert.equal(a.state,b.state);
  if(a.observation){
   const rec=raw.response.data.filter(x=>x.inner_val===a.durationSec);
   assert.equal(rec.length,1);
   const [r]=rec;
   for(const field of ["value","unit","date","source"])assert.equal(a.observation[field],r[field]);
   assert.equal(a.observation.context,c.context==="bike_trainer"?"trainer":"route");
   assert.equal(a.observation.sensorStatus,"not_verified");assert.equal(a.observation.maximalityStatus,"not_verified");
   assert.equal(typeof b.observation,"string");assert.ok(b.observation.includes(r.date));assert.ok(b.observation.includes(r.unit));
   exact++;
  }else{
   if(b.observation!==null)unavailableValue++;
   if(raw.response?.data?.some(r=>r.inner_val===a.durationSec))missingCandidate++;
  }
 }
}
assert.equal(unavailableValue,0);
for(const [i,p] of projections.entries()){
 assert.equal(p.profile,"Indéterminé");assert.equal(p.objectiveFit,"Non évaluée");assert.equal(p.manualReviewOnly,true);
 assert.equal(p.prescriptionAllowed,false);assert.equal(p.externalPayload,null);
 const s=JSON.stringify(p);assert.ok(!s.includes(input[i].subject));assert.ok(!/trn_|usr_|spt_/.test(s));
}
let adversarial={restriction:null,crossSubject:null,projectionUnlock:null,dependencyForgery:null};
outer:for(let i=0;i<result.length;i++)for(let j=0;j<result[i].contexts.length;j++){
 const c=result[i].contexts[j],a=c.cells.find(x=>x.observation);if(!a)continue;
 const r=input[i].contexts[j].response.data.find(x=>x.inner_val===a.durationSec);
 const clone=structuredClone(input);
 clone[i].contexts[j].details[r.training_id].detail.restriction=true;
 const denied=reviewGIndexHistory(clone)[i].contexts[j].cells.find(z=>z.durationSec===a.durationSec);
 assert.equal(denied.state,"unavailable");assert.equal(denied.observation,null);adversarial.restriction=true;
 const clone2=structuredClone(input);clone2[i].contexts[j].details[r.training_id].detail.user=input[(i+1)%input.length].subject;
 const cross=reviewGIndexHistory(clone2)[i].contexts[j].cells.find(z=>z.durationSec===a.durationSec);
 assert.equal(cross.state,"conflict");assert.equal(cross.observation,null);adversarial.crossSubject=true;
 const unlocked=structuredClone(result[i]);unlocked.prescriptionAllowed=true;
 assert.throws(()=>projectGIndexHistoryReview(unlocked));adversarial.projectionUnlock=true;
 const badDep=structuredClone(result[i]);const pr=badDep.contexts[j];pr.dependency=pr.dependency===null?"at_least_one_shared_activity":null;
 assert.throws(()=>projectGIndexHistoryReview(badDep));adversarial.dependencyForgery=true;
 break outer;
}
console.log(JSON.stringify({version:"g-index-provisional-history-v1",...aggregateGIndexHistory(result),
 exactObservations:exact,valuesForUnsourcedCells:unavailableValue,returnedCandidatesNotLinked:missingCandidate,
 allManualOnly:projections.every(p=>p.manualReviewOnly&&p.externalPayload===null&&!p.prescriptionAllowed),
 reproducible:true,adversarial},null,2));

}
