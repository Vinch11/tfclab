// Research-only comparison to the native historical (unvalidated) target table.
// No match to ambition is claimed. No decision or UI export.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const dir=resolve(process.argv[2]??".");
const pinned={"vlamaxV2Engine.ts":"4262694b16929c8d758c4be0e8a7aca37762a5b7","vlamaxTargets.ts":"12004f17098bf8187d3e90c1c39cbe3d7f03a4c3","physiologicalTargets.ts":"d2efff28ffa293ddd9e13b270b7065d14d9c124b"};
let wrapper="";
for(const [f,sha] of Object.entries(pinned)){
 const b=await readFile(resolve(dir,f));
 assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha);
 if(f==="physiologicalTargets.ts")wrapper=b.toString("utf8");
}
// Exact wrapper source inspection: the only ambition token in the function
// is the unused formal argument. No inferred ambition adjustments.
const fn=wrapper.match(/export function getVLamaxRange\([^]*?\n\}/)?.[0];
assert.ok(fn);
assert.equal((fn.match(/ambition/gi)||[]).length,2); // _ambition and its AmbitionLevel type
assert.ok(fn.includes("_getVlamaxTargetCanonical(objectif, discipline)"));
const {getVlamaxTarget}=await import(pathToFileURL(resolve(dir,"vlamaxTargets.ts")).href);
const {computeVLamaxV2,PHYSIOLOGICAL_BOUNDS}=await import(pathToFileURL(resolve(dir,"vlamaxV2Engine.ts")).href);
const contexts=[["cap","5k"],["cap","semi"],["cap","marathon"],["cap","703"],["cap","im"],["velo","703"],["velo","im"]];
const allowed=new Set(contexts.map(([s,k])=>s+":"+k));
const cents=x=>Math.round(x*100);
const dist=(v,a,b)=>v<a?v-a:v>b?v-b:0;
function compare(s,k,r){
 const ind={verdict:"indeterminate",ambitionCalibrated:false,coachingPermission:false};
 if(!allowed.has(s+":"+k)||!r||r.sport!==s||r.source!=="estimation"||r.isLocked!==false||r.variationWarning!==false)
  return {...ind,reason:"inadmissible_context_or_source"};
 const v=r.effective,l=r.range?.low,h=r.range?.high;
 const bounds=PHYSIOLOGICAL_BOUNDS[s];
 if(![v,l,h].every(Number.isFinite)||l<bounds.min||h>bounds.max||l>v||v>h)
  return {...ind,reason:"invalid_range"};
 const t=getVlamaxTarget(k,s==="cap"?"run":"bike"),a=cents(t.min),b=cents(t.max);
 const [p,lo,hi]=[v,l,h].map(cents);
 const point=dist(p,a,b),dl=dist(lo,a,b),dh=dist(hi,a,b);
 assert.ok(dl<=point&&point<=dh);
 const verdict=hi<a?"below":lo>b?"above":lo>=a&&hi<=b?"inside":"ambivalent";
 const pc=point<0?"below":point>0?"above":"inside";
 assert.ok(verdict==="ambivalent"||verdict===pc);
 return {...ind,verdict,pointOnly:pc,gapPoint:point/100,gapRange:[dl/100,dh/100],
  referenceKind:"legacy_unvalidated_target",reference:t};
}
const sample=computeVLamaxV2({sport:"cap",source:"estimation",rawValue:0.50});
for(const [s,k,r] of [["cap","unknown",sample],["cap","cycling",sample],["velo","semi",sample],
 ["velo","703",sample],["cap","semi",{...sample,range:null}],
 ["cap","semi",{...sample,source:"test_labo",isLocked:true}]]){
 const o=compare(s,k,r);assert.equal(o.verdict,"indeterminate");assert.ok(!("gapPoint" in o));assert.equal(o.coachingPermission,false);
}
const rows=[];
for(const [s,k] of contexts){
 const b=PHYSIOLOGICAL_BOUNDS[s],n={inside:0,below:0,above:0,ambivalent:0},pointOnly={inside:0,below:0,above:0},t=getVlamaxTarget(k,s==="cap"?"run":"bike");
 for(let c=cents(b.min);c<=cents(b.max);c++){
  const r=computeVLamaxV2({sport:s,source:"estimation",rawValue:c/100}),o=compare(s,k,r);
  assert.notEqual(o.verdict,"indeterminate");assert.equal(o.coachingPermission,false);assert.equal(o.ambitionCalibrated,false);
  n[o.verdict]++;pointOnly[o.pointOnly]++;
 }
 assert.equal(Object.values(n).reduce((a,b)=>a+b),cents(b.max)-cents(b.min)+1);
 rows.push({sport:s,goal:k,reference:t,comparison:n,pointOnly});
}
const examples=contexts.filter(([s,k])=>s==="velo"||["5k","semi","marathon"].includes(k)).map(([s,k])=>({sport:s,goal:k,...compare(s,k,computeVLamaxV2({sport:s,source:"estimation",rawValue:0.50}))}));
console.log(JSON.stringify({version:"legacy-g-index-goal-audit-v1",pinned,wrapperIgnoresAmbition:true,rows,examples,coachingPermission:false},null,2));
