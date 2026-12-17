import {test} from "node:test";
import assert from "node:assert/strict";
import {admitVLamaxReference,checkIndependentPartitions} from "./referenceAdmission.mjs";
const row = {origin:"published_individual",scope:"individual",metric:"blood_lactate_accumulation_rate",
  unit:"mmol/L/s",sport:"running",datasetKey:"dataset-demo",subjectKey:"subject-A",
  sessionKey:"test-1",protocolKey:"100m-photoelectric",sourceLocator:"supplement",
  recordLocator:"row-demo",reviewerKey:"research-reviewer",sourceReviewed:true,
  doi:"10.1234/fictional-test",peakMethod:"fitted_curve",alacticMethod:"interpolation",
  deviceProtocol:"laboratory sprint field protocol",preLactate:1,peakLactate:8,
  durationSec:12,alacticSec:2,value:0.7,reportedDecimals:2};
test("admissible research reference is not direct flux or prescription",()=>{
  const r=admitVLamaxReference(row);assert.ok(r.admitted);assert.equal(r.labelType,"protocol_reference_calculation");
  assert.equal(r.prescriptionEligible,false);
});
test("synthetic, AI, wearable and aggregate labels rejected despite plausible numbers",()=>{
  for(const origin of ["synthetic","ai_extracted","wearable_estimate","unverified_internal","model_output",
    "published_aggregate"]){assert.equal(admitVLamaxReference({...row,origin}).admitted,false);}
  assert.equal(admitVLamaxReference({...row,scope:"aggregate"}).admitted,false);
});
test("units, protocol, provenance, finite values and rounded formula required",()=>{
  for(const override of [{unit:"mmol/L"},{sourceReviewed:false},{recordLocator:""},{doi:"unknown"},
    {peakLactate:Infinity},{alacticSec:12},{value:.9},{deviceProtocol:""}]){
    assert.equal(admitVLamaxReference({...row,...override}).admitted,false);
  }
});
test("same athlete, different sessions across partitions is leakage",()=>{
  const r={subjectKey:"athlete-X",sessionKey:"a",identityReviewed:true,partition:"calibration"};
  assert.equal(checkIndependentPartitions([r,{...r,sessionKey:"b",partition:"validation"}]).independent,false);
  assert.equal(checkIndependentPartitions([r,{...r,subjectKey:"athlete-Y",sessionKey:"b",partition:"validation"}]).independent,true);
});
test("unreviewed cross-study identity and duplicate session rejected",()=>{
  const r={subjectKey:"athlete-X",sessionKey:"a",identityReviewed:true,partition:"calibration"};
  const v={...r,subjectKey:"athlete-Y",partition:"validation"};
  assert.equal(checkIndependentPartitions([r,{...v,identityReviewed:false}]).independent,false);
  assert.equal(checkIndependentPartitions([r,r,v]).independent,false);
});
