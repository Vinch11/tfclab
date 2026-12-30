import test from "node:test";
import assert from "node:assert/strict";
import {audit} from "./gIndexProvisionalRunDistanceAudit.mjs";
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(increments,value){
 return [0,1,2,3].map(i=>{
  const id="activity-"+i,account="subject-"+i;
  const t=[0],d=[0];
  increments.forEach((v,j)=>{t.push(j+1);d.push(d[j]+v);});
  const calendar={id,user:account,sport:"cap",date_start:"2026-10-01",source:"file",duration:{unit:"s",value:increments.length},restriction:false};
  const record={record_type:"time",cat:"par",inner_val:300,sport_id:"cap",unit:"s/km",value,date:calendar.date_start,training_id:id,source:"file",restriction:false};
  return {account,sport:"cap",record,calendar,full:{ok:true,training:clone(calendar),stream:{available:true,every_nth_sample:1,time:t,distance:d,units:{time:"s",distance:"m"}}},pages:[]};
 });
}
test("exact N+1 endpoints, unique contained maxima",()=>{
 const increments=Array.from({length:400},(_,i)=>i+1);
 const expected=1000*300/increments.slice(-300).reduce((a,b)=>a+b,0);
 const o=audit(fixture(increments,expected));
 assert.equal(o.record300Exact,4);assert.deepEqual(o.relationExact300,{contained:4});
 assert.equal(o.scientificAdmission,false);assert.equal(o.prescriptionAllowed,false);assert.equal(o.externalPayload,null);
});
test("disjoint in same activity not interpreted as independent",()=>{
 const inc=[...Array.from({length:15},()=>20),...Array(320).fill(0),...Array.from({length:315},(_,i)=>2+i/1000)];
 const all=fixture(inc,100);
 const o=audit(all);assert.deepEqual(o.relationAll,{disjoint:4});assert.equal(o.record300Exact,0);assert.equal(o.documentaryCriterionMet,false);
});
test("ties remain ambiguous even when 300s exactly matches",()=>{
 const o=audit(fixture(Array(400).fill(2),500));assert.equal(o.record300Exact,4);assert.deepEqual(o.relationExact300,{ambiguous_ties:4});
});
test("negative distance delta invalidates whole trace",()=>{
 const f=fixture(Array(400).fill(2),500);f[0].full.stream.distance[101]=f[0].full.stream.distance[100]-0.5;
 const o=audit(f);assert.equal(o.activityStates.distance_nonmonotonic,1);assert.equal(o.record300Exact,3);
});
test("duration mismatch not silently repaired",()=>{
 const f=fixture(Array(400).fill(2),500);f[0].calendar.duration.value+=2;f[0].full.training.duration.value+=2;
 const o=audit(f);assert.equal(o.activityStates.duration_unverified,1);assert.equal(o.windowsBothPositive,3);
});
