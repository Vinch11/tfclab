import test from 'node:test';
import assert from 'node:assert/strict';
import {pairedMoments,relativeBounds,results} from './shortFatigabilityTransfer.mjs';
test('identity with identical paired moments',()=>assert.equal(pairedMoments(16,32,32,8,8,1).rmse,0));
test('opposite correlation yields maximum difference variance',()=>assert.equal(pairedMoments(16,32,47,8,9,-1).sd,17));
test('analytical RMSE matches actual paired vector',()=>{
 const a=[2,4,6],b=[1,4,7],r=pairedMoments(3,4,4,2,3,1);
 assert.ok(Math.abs(r.rmse-Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/3))<1e-12);
});
test('rounding expands bounds',()=>{let b=relativeBounds();assert.ok(b.roundedRMSE[0]<=b.nominalRMSE[0]&&b.roundedRMSE[1]>=b.nominalRMSE[1]);assert.equal(b.roundedMAELower,14)});
test('published watts separate from percentage target',()=>{let r=results(); assert.ok(Math.abs(r.absoluteExploratory.bias+174.1)<1e-9);assert.ok(r.absoluteExploratory.rmse>174.1);assert.ok(r.relative.nominalRMSE[0]>15);});
test('reject invalid moments',()=>{assert.throws(()=>pairedMoments(1,1,1,1,1,1));assert.throws(()=>pairedMoments(16,1,1,1,1,1.1));});
