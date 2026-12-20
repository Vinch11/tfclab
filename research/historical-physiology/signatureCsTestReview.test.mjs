import {reviewCsTest,buildSignatureCsTestReview} from "./signatureCsTestReview.mjs";
export function runCsReviewProtectionTests(){
  const scope={sport:"run",subjectKey:"ref-subject",asOf:"2025-02-01",objective:"10k",evidence:[],requestedTargets:["critical_speed"],
    coverage:{critical_speed:{history:"complete",tests:"complete"}}};
  const source={sport:"run",subjectKey:"ref-subject",trace:"ref-test",date:"2025-01-20",origin:"nolio_history",
    realized:true,unrestricted:true,distanceM:8500,durationSec:2300,protocol:"3000_1500_1000"};
  const a={distanceM:3000,durationSec:700,start:0,end:700},b={distanceM:1500,durationSec:310,start:800,end:1110},
    c={distanceM:1000,durationSec:190,start:1200,end:1390};
  const test={calendar:source,detail:{...source},lapUnit:"m_s",laps:[a,b,c],raceSearch:"complete_no_named_match"};
  let passed=0;
  const check=(name,f)=>{if(!f())throw Error(name);passed++;};
  const partial={...test,laps:[a,c]};
  const review=reviewCsTest(scope,partial);
  check("no fit from 2/3",()=>review.state==="incomplete_laps"&&String(review.lapCounts)==="1,0,1"&&review.descriptiveFit===null);
  check("no substitute for missing race",()=>review.coherence==="not_evaluated"&&review.raceState==="named_reference_not_found");
  check("duplicate lap rejects",()=>reviewCsTest(scope,{...test,laps:[a,b,c,{...b}]}).state==="ambiguous_laps");
  check("overlap rejects",()=>reviewCsTest(scope,{...test,laps:[a,{...b,start:600},c]}).state==="ambiguous_laps");
  check("wrong units reject",()=>reviewCsTest(scope,{...test,lapUnit:"km_s"}).state==="source_review_required");
  check("inconsistent source totals reject",()=>reviewCsTest(scope,{...test,detail:{...source,durationSec:2299}}).state==="source_review_required");
  check("other athlete rejects",()=>reviewCsTest(scope,{...test,detail:{...source,subjectKey:"ref-other"}}).state==="source_review_required");
  check("restricted source rejects",()=>reviewCsTest(scope,{...test,detail:{...source,unrestricted:false}}).state==="source_review_required");
  check("same-day input excludes",()=>reviewCsTest({...scope,asOf:source.date},test).state==="source_review_required");
  const fit=reviewCsTest(scope,test);
  check("complete only algebra",()=>fit.state==="three_laps_review_required"&&fit.descriptiveFit?.interpretation==="algebra_only_not_cs_or_d_prime"&&!fit.csAdmitted&&!fit.dPrimeAdmitted);
  const race={...source,trace:"ref-race",date:"2025-01-05",distanceM:21097,durationSec:4000,explicitNamedMatch:true};
  check("earlier faster named longer flags review",()=>reviewCsTest(scope,{...test,race}).coherence==="longer_prior_performance_faster_review");
  check("future race not used",()=>reviewCsTest(scope,{...test,race:{...race,date:"2025-01-21"}}).coherence==="not_evaluated");
  check("unnamed race not used",()=>reviewCsTest(scope,{...test,race:{...race,explicitNamedMatch:false}}).coherence==="not_evaluated");
  const projected=buildSignatureCsTestReview({...scope,csTest:partial});
  const cs=projected.profile.metrics.find(m=>m.id==="critical_speed");
  const dp=projected.profile.metrics.find(m=>m.id==="d_prime");
  check("no projected physiology or redundant automatic test",()=>cs.displayValue===null&&dp.displayValue===null&&cs.testingAction==="review_existing_source_no_automatic_retest"&&cs.existingTestReview===dp.existingTestReview);
  check("same canonical object / locks",()=>projected.views.compass===projected.views.testing&&projected.views.testing===projected.views.briefLocal&&projected.views.hierarchy.profile===projected.profile&&projected.views.hierarchy.existingHierarchy==="unchanged"&&!projected.scientificCandidate&&!projected.prescriptionAllowed&&!projected.activationAllowed&&projected.externalPayload===null);
  const prior={subjectKey:scope.subjectKey,sport:"run",metric:"critical_speed",date:"2025-01-01",key:"ref-prior",dependencyKey:"ref-prior-effort",
    value:15,unit:"km/h",method:"cs_distance_time_maximal_trials",kind:"protocol_calculation",origin:"existing_test_report",context:"track",
    provenanceReviewed:true,sensorReviewed:true,protocolReviewed:true,maximalityReviewed:true,review:"accepted"};
  const preserved=buildSignatureCsTestReview({...scope,evidence:[prior],csTest:partial}).profile.metrics.find(m=>m.id==="critical_speed");
  check("previous evidence not overwritten",()=>preserved.displayValue===15&&preserved.testingAction==="review_existing_reference"&&preserved.validity==="not_admitted");
  return {passed,total:16};
}

console.log(JSON.stringify(runCsReviewProtectionTests()));
