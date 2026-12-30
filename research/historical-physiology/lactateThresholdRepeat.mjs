// Aggregate-only calculation: Heuberger et al. 2018, Table 2 (placebo, 109 GXTs).
// Relative repeatability is not observed paired agreement.
import assert from 'node:assert/strict';
const rows = [
 ['LT1',282.1,5.7],['LT2',292.2,5.0],['LT3',287.7,3.6],['LT4',274.1,5.6],
 ['LT5',228.4,8.1],['LT-4mmol',302.7,3.8],['Dmax',280,3.4],['Dmax-mod',301.5,4.3]
];
export function conditionalRepeat(meanW,cvPct) {
  if (!Number.isFinite(meanW)||meanW<=0||!Number.isFinite(cvPct)||cvPct<0) throw new RangeError('invalid published moments');
  let deltaPct=1.96*Math.SQRT2*cvPct;
  return {deltaPct, meanScaleDeltaW:meanW*deltaPct/100};
}
assert.equal(conditionalRepeat(300,0).meanScaleDeltaW,0);
assert.ok(Math.abs(conditionalRepeat(300,5).meanScaleDeltaW-41.577878734)<1e-6);
assert.throws(()=>conditionalRepeat(0,5),RangeError);
assert.throws(()=>conditionalRepeat(300,-1),RangeError);
assert.equal(rows.length,8);
const result=rows.map(([method,meanW,cvPct])=>({method,meanW,cvPct,...conditionalRepeat(meanW,cvPct)}));
assert.equal(result.filter(r=>r.meanScaleDeltaW>10).length,8);
console.log(JSON.stringify(result,null,2));
