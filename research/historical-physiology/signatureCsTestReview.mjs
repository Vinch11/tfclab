/** Local-only review of the pre-registered CAP 3000/1500/1000 nominal
 * test. Normalized source rows, not a sensor or maximality certification.
 * Never creates CS/D' evidence, modifies a selected reference or waives a test.
 */
import {buildSignatureDurationReview} from "./signatureDurationReview.mjs";
export const CS_REVIEW_VERSION="signature-cs-existing-test-v1";
const F=Object.freeze;
const nominal=F([3000,1500,1000]);
const pos=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
const neutral=(state,extra={})=>F({version:CS_REVIEW_VERSION,state,nominal,lapCounts:null,
  raceState:"not_evaluated",coherence:"not_evaluated",descriptiveFit:null,lapSpeeds:null,
  sourceStatus:"not_independently_verified",testingWaived:false,csAdmitted:false,
  dPrimeAdmitted:false,prescriptionAllowed:false,...extra});
const linked=(r,s)=>r&&r.subjectKey===s.subjectKey&&r.sport==="run"&&opaque(r.trace)&&r.trace!==s.subjectKey&&
  date(r.date)&&r.date<s.asOf&&r.origin==="nolio_history"&&r.realized===true&&r.unrestricted===true&&
  pos(r.distanceM)&&pos(r.durationSec);
const validLap=l=>l&&pos(l.distanceM)&&pos(l.durationSec)&&Number.isSafeInteger(l.start)&&
  Number.isSafeInteger(l.end)&&l.start>=0&&l.end>l.start;
const overlap=(a,b)=>a.start<b.end&&b.start<a.end;
const speed=l=>l.distanceM/l.durationSec*3.6;
export function reviewCsTest(scope,test){
  if(!scope||scope.sport!=="run"||!opaque(scope.subjectKey)||!date(scope.asOf))return neutral("invalid_scope");
  if(!test)return neutral("no_test_supplied");
  const {calendar:c,detail:d}=test;
  if(!linked(c,scope)||!linked(d,scope)||c.trace!==d.trace||c.date!==d.date||
     c.distanceM!==d.distanceM||c.durationSec!==d.durationSec||
     c.protocol!=="3000_1500_1000"||!Array.isArray(test.laps)||test.lapUnit!=="m_s"||
     test.laps.some(l=>!validLap(l)))return neutral("source_review_required");
  const groups=nominal.map(n=>test.laps.filter(l=>Math.abs(l.distanceM-n)<=n/100));
  const counts=F(groups.map(g=>g.length));
  const unique=groups.filter(g=>g.length===1).map(g=>g[0]);
  const conflict=groups.some(g=>g.length>1)||unique.some((a,i)=>unique.slice(i+1).some(b=>overlap(a,b)));
  const complete=!conflict&&counts.every(n=>n===1);
  // Race matching is only a locality/context check, not an independent
  // physiological measurement. Do not substitute another race.
  const r=test.race;
  const raceOk=r&&linked(r,scope)&&r.trace!==c.trace&&r.date<c.date&&
    r.explicitNamedMatch===true&&r.distanceM>3000;
  let raceState=r?(raceOk?"linked_prior_named_performance":"source_review_required"):
    test.raceSearch==="complete_no_named_match"?"named_reference_not_found":"reference_search_incomplete";
  const long=groups[0][0];
  const coherence=raceOk&&!conflict&&groups[0].length===1&&r.distanceM>long.distanceM?
    (speed(r)>speed(long)?"longer_prior_performance_faster_review":"no_faster_longer_flag"):
    "not_evaluated";
  let descriptiveFit=null;
  if(complete){
    const t=unique.map(l=>l.durationSec),x=unique.map(l=>l.distanceM);
    const mt=t.reduce((a,b)=>a+b)/3,mx=x.reduce((a,b)=>a+b)/3;
    const den=t.reduce((a,b)=>a+(b-mt)**2,0);
    if(den>0&&Number.isFinite(den)){
      const slope=t.reduce((a,b,i)=>a+(b-mt)*(x[i]-mx),0)/den;
      const intercept=mx-slope*mt;
      if(Number.isFinite(slope)&&Number.isFinite(intercept))
        descriptiveFit=F({slopeKmH:slope*3.6,interceptM:intercept,interpretation:"algebra_only_not_cs_or_d_prime"});
    }
  }
  return neutral(conflict?"ambiguous_laps":complete?"three_laps_review_required":"incomplete_laps",{
    lapCounts:counts,raceState,coherence,descriptiveFit,
    lapSpeeds:conflict?null:F(groups.map(g=>g.length===1?speed(g[0]):null)),
    origin:"nolio_history",sourceDate:c.date,trace:c.trace,
    nextAction:"review_existing_source_no_automatic_retest"});
}
export function buildSignatureCsTestReview(input){
  const base=buildSignatureDurationReview(input);
  if(!base.profile||input.sport!=="run"||!input.csTest)return base;
  const review=reviewCsTest(input,input.csTest);
  const metrics=F(base.profile.metrics.map(m=>{
    if(!["critical_speed","d_prime"].includes(m.id))return m;
    // Do not suppress earlier accepted or conflicting references. Only
    // constrain the route when no prior usable reference is selected.
    const action=m.id==="critical_speed"&&m.state==="unavailable"&&m.requestedForReview?
      "review_existing_source_no_automatic_retest":m.testingAction;
    return F({...m,testingAction:action,existingTestReview:review});
  }));
  const profile=F({...base.profile,metrics});
  return F({...base,profile,views:F({compass:profile,testing:profile,briefLocal:profile,
    hierarchy:F({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})})});
}
