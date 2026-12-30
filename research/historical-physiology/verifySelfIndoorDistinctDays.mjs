import fs from 'node:fs';
import assert from 'node:assert/strict';
import {auditSelfIndoorDistinctDays} from './gIndexSelfIndoorDistinctDays.mjs';

// Real minimized response is supplied locally, never committed. Mutations test
// fail-closed behavior only; neither the assertions nor their passing are clinical evidence.
const file=process.argv[2];if(!file)throw Error('supply authorized local minimized response');
const data=JSON.parse(fs.readFileSync(file,'utf8'));
const out=auditSelfIndoorDistinctDays(data);
assert.equal(out.supportedDurations,4);
assert.equal(out.verifiedActivities,5);
assert.equal(out.documentaryCriterionMet,true);
assert.equal(out.glycolyticProfile,'indeterminate');
assert.equal(out.nativeReplay,false);
assert.equal(out.coachingPermission,false);
assert.equal(out.exportAllowed,false);
assert.ok(!Object.hasOwn(out,'privateLocalContrast'));
const local=auditSelfIndoorDistinctDays(data,{localDetail:true});
assert.equal(local.privateLocalContrast.length,4);
assert.ok(local.privateLocalContrast.every(x=>Number.isFinite(x.differenceW)&&x.differenceW>=0&&x.secondOverFirst>0&&x.secondOverFirst<=1));
const copy=()=>structuredClone(data);
const affected=id=>data.records.filter((r,i,rows)=>r.activity===id &&
   rows.filter(x=>x.window===r.window).slice(0,2).includes(r)).map(r=>r.window);
const id=data.evidence[0].activity;
const checkAffected=change=>{
 const x=copy();change(x.evidence[0]);const a=auditSelfIndoorDistinctDays(x);
 const w=affected(id);assert.ok(w.length>=1);
 for(const d of w)assert.notEqual(a.result.find(r=>r.duration===d).state,'two_distinct_days_documented');
 assert.equal(a.coachingPermission,false);
};
checkAffected(e=>{e.detail.restricted=true;});
checkAffected(e=>{e.detail.device='unknown-other-device';});
checkAffected(e=>{e.detail.day=(e.calendar.day+1)%88;});
const mix=copy();mix.evidence[0].calendar.owner='other-owner';mix.evidence[0].detail.owner='other-owner';
assert.equal(auditSelfIndoorDistinctDays(mix).supportedDurations,0);
const dup=copy();dup.evidence.push(dup.evidence[0]);
assert.throws(()=>auditSelfIndoorDistinctDays(dup),/non-unique/);
const missing=copy();missing.recordsComplete=false;
assert.throws(()=>auditSelfIndoorDistinctDays(missing),/incomplete/);
const order=copy();const w=order.records.filter(r=>r.window===15);
w[1].watt=w[0].watt+1;
// With pre-selected evidence that now falls outside the proposals, fail closed
// or explicitly mark rank conflict rather than asserting repeat support.
try{assert.notEqual(auditSelfIndoorDistinctDays(order).result[0].state,'two_distinct_days_documented');}
catch(e){if(!/unexpected evidence/.test(e.message))throw e;}
console.log('Real-output assertions + 7 fail-closed mutation cases passed; scientific admission not evaluated.');
