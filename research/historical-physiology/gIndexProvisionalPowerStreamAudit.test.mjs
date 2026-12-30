import test from "node:test";
import assert from "node:assert/strict";
import {audit} from "./gIndexProvisionalPowerStreamAudit.mjs";
const range=n=>Array.from({length:n},(_,i)=>i);
const day="2026-10-01";
function activity(user,sport,id,n,decimate){
 const calendar={id,user,sport,date_start:day,source:"fixture",duration:{unit:"s",value:n-1}};
 const time=range(n),watts=range(n).map(()=>200);
 const page=(time,watts,step,index)=>({ok:true,training:{...calendar},stream:{available:true,units:{time:"s",watts:"W"},every_nth_sample:step,...(index==null?{}:{from_index:index}),time,watts}});
 return {calendar,full:page(time.filter((_,i)=>!decimate||i%2===0),watts.filter((_,i)=>!decimate||i%2===0),decimate?2:1),pages:decimate?[page(time.slice(0,6000),watts.slice(0,6000),1,0),page(time.slice(6000),watts.slice(6000),1,6000)]:[]};
}
function input(){
 const a=activity("syntheticA","route","synthetic1",6200,true),b=activity("syntheticB","trainer","synthetic2",350,false),c=activity("syntheticB","trainer","synthetic3",500,false);
 const rec=(a,n)=>({inner_val:n,date:day,value:200,unit:"W",training_id:a.calendar.id,source:"fixture",sport_id:a.calendar.sport,cat:"ppr",record_type:"time"});
 return [{context:"route",account:"syntheticA",sport:"route",records:[15,30,60,300].map(n=>rec(a,n)),activities:[a]},{context:"trainer",account:"syntheticB",sport:"trainer",records:[rec(b,15),rec(b,30),rec(c,60),rec(c,300)],activities:[b,c]}];
}
test("whole 1Hz trace and lossless bounded paging; ties not unique",()=>{
 const i=input(),r=audit(i);
 assert.equal(r.activities,3); assert.equal(r.activityStates.complete,3);assert.equal(r.reassembledActivities,1);assert.equal(r.exactWindows,8);assert.equal(r.contextsAllP30P60P300Exact,2);assert.equal(r.byDuration[60].multipleExact,2);
 assert.equal(r.scientificAdmission,false);assert.equal(r.externalPayload,null);assert.deepEqual(audit(i),r);
});
test("overlap, missing last page, mismatch against original decimated samples",()=>{
 for(const mutate of [a=>a.pages[1].stream.from_index--,a=>a.pages.pop(),a=>a.pages[0].stream.watts[0]++]){const i=input();mutate(i[0].activities[0]);const r=audit(i);assert.equal(r.activityStates.incomplete,1);assert.equal(r.exactWindows,4);assert.equal(r.contextsAllP30P60P300Exact,1)}
});
test("missing and non-contiguous power/time not turned into exact max",()=>{
 let i=input();i[1].activities[0].full.stream.watts[15]=null; i[1].activities[1].full.stream.time[15]+=1;
 let r=audit(i);assert.equal(r.activityStates.missing_or_invalid,1);assert.equal(r.activityStates.non_contiguous,1);assert.equal(r.exactWindows,4);
});
test("duration mismatch and restriction remain unavailable",()=>{
 let i=input();i[1].activities[0].full.stream.time=i[1].activities[0].full.stream.time.map(t=>t*2);i[1].activities[1].full.training.restriction=true;
 let r=audit(i);assert.equal(r.activityStates.duration_unverified,1);assert.equal(r.activityStates.unavailable,1);assert.equal(r.exactWindows,4);
});
test("ownership mismatch or nonexistent record activity fails closed",()=>{
 let i=input();i[1].activities[0].calendar.user="other";assert.throws(()=>audit(i));
 i=input();i[1].records[0].training_id="missing";assert.throws(()=>audit(i));
});
