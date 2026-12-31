import { readNativeGIndex, type NativeSnapshot } from "../../src/lib/beta/nativeGIndex";
const ctx={goal:"703",ambition:"competitor",today:"2026-12-30"};
type Row = {label:string,p30s_w:number,p60s_w:number,pmax_5s:number};
const profiles:Row[]=[{label:"A",p30s_w:550,p60s_w:420,pmax_5s:850},{label:"B",p30s_w:655,p60s_w:460,pmax_5s:950},{label:"C",p30s_w:760,p60s_w:500,pmax_5s:1050}];
const make=(p:Row,partial=false):NativeSnapshot=>({source:"bike_track_day",date:"2026-12-20",ftp:270,map5min_w:310,p30s_w:p.p30s_w,p60s_w:partial?null:p.p60s_w,pmax_5s:p.pmax_5s,field_sources:{ftp:{source:"cp_test"},pmax_5s:{source:"bike_track_day",durationSec:5}}});
const factors=(pct:number)=>[1-pct,1,1+pct];
const keys=["ftp","map5min_w","p30s_w","p60s_w","pmax_5s"] as const;
const stress=(snapshot:NativeSnapshot,pct:number,shortOnly=false)=>{
 const fields=keys.filter(k=>snapshot[k]!=null && (!shortOnly || (k!=="ftp" && k!=="map5min_w")));let samples:ReturnType<typeof readNativeGIndex>[]=[];
 const walk=(s:NativeSnapshot,i:number)=>{if(i===fields.length){samples.push(readNativeGIndex(s,"bike",ctx));return;}const k=fields[i];for(const m of factors(pct))walk({...s,[k]:Math.round((s[k] as number)*m)},i+1)};
 walk(snapshot,0);
 const count=(key:"status"|"relation")=>Object.fromEntries([...new Set(samples.map(s=>key==="status"?s.status:s.comparison.relation))].map(k=>[k,samples.filter(s=>(key==="status"?s.status:s.comparison.relation)===k).length]));
 const interpretable=samples.filter(s=>s.status==="rejeu_strict"||s.status==="exploratoire"), allValues=samples.flatMap(s=>s.value==null?[]:[s.value]);
 const summary=(r:typeof samples)=>({n:r.length,points:r.length?[Math.min(...r.map(x=>x.value!)),Math.max(...r.map(x=>x.value!))]:null,envelope:r.length?[Math.min(...r.map(x=>x.envelope!.low)),Math.max(...r.map(x=>x.envelope!.high))]:null});
 return {n:samples.length,states:count("status"),relations:count("relation"),eligible:summary(interpretable),pointAll:allValues.length?[Math.min(...allValues),Math.max(...allValues)]:null};
};
const results=[];
for(const partial of [false,true])for(const p of profiles){const s=make(p,partial);const g=readNativeGIndex(s,"bike",ctx);results.push({label:p.label,partial,baseline:{value:g.value,env:g.envelope,status:g.status,relation:g.comparison.relation},noise3:stress(s,.03),noise5:stress(s,.05),shortNoise3:stress(s,.03,true)})}
const runBase:NativeSnapshot={source:"track_day",date:"2026-12-20",vma:17,pace_threshold_sec_per_km:250,field_sources:{vma:{source:"vma_test"},pace_threshold_sec_per_km:{source:"test_20min"}}};
const runDistances=[90,95,100,105,110,115,120,125,130,135,139,139.99,140,145,150];
const run=runDistances.map(sprint_15s_distance=>{const g=readNativeGIndex({...runBase,sprint_15s_distance},"run",{...ctx,goal:"Semi"});return {distance:sprint_15s_distance,value:g.value,env:g.envelope,status:g.status}});
const coverage=profiles.flatMap(p=>[true,false].flatMap(p60=>[true,false].map(p5s=>{
 const s=make(p,!p60);if(!p5s)s.pmax_5s=null;
 const g=readNativeGIndex(s,"bike",ctx);return {label:p.label,p60,p5s,value:g.value,env:g.envelope,status:g.status,relation:g.comparison.relation};
})));
console.log(JSON.stringify({scenarios:results,run,coverage},null,2));
