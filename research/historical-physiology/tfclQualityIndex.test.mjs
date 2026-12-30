import {test} from "node:test";
import assert from "node:assert/strict";
import {assessTFCLQuality,describeScientificStatus} from "./tfclQualityIndex.mjs";
const row={value:.5,metric:"vlamax",sport:"running",unit:"mmol/L/s",
 sourceKind:"model_estimate",identityVerified:true,sportVerified:true,unitVerified:true,
 criteria:{provenance:"verified",sensor:"verified",protocol:"verified",recency:"verified",
 context:"verified",reproducibility:"verified"},independentComparableEvidence:true};
test("Q4 technical evidence does not establish a model's scientific accuracy",()=>{
 const r=assessTFCLQuality(row);assert.equal(r.quality,"Q4");assert.equal(r.prescriptionEligible,false);
 assert.equal(describeScientificStatus(row),"unvalidated_estimation");
});
test("single documented observation Q3; repeated but dependent not Q4",()=>{
 assert.equal(assessTFCLQuality({...row,independentComparableEvidence:false}).quality,"Q3");
 assert.equal(assessTFCLQuality({...row,criteria:{...row.criteria,reproducibility:"unknown"}}).quality,"Q3");
});
test("stale or context-limited evidence capped at Q2",()=>{
 assert.equal(assessTFCLQuality({...row,criteria:{...row.criteria,recency:"limited"}}).quality,"Q2");
});
test("contradiction, unknown provenance, wrong sport, failed sensor fail closed",()=>{
 for(const r of [{...row,contradiction:true},{...row,sportVerified:false},
 {...row,criteria:{...row.criteria,provenance:"unknown"}},{...row,criteria:{...row.criteria,sensor:"failed"}}]){
  assert.equal(assessTFCLQuality(r).quality,"Q1");
 }
});
test("missing and nonfinite values are never silently imputed",()=>{
 assert.equal(assessTFCLQuality({...row,value:null}).quality,"Q0");
 assert.equal(assessTFCLQuality({...row,value:Infinity}).quality,"Q0");
});
test("validation must match scope and version and uncertainty, independently of grade",()=>{
 const full={independentlyValidated:true,scopeMatches:true,versionMatches:true,
 individualUncertaintyCalibrated:true,reviewApproved:true};
 assert.equal(describeScientificStatus({...row,validation:full}),"validated_estimation");
 assert.equal(describeScientificStatus({...row,validation:{...full,scopeMatches:false}}),"unvalidated_estimation");
 assert.equal(describeScientificStatus({...row,sourceKind:"protocol_reference"}),"protocol_calculation");
 assert.equal(describeScientificStatus({...row,sourceKind:"proxy"}),"indirect_indicator");
});
test("an arbitrary scientific status cannot promote an estimate",()=>{
 const r=assessTFCLQuality({...row,scientificStatus:"validated_estimation"});
 assert.equal(r.scientificStatus,"unvalidated_estimation");
 assert.equal(r.prescriptionEligible,false);
});
