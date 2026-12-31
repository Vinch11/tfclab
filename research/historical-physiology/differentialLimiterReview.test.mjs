import test from "node:test";
import assert from "node:assert/strict";
import {projectExperimentalGIndex,buildDifferentialReview} from "./differentialLimiterReview.mjs";
import {generateCases} from "./signatureCoachPresentation.mjs";

const scope={sport:"velo",objective:"im",ambition:"elite"};
// Synthetic arithmetic contract, not human lactate data and not a calibrated index.
const replay=(lo=.8,hi=.9,category="Profil très glycolytique",point=(lo+hi)/2)=>({
 researchOnly:true,scientificAdmission:false,diagnosticPermission:false,limiterPermission:false,planPermission:false,externalAiExportPermission:false,
 status:"experimental_arithmetic_only",profile:{valid:true,sport:"velo",physiologicalCategoryAdmitted:false,rangeIsCalibrated:false,scale:"native_estimator_scale",effective:point,heuristicRange:[lo,hi],category},
 comparison:{objective:"im",ambition:"elite",chronoUsed:false,referenceStatus:"historical_coaching_hypotheses_not_validated",historical:{range:{min:.25,max:.38}},canonical:{range:{min:.2,max:.34}}}
});
const lock=r=>{
 assert.equal(r.rank,null);assert.equal(r.usedForPlan,false);assert.equal(r.usedForLimiter,false);
 assert.equal(r.scientificAdmission,false);assert.equal(r.prescriptionAllowed,false);assert.equal(r.externalPayload,null);assert.equal(r.newTestRequired,false);
};
test("G-Index stays a distinct candidate, not an automatic rank; direction and two distances are retained",()=>{
 const r=projectExperimentalGIndex(replay(),scope);
 assert.equal(r.status,"provisional_directional_gap");assert.equal(r.comparison.direction,"entirely_above");assert.deepEqual(r.distance.historical,[.42,.52]);assert.deepEqual(r.distance.canonical,[.46,.56]);lock(r);
});
test("inside both references is not proof of objective fit",()=>{
 const r=projectExperimentalGIndex(replay(.26,.32,"Profil très aérobie"),scope);
 assert.equal(r.status,"within_experimental_references");assert.match(r.objectiveFit,/non validés/);lock(r);
});
test("overlap, conflicting references and missing scope remain indeterminate",()=>{
 for(const r of [projectExperimentalGIndex(replay(.33,.37,"Indéterminé"),scope),
    projectExperimentalGIndex(replay(.35,.37,"Indéterminé"),scope),
    projectExperimentalGIndex(replay(),{...scope,objective:"703"}),
    projectExperimentalGIndex(null,scope)]){assert.equal(r.status,"indeterminate");lock(r);}
});
test("reject unlocked, swapped sport, implausible envelope and forged admission",()=>{
 for(const x of [{...replay(),limiterPermission:true},{...replay(),scientificAdmission:true},
  {...replay(),profile:{...replay().profile,sport:"cap"}},
  replay(.8,2,"Indéterminé"),replay(.8,.9,"Indéterminé",.7),
  {...replay(),profile:{...replay().profile,rangeIsCalibrated:true}},
  {...replay(),profile:{...replay().profile,physiologicalCategoryAdmitted:true}}]){
   const r=projectExperimentalGIndex(x,scope);assert.equal(r.status,"indeterminate");assert.equal(r.arithmetic,undefined);lock(r);
 }
});
test("TTE, aerobic ratio and durability do not consume or replace the glycolytic candidate",()=>{
 for(const c of generateCases()){
  if(c.sport==="swim"){assert.equal(c.differential,null);continue;}
  const d=c.differential;lock(d);lock(d.gIndex);assert.equal(d.gIndex.id,"g_index");assert.equal(d.gIndex.status,"indeterminate");assert.equal(d.existingHierarchy,"unchanged");
  assert.equal(d.axes.length,5);assert.match(d.athleteText,/Ton profil/);assert.match(d.testingText,/Aucun nouveau test obligatoire/);
  const alternate=structuredClone(c.rows);
  const tte=alternate.find(r=>r.id==="tte");tte.state="observed_tte_unvalidated";tte.formatted="99 min";
  const next=buildDifferentialReview(c.sport,alternate);assert.deepEqual(next.gIndex,d.gIndex);assert.equal(next.axes[3].metrics[0].value,"99 min");
 }
});
test("preserves separate TTE lower bound, durability proxy and triathlon fatigue observation",()=>{
 const cs=generateCases(),bike=cs.find(c=>c.id==="bike-duration").differential,tri=cs.find(c=>c.id==="run-tri").differential;
 assert.equal(bike.axes[3].metrics[0].status,"Borne inférieure uniquement");assert.equal(bike.axes[4].metrics[0].status,"Proxy uniquement");
 assert.equal(tri.axes[3].metrics[0].status,"TTE observée · non validée");assert.equal(tri.axes[4].metrics[0].status,"Variation appariée · non validée");
});
test("fails if G-Index is dropped from supported profile",()=>assert.throws(()=>buildDifferentialReview("bike",[]),/must remain/));
