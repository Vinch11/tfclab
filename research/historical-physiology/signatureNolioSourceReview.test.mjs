import test from "node:test";
import assert from "node:assert/strict";
import {buildNolioSourceReview as build} from "./signatureNolioSourceReview.mjs";
const subjectKey="ref-dummy",account="usr_dummy";
function src(sport,context,state="sourced"){
 const spec={sportsRead:true,count:1,sport:"spt_"+context,available:true,category:sport==="run"?"par":"ppr"};
 const row={date:"2026-11-01",inner_val:1200,record_type:"time",cat:spec.category,sport_id:spec.sport,
 unit:sport==="run"?"s/km":"W",value:250,training_id:"trn_"+context};
 const activity={id:row.training_id,user:account,sport:spec.sport,date_start:row.date};
 const response={data:[row],has_more:false};
 if(state==="empty")response.data=[];
 if(state==="sport_absent")spec.count=0;
 if(state==="unavailable")spec.sportsRead=false;
 if(state==="conflict")activity.user="usr_other";
 if(state==="incomplete")row.inner_val=600;
 return {context,spec,response,activity,scopeReviewed:true,traceKey:"ref-trace-"+context,dependencyKey:"ref-effort-"+context};
}
const input=(sport,sources)=>({sport,subjectKey,account,sources});
const metric=y=>y.profile.metrics.find(x=>x.id.startsWith("record_"));
const lock=y=>{
 assert.equal(y.scientificCandidate,false);assert.equal(y.prescriptionAllowed,false);
 assert.equal(y.externalPayload,null);assert.equal(y.activationAllowed,false);
 if(y.profile){assert.equal(y.profile.objective,"observation_only");assert.equal(y.profile.goalFit,null);
 assert.equal(y.views.hierarchy.candidateRanking,null);assert.equal(y.views.hierarchy.existingHierarchy,"unchanged");
 for(const v of Object.values(y.views).slice(0,3))assert.equal(v,y.profile);
 assert.equal(y.views.hierarchy.profile,y.profile);
 for(const m of y.profile.metrics){assert.equal(m.testingWaived,false);assert.equal(m.usedForPlan,false);
 assert.equal(m.usedForLimiter,false);assert.notEqual(m.testingAction,"discuss_targeted_test");
 if(!m.id.startsWith("record_"))assert.equal(m.displayValue,null);}}
};
for(const [state,action] of [["sourced","describe_existing_observation"],["empty","retrieve_existing_activity"],
 ["sport_absent","retrieve_existing_activity"],["unavailable","verify_access"],["conflict","review_source"],["incomplete","review_source"]]){
 test("run "+state,()=>{
 const y=build(input("run",[src("run","route",state)]));const m=metric(y);
 assert.equal(m.sourceSearch[0].action,action);assert.equal(m.observations.length,state==="sourced"?1:0);
 assert.notEqual(m.coverage.history,"complete");lock(y);
 if(state==="sourced"){assert.equal(m.observations[0].maximalityStatus,"not_verified");assert.equal(m.observations[0].sensorStatus,"not_verified");}
 });
}
test("two contexts preserve both without selecting",()=>{
 const y=build(input("bike",[src("bike","route"),src("bike","trainer")]));const m=metric(y);
 assert.equal(m.observations.length,2);assert.equal(m.displayValue,null);assert.equal(m.sourceSearch.length,2);lock(y);
});
test("one context still visible while other unavailable",()=>{
 const y=build(input("bike",[src("bike","route"),src("bike","trainer","unavailable")]));const m=metric(y);
 assert.equal(m.observations.length,1);assert.equal(m.sourceSearch[1].action,"verify_access");lock(y);
});
test("duplicate context, unsupported scope, duplicate trace are blocked",()=>{
 const a=src("bike","route"),b=src("bike","trainer");b.traceKey=a.traceKey;
 for(const x of [input("bike",[a,a]),input("swim",[]),input("bike",[a,b])]){const y=build(x);assert.equal(y.profile,null);lock(y);}
});
test("no passthrough of raw identifiers or extras",()=>{
 const a=src("run","route");a.name="private name";
 const y=build(input("run",[a]));const s=JSON.stringify(y);
 assert.equal(s.includes("usr_dummy"),false);assert.equal(s.includes("trn_route"),false);assert.equal(s.includes("private name"),false);lock(y);
});
