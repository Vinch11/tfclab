import assert from "node:assert/strict";
import test from "node:test";
import {projectCyclingRecords} from "./nolioFourPower.mjs";

const r={inner_val:30, value:200, unit:"W", cat:"ppr", record_type:"time", date:"2026-10-12",
  sport_id:"test-road", training_id:"trn_synthetic"};
const a={user:"fixture", sport:r.sport_id, id:r.training_id, date_start:r.date};
const project=(rows,activity=a)=>projectCyclingRecords({has_more:false,data:rows},
  new Map([[r.training_id,activity]]),"fixture",r.sport_id);
test("correctly dated and linked power is descriptive",()=>{
  assert.equal(project([r]).observations.length,1);
  assert.deepEqual(project([r]).missing,[60,300,1200]);
  assert.equal(project([]).state,"empty");
});
test("restricted, duplicated or mismatched records never supply an anchor",()=>{
  assert.equal(project([r],{...a,restriction:"withheld"}).observations.length,0);
  assert.equal(project([r],{...a,user:"other"}).state,"verify_source");
  assert.equal(project([r,r]).observations.length,0);
  for (const change of [{date:"2026-12-19"},{value:-1},{unit:"W/kg"},{sport_id:"run"}])
    assert.equal(project([{...r,...change}]).observations.length,0);
  assert.equal(projectCyclingRecords(null,new Map(),"fixture","road").state,"unavailable");
});