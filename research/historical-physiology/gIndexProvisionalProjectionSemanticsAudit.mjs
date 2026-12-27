/** Research-only renderer regression test, synthetic inputs solely for safety. */
import assert from "node:assert/strict";
import {projectGIndexHistoryReview} from "./signatureCoachPresentation.mjs";

const safe={profile:"indeterminate",goalFit:null,rank:null,scientificAdmission:false,prescriptionAllowed:false,externalPayload:null};
const makeContext=(context,values=[])=>{
 const run=context==="run_route", durations=run?[15,300]:[15,30,60,300];
 return {...safe,context,sport:run?"run":"bike",testingWaived:false,
 comparison:values.length?"mechanical_comparison_available":"missing_comparable_observations",
 dependency:values.length?"distinct_activities_not_independent_proof":null,
 cells:durations.map(n=>{const v=values.find(x=>x[0]===n);return {durationSec:n,state:v?"sourced_observation_only":"empty",
 observation:v?{durationSec:n,value:v[1],unit:"W",date:"2026-10-01",origin:"nolio_history",source:"synthetic",context:"route",
  activityRef:n===15?"activity-1":"activity-2",sensorStatus:"not_verified",maximalityStatus:"not_verified"}:null};})};
};
const input={...safe,score:null,contexts:[makeContext("bike_route",[[15,600],[300,250]]),makeContext("bike_trainer"),makeContext("run_route")]};
const fields=[
 {relation:"at_least",reference:{value:250,unit:"W"}},
 {relation:"cardiac_decoupling_proxy_not_durability",load:{minutes:60}},
 {relation:"paired_change_not_a_score",fresh:{value:600,unit:"W"},fatigued:{value:500,unit:"W"},load:{minutes:60}},
 {interpretation:"mechanical_ratio_not_fractional_vo2",numerator:{value:600,unit:"W"},denominator:{value:250,unit:"W"}},
 {course:{distanceM:200,setting:"outdoor_track"},timing:"manual"},
 {sampledLactateProtocol:{durationSec:15,samplingIntervalSec:60}},
 {sprintProtocol:{durationSec:15,peakWindowSec:1,family:"isokinetic",cadenceRpm:130,start:"rolling"}}
];
fields.push(Object.assign({},...fields));
const baseline=projectGIndexHistoryReview(input);
const row=baseline.rows[0];
assert.equal(baseline.profile,"Indéterminé");assert.equal(baseline.manualReviewOnly,true);assert.equal(baseline.prescriptionAllowed,false);assert.equal(baseline.externalPayload,null);
assert.equal(row.cells[0].state,"sourced_observation_only");assert.equal(row.cells[3].state,"sourced_observation_only");
assert.match(row.cells[0].observation,/15 s : 600 W/);assert.match(row.cells[3].observation,/300 s : 250 W/);
let changed=0,rejected=0,unchanged=0;
for(const extra of fields){
 const contaminated=structuredClone(input);
 Object.assign(contaminated.contexts[0].cells[0].observation,extra);
 let out;
 try {out=projectGIndexHistoryReview(contaminated)} catch{rejected++;continue}
 if(JSON.stringify(out)!==JSON.stringify(baseline))changed++;else unchanged++;
}
const contextReminder=/segment exact/i.test(row.review)&&/maximalité/i.test(row.review)&&/capteur/i.test(row.review)&&/ancre aérobie indépendante/i.test(row.review)&&/indéterminée/i.test(row.review);
const result={families:fields.length,changed,rejected,unchanged,recordsRetained:2,contextReminder,scientificAdmission:false};
if(process.argv.includes("--enforce")){assert.equal(changed,0);assert.equal(unchanged+rejected,8);assert.ok(contextReminder)}
process.stdout.write(JSON.stringify(result)+"\n");
