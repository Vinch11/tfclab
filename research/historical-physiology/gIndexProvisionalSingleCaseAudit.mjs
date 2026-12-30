/** Synthetic technical equivalence only; no human input. Run with Node. */
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {reviewGIndexHistory,reviewGIndexHistoryCase,HISTORY_REVIEW_CONFIG} from "./gIndexProvisionalHistoryReview.mjs";
import {projectGIndexHistoryReview} from "./signatureCoachPresentation.mjs";
const clone=structuredClone;
const make=i=>({subject:"usr_fixture_"+i,contexts:Object.entries(HISTORY_REVIEW_CONFIG).map(([context,d])=>({
 context,sport:"spt_fixture_"+context,scope:"ready",catalogWindows:d.windows,
 response:{ok:true,has_more:false,data:[]},calendars:{},details:{}
}))});
const day="2026-10-01";
function add(x,k,n,id,value=600){
 const c=x.contexts[k],d=HISTORY_REVIEW_CONFIG[c.context],training_id="trn_fixture_"+id;
 const record={record_type:"time",cat:d.cat,inner_val:n,sport_id:c.sport,unit:d.unit,value,date:day,training_id,source:"synthetic"};
 const activity={id:training_id,user:x.subject,sport:c.sport,date_start:day,source:"synthetic",duration:{value:600,unit:"s"}};
 c.response.data.push(record);c.calendars[day]??={ok:true,complete:true,matches:[]};
 if(!c.calendars[day].matches.some(a=>a.id===training_id))c.calendars[day].matches.push(activity);
 c.details[training_id]={ok:true,restricted:false,detail:clone(activity)};
 return training_id;
}
const sample=Array.from({length:5},(_,i)=>make(i));
add(sample[0],0,15,"a",600);add(sample[0],0,300,"b",300);
const restricted=add(sample[2],0,15,"c");sample[2].contexts[0].details[restricted].detail.restriction=true;
const wrong=add(sample[3],0,15,"d");sample[3].contexts[0].details[wrong].detail.user=sample[1].subject;
add(sample[4],0,15,"e");add(sample[4],1,15,"e");
const cohort=reviewGIndexHistory(sample), expected=[["sourced_observation_only","sourced_observation_only"],["empty"],["unavailable"],["conflict"],["conflict","conflict"]];
const runner=fileURLToPath(new URL("./gIndexProvisionalHistoryAudit.mjs",import.meta.url));
const call=(obj,args=[],script=runner)=>spawnSync(process.execPath,[script,...args],{input:JSON.stringify(obj),encoding:"utf8"});
let equivalent=0,cliEquivalent=0,expectedStates=0,locked=0;
for(let i=0;i<5;i++){
 const review=reviewGIndexHistoryCase(sample[i]),projection=projectGIndexHistoryReview(review);
 assert.deepEqual(review,cohort[i]);assert.deepEqual(projection,projectGIndexHistoryReview(cohort[i]));equivalent++;
 const actual=i===0?[review.contexts[0].cells[0].state,review.contexts[0].cells[3].state]:i===4?[review.contexts[0].cells[0].state,review.contexts[1].cells[0].state]:[review.contexts[0].cells[0].state];
 assert.deepEqual(actual,expected[i]);expectedStates++;
 for(const c of review.contexts)for(const a of c.cells)if(a.state!=="sourced_observation_only")assert.equal(a.observation,null);
 const p=call(sample[i],["--manual-case"]);assert.equal(p.status,0,p.stderr);assert.deepEqual(JSON.parse(p.stdout),projection);cliEquivalent++;
 assert.equal(projection.profile,"Indéterminé");assert.equal(projection.objectiveFit,"Non évaluée");assert.equal(projection.manualReviewOnly,true);
 assert.equal(projection.prescriptionAllowed,false);assert.equal(projection.externalPayload,null);assert.ok(!/trn_|usr_|spt_/.test(p.stdout));
 assert.equal(review.rank,null);assert.equal(review.score,null);assert.equal(review.scientificAdmission,false);locked++;
}
let rejected=0;
const badSubject=clone(sample[0]);badSubject.subject="not-a-subject";
const missing=clone(sample[0]);missing.contexts.pop();
const duplicate=clone(sample[0]);duplicate.contexts[1]=duplicate.contexts[0];
const unknown=clone(sample[0]);unknown.contexts[0].context="new_sport";
for(const bad of [[sample[0]],badSubject,missing,duplicate,unknown]){
 assert.throws(()=>reviewGIndexHistoryCase(bad));assert.notEqual(call(bad,["--manual-case"]).status,0);rejected++;
}
assert.throws(()=>reviewGIndexHistory([sample[0]]));assert.throws(()=>reviewGIndexHistory([sample[0],...sample.slice(1,4),sample[0]]));
assert.notEqual(call(sample[0],["--other"]).status,0);assert.notEqual(call(sample[0]).status,0);
const shared=clone(sample);add(shared[1],0,15,"a");
const conflict=reviewGIndexHistory(shared);assert.equal(conflict[0].contexts[0].cells[0].state,"conflict");assert.equal(conflict[1].contexts[0].cells[0].state,"conflict");
const agg=call(sample);assert.equal(agg.status,0,agg.stderr);assert.ok(!/trn_|usr_|spt_|2026-10-01/.test(agg.stdout));assert.equal(JSON.parse(agg.stdout).subjects,5);
let frozenOriginal=null;
if(process.argv[2]==="--original"){
 const original=await import("./gIndexProvisionalHistoryReview.original.mjs");
 assert.deepEqual(cohort,original.reviewGIndexHistory(sample));
 const old=call(sample,[],fileURLToPath(new URL("./gIndexProvisionalHistoryAudit.original.mjs",import.meta.url)));
 assert.equal(old.status,0,old.stderr);assert.equal(agg.stdout,old.stdout);frozenOriginal=true;
}
console.log(JSON.stringify({syntheticOnly:true,equivalent,cliEquivalent,expectedStates,locked,rejected,oldSampleConstraint:true,unknownArgumentRejected:true,crossSubjectGuard:true,defaultAggregateOnly:true,frozenOriginal},null,2));
