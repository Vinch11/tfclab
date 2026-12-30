/** Experimental mechanical consistency control, NOT a physiological validity test.
 * 3% is the preregistered De Nardi source-screen margin, not a medical norm.
 */
const positive=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
export function auditRunReferenceExposure(distanceM,durationSec,referenceMps){
  if(![distanceM,durationSec,referenceMps].every(positive))
    return Object.freeze({consistent:false,status:"invalid",relativeDifference:null});
  const expected=durationSec*referenceMps;
  if(!positive(expected))return Object.freeze({consistent:false,status:"invalid",relativeDifference:null});
  const relativeDifference=Math.abs(distanceM-expected)/expected;
  const consistent=Number.isFinite(relativeDifference)&&relativeDifference<=0.03;
  return Object.freeze({consistent,status:consistent?"mechanically_consistent_only":"conflict",relativeDifference});
}
