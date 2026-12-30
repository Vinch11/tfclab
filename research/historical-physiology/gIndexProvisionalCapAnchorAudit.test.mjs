import {test} from "node:test";
import assert from "node:assert/strict";
import {selectCapAnchor, assessCapAnchor, aggregateCapAnchors} from "./gIndexProvisionalCapAnchorAudit.mjs";
const metric=(id,key,unit)=>({id,key:{untrusted_text:key},unit:{untrusted_text:unit},value_type:"numeric",computation:null});
const catalog=data=>({ok:true,has_more:false,data});
const catalogs=(data)=>[catalog(data),catalog([]),catalog([]),catalog([])];
const response=data=>({ok:true,has_more:false,data});
const row=(item,unit,value,user="usr_fixture")=>({item,unit:{untrusted_text:unit},date_start:"2026-12-01",value,user});
const v=metric("mti_v","VMA","km/h"),hr=metric("mti_h","SEUILLACTIQUE","bpm"),pace=metric("mti_p","ALLURE SEUIL CAP","s/km");
test("actual definition types: heart-rate threshold is not a pace, and empty VMA is not absent",()=>{
 const cs=catalogs([v,hr]);assert.equal(selectCapAnchor("threshold",cs).state,"catalog_absent");
 assert.equal(assessCapAnchor("vma",selectCapAnchor("vma",cs),response([]),"usr_fixture").state,"empty");
});
test("duplicate definitions by distinct IDs and calculated metrics fail closed",()=>{
 assert.equal(selectCapAnchor("vma",catalogs([v,{...v,id:"mti_v2"}])).state,"ambiguous_definition");
 assert.equal(selectCapAnchor("vma",catalogs([{...v,computation:"computed"}])).state,"ambiguous_definition");
 const c=catalogs([v]);c[1].has_more=true;assert.equal(selectCapAnchor("vma",c).state,"unavailable");
});
test("foreign ownership, future date, conflicting latest rows, wrong unit and restrictions do not yield dated observation",()=>{
 const s=selectCapAnchor("vma",catalogs([v]));
 for(const r of [row("mti_v","km/h",16,"usr_other"),{...row("mti_v","km/h",16),date_start:"2026-12-18"},row("mti_v","m/s",16)])
  assert.equal(assessCapAnchor("vma",s,response([r]),"usr_fixture").state,"conflict");
 assert.equal(assessCapAnchor("vma",s,response([row("mti_v","km/h",16),row("mti_v","km/h",17)]),"usr_fixture").state,"conflict");
 assert.equal(assessCapAnchor("vma",s,response([{...row("mti_v","km/h",16),restriction:"device"}]),"usr_fixture").state,"restricted");
});
const examples=()=>Array.from({length:5},(_,i)=>({account:"usr_fixture"+i,catalogs:catalogs([v,pace]),responses:{vma:response([row("mti_v","km/h",16,"usr_fixture"+i)]),threshold:response([row("mti_p","s/km",260,"usr_fixture"+i)])}}));
test("dated pair alone cannot establish protocol or enter native engine",()=>{
 const a=aggregateCapAnchors(examples());assert.equal(a.datedPairs,5);assert.equal(a.strictPairs,0);assert.equal(a.pairWithoutProtocol,5);assert.equal(a.nativeCalls,0);
});
test("inversion or shared source blocks a purported explicit pair",()=>{
 const xs=examples(),x=xs[0];for(const k of ["vma","threshold"]){Object.assign(x.responses[k].data[0],{protocol:k==="vma"?"vma_test":"running_threshold_pace",sport:"run",observed_date:"2026-12-01",available_date:"2026-12-02",source:"same"});}
 assert.equal(aggregateCapAnchors(xs).strictPairs,0);
 x.responses.threshold.data[0].source="different";assert.equal(aggregateCapAnchors(xs).strictPairs,1);
 x.responses.threshold.data[0].value=200;const a=aggregateCapAnchors(xs);assert.equal(a.strictPairs,0);assert.equal(a.invertedPairs,1);
});
test("no substitute or denominator reduction",()=>{
 const xs=examples();assert.throws(()=>aggregateCapAnchors(xs.slice(0,4)));
 xs[1].account=xs[0].account;assert.throws(()=>aggregateCapAnchors(xs));
});
