// Stage 68: public abstract aggregate bounds only; no individual values.
import assert from 'node:assert/strict';
export function agreement(lo,hi,n,tolerance){
 if (![lo,hi,tolerance].every(Number.isFinite)||!Number.isInteger(n)||n<2||hi<lo||tolerance<=0) throw new RangeError('invalid moments');
 const bias=(hi+lo)/2,sd=(hi-lo)/(2*1.96),sse=n*bias*bias+(n-1)*sd*sd;
 const maxAbs=Math.abs(bias)+sd*(n-1)/Math.sqrt(n);
 const minimumOutside=maxAbs<=tolerance?0:Math.max(0,Math.ceil((sse-n*tolerance*tolerance)/(maxAbs*maxAbs-tolerance*tolerance)-1e-12));
 return {bias,sd,rmse:Math.sqrt(sse/n),sse,maxAbs,minimumOutside,limitsWithin:lo>=-tolerance&&hi<=tolerance};
}
export function roundedAgreement(lo,hi,n,tolerance,delta=.5){
 agreement(lo,hi,n,tolerance);
 if(!Number.isFinite(delta)||delta<0||hi-lo<2*delta) throw new RangeError('invalid rounding');
 // Rectangular bounds: conservative enclosure, not estimated individual distribution.
 const minAbsBias=Math.max(0,Math.abs((hi+lo)/2)-delta),maxAbsBias=Math.abs((hi+lo)/2)+delta;
 const minSd=(hi-lo-2*delta)/(2*1.96),maxSd=(hi-lo+2*delta)/(2*1.96);
 const minSse=n*minAbsBias**2+(n-1)*minSd**2,maxSse=n*maxAbsBias**2+(n-1)*maxSd**2;
 const maxAbs=maxAbsBias+maxSd*(n-1)/Math.sqrt(n);
 return {rmseLower:Math.sqrt(minSse/n),rmseUpper:Math.sqrt(maxSse/n),maxAbs,
 minimumOutside:maxAbs<=tolerance?0:Math.max(0,Math.ceil((minSse-n*tolerance*tolerance)/(maxAbs*maxAbs-tolerance*tolerance)-1e-12)),
 limitsWithinForAll:lo-delta>=-tolerance&&hi+delta<=tolerance};
}
const nominal=agreement(-39,29,13,10),rounded=roundedAgreement(-39,29,13,10);
assert.equal(nominal.bias,-5);
assert.ok(Math.abs(nominal.rmse-17.400255123186234)<1e-12);
assert.equal(nominal.minimumOutside,1);
assert.equal(nominal.limitsWithin,false);
assert.equal(rounded.minimumOutside,1);
assert.ok(rounded.rmseLower>10&&rounded.rmseUpper>=nominal.rmse);
assert.equal(agreement(0,0,13,10).rmse,0);
assert.equal(agreement(-5,5,13,10).minimumOutside,0);
assert.equal(agreement(-5,5,13,10).limitsWithin,true);
assert.throws(()=>agreement(-39,29,1,10),RangeError);
assert.throws(()=>agreement(29,-39,13,10),RangeError);
assert.throws(()=>agreement(-39,29,13,0),RangeError);
assert.throws(()=>roundedAgreement(-39,29,13,10,-1),RangeError);
assert.throws(()=>roundedAgreement(-39,29,1,10),RangeError);
console.log(JSON.stringify({nominal,rounded,checks:14,scope:'public abstract; conditional moments, not TFCL validation'},null,2));
