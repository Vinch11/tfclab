import {test} from "node:test";
import assert from "node:assert/strict";
import {auditRunTemplates} from "./gIndexExistingRunTemplateAudit.mjs";
const step=(intensity,key,value,unit,comment="")=>({kind:"step",intensity,[key]:{value,unit},comment});
const model=()=>({idMatch:true,nameMatch:true,sportMatch:true,scope:"perso",group:"J2 CS",name:"J2 CS example",description:"après les sprints",summary:"",workout:[
 {kind:"repeat",times:2,steps:[step("work","distance",100,"m"),step("rest","duration",15,"s")]},
 step("max_effort","distance",1,"km")
]});
test("distance maxima are not the VMA, threshold or 15s sprint",()=>{
 const r=auditRunTemplates([model()]),g=r.groups["J2 CS"];
 assert.equal(g.counts.expandedSteps,5);assert.equal(g.counts.maximalDistance,1);assert.equal(g.counts.exact15sMax,0);
 assert.equal(g.coverage.vma.C,1);assert.equal(g.coverage.threshold.B,1);assert.equal(g.coverage.sprint15.B,1);
 assert.equal(r.completeNativePacketsDemonstrated,0);assert.equal(r.numericAdjudication,null);assert.equal(r.diagnosticAllowed,false);
});
test("CS Express has no sprint unless its own definition supports it",()=>{
 const r=auditRunTemplates([{...model(),group:"CS Express",name:"CS Express example",description:""}]);assert.equal(r.groups["CS Express"].coverage.sprint15.C,1);
});
test("positive markers and exact durations require review, never automatic A",()=>{
 const r=model();r.description="Test VMA; allure seuil";r.workout.push(step("max_effort","duration",15,"s"),step("max_effort","duration",360,"s"));
 const g=auditRunTemplates([r]).groups["J2 CS"];assert.equal(g.counts.exact15sMax,1);assert.equal(g.counts.exact360sMax,1);
 for(const k of ["vma","threshold","sprint15"]){assert.equal(g.coverage[k].review_required,1);assert.equal(g.coverage[k].A,0);}
});
test("unknown structure cannot become a negative adjudication",()=>{
 const r=model();r.workout.push({kind:"step",intensity:"max_effort"});const g=auditRunTemplates([r]).groups["J2 CS"];
 assert.equal(g.counts.unknownNodes,1);for(const k of ["vma","threshold","sprint15"])assert.equal(g.coverage[k].review_required,1);
});
test("identity, ownership and title family fail closed",()=>{
 for(const patch of [{idMatch:false},{sportMatch:false},{nameMatch:false},{scope:"team"},{name:"Tempo CS"}])assert.throws(()=>auditRunTemplates([{...model(),...patch}]));
 assert.throws(()=>auditRunTemplates([]));
});
test("malformed repeated nodes rejected",()=>{const r=model();r.workout[0].times=0;assert.throws(()=>auditRunTemplates([r]));});
