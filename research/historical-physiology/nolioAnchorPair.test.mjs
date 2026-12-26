import test from "node:test";
import assert from "node:assert/strict";
import {assessHistoricalMetric} from "./nolioAnchorPair.mjs";

const metric = {id:"m",key:"FTP",unit:"W",value_type:"numeric"};
const cat = {data:[metric],has_more:false};
const row = {item:"m",user:"a",unit:"W",date_start:"2026-12-17",value:250};
const assess = (rows,c=cat) => assessHistoricalMetric("FTP",c,{data:rows,has_more:false},"a");
test("separates unavailable, absent and empty",()=>{
  assert.equal(assess([],null),"unavailable");
  assert.equal(assess([],{data:[],has_more:false}),"catalog_absent");
  assert.equal(assess([]),"empty");
  assert.equal(assessHistoricalMetric("FTP",cat,{data:[row],has_more:true},"a"),"unavailable");
});
test("rejects foreign, undated and incompatible observations",()=>{
  for (const patch of [{date_start:"2026-12-18"},{date_start:"2026-11-31"},
      {unit:"W/kg"},{user:"other"},{item:"other"},{value:0}])
    assert.equal(assess([{...row,...patch}]),"ambiguous");
  assert.equal(assess([row],{data:[metric,metric],has_more:false}),"ambiguous");
});
test("newest day is unambiguous or blocked irrespective of order",()=>{
  assert.equal(assess([row,{...row,value:251}]),"conflict");
  assert.equal(assess([row,{...row,date_start:"2026-10-01",value:251}]),"dated");
  assert.equal(assess([row,row]),"dated");
});
