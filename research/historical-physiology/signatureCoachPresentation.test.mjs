import test from "node:test";
import assert from "node:assert/strict";
import * as shared from "./signatureCoachPresentation.mjs";
import * as html from "./signatureCoachPreview.mjs";

test("HTML and React fixture path share the exact same projection exports",()=>{
 for(const key of ["projectCoachPreview","generateCases","VIEWS"])assert.equal(html[key],shared[key],`Do not fork the renderer projection: ${key}`);
});
test("sampled lactate is descriptive only, cannot unlock G-Index",()=>{
 const c=shared.generateCases().find(x=>x.id==="bike-short");
 const peak=c.rows.find(x=>x.id==="post_sprint_lactate_peak");
 const g=c.rows.find(x=>x.id==="g_index");
 assert.ok(peak);
 assert.ok(peak.observations.some(o=>o.includes("pas un flux glycolytique ni une VLamax")));
 assert.equal(g.value,null);
 assert.equal(g.action,"no_automatic_test");
});
