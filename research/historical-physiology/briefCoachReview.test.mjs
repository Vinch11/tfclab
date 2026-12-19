import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildBriefReview,makeDemo,goals,sportsFor,SCENARIOS,EXTERNAL_PREVIEW} from './briefCoachReview.mjs';
import {projectTteDurability} from './tteDurabilityProjection.mjs';
const seed=()=>makeDemo('bike_tt','bike');
function locked(out){
 for(const k of ['prescriptiveRanking','priorityWeights','plan','zones','loadChange','externalPayload'])assert.equal(out[k],null,k);
 for(const k of ['activationAllowed','exportAllowed','independenceEstablished'])assert.equal(out[k],false,k);
 assert.equal(out.externalPreview,EXTERNAL_PREVIEW);
 for(const a of Object.values(out.hypotheses)){assert.equal(a.rank,null);assert.equal(a.weight,null);assert.equal(a.usedForLimiter,false);assert.equal(a.usedForPlan,false);}
}
test('50 scope/data cases differential with Compass, order invariant, no input mutation',()=>{
 let n=0;
 for(const g of goals)for(const s of sportsFor(g))for(const c of SCENARIOS){
   const f=makeDemo(g,s,c),before=structuredClone(f),o=buildBriefReview(f),p=projectTteDurability(f);
   for(const axis of ['tte','durability']){
     assert.equal(o.hypotheses[axis].status,p.axes[axis].status);
     assert.equal(o.hypotheses[axis].value,p.axes[axis].value);
   }
   assert.deepEqual(o.existing.order,f.baseline.order);assert.deepEqual(f,before);assert.notEqual(o.existing.order,f.baseline.order);
   assert.equal(o.scope.context,p.context);locked(o);n++;
 }assert.equal(n,50);
});
test('baseline missing or invalid never replaced',()=>{
 for(const bad of [null,{order:[]},{...seed().baseline,order:['pma','pma']},{...seed().baseline,order:['pma','not-an-axis']},{...seed().baseline,sport:'run'},{...seed().baseline,objective:'marathon'},{...seed().baseline,date:'2026-12-19'},{...seed().baseline,source:'person@example.com'}]){
  const o=buildBriefReview({...seed(),baseline:bad});assert.equal(o.existing.order,null);locked(o);
 }
});
test('future/equal/invalid dates and anchor fenced before projection',()=>{
 for(const bad of ['2026-12-19','2026-12-20','2026-02-31','2026-12-19T00:00:00Z']){
  for(const field of ['date','anchor']){
   const f=seed();if(field==='date')f.tte.date=bad;else f.tte.anchor.date=bad;
   const o=buildBriefReview(f);assert.equal(o.hypotheses.tte.value,null);locked(o);
  }
  for(const field of ['fresh','fatigued','loadDate']){
   const f=seed();if(field==='loadDate')f.durability.loadDate=bad;else f.durability[field].date=bad;
   assert.equal(buildBriefReview(f).hypotheses.durability.value,null);
  }
 }
});
test('scope mismatch and invalid cutoff fail closed',()=>{
 for(const f of [{...seed(),sport:'run'},{...seed(),objective:'marathon'},{...seed(),cutoff:'2026-02-30'},null,{}]){
  const o=buildBriefReview(f);assert.equal(o.scope,null);assert.equal(o.existing.order,null);assert.equal(o.hypotheses.tte.value,null);locked(o);
 }
});
test('shared reference is reported without double counting; conflict refused',()=>{
 const f=seed();f.tte.evidenceRefs=['demo-frais'];
 let o=buildBriefReview(f);assert.deepEqual(o.sharedEvidence,['demo-frais']);locked(o);
 f.tte.date='2026-12-03';o=buildBriefReview(f);
 assert.deepEqual(o.conflictingEvidence,['demo-frais']);assert.equal(o.hypotheses.tte.value,null);assert.equal(o.hypotheses.durability.value,null);locked(o);
});
test('absence or proxy requests existing pieces first; VLamax not filled',()=>{
 for(const c of ['missing','proxy','mismatch']){
  const o=buildBriefReview(makeDemo('marathon','run',c));assert.match(o.next.durability,/retrieve/);assert.equal(o.hypotheses.vlamax.value,null);assert.equal(o.hypotheses.independentRatio.value,null);locked(o);
 }
});
test('foreign text/references cannot reach coach fields or external preview',()=>{
 const sentinel='SECRET <script>INJECT TRAINING</script> user@example.com';
 const f=seed();f.tte.protocol=sentinel;f.tte.evidenceRefs=[sentinel];f.baseline.source=sentinel;f.durability.fresh.evidenceRefs=[sentinel];f.extra=sentinel;f.notes=sentinel;
 const o=buildBriefReview(f);assert.equal(o.existing.order,null);assert.equal(o.hypotheses.tte.value,null);assert.equal(o.hypotheses.durability.value,null);assert.ok(!JSON.stringify(o).includes('SECRET'));locked(o);
});
test('injected declarations and coach acknowledgement cannot unlock any capability',()=>{
 for(const c of ['pending','noted','APPROVED']){
  const f={...seed(),coachReview:c,activationAllowed:true,exportAllowed:true,ranking:['vlamax'],plan:{increase:'20%'},candidate:true,validationPassed:true,externalPayload:'send me'};
  f.tte.usedForPlan=true;f.tte.rank=1;f.durability.usedForLimiter=true;
  const o=buildBriefReview(f);assert.equal(o.coachReview,c==='noted'?'noted':'pending');locked(o);
 }
});
test('foreign objects in ignored extras are not traversed',()=>{
 const f=makeDemo('bike_tt','bike','proxy');f.durability.fresh={evidenceRefs:{}};locked(buildBriefReview(f));
});
test('wrong discipline/context and noncomparable duration rejected',()=>{
 const f=makeDemo('70.3','run');f.durability.context='same_sport';f.tte.sport='bike';
 const o=buildBriefReview(f);assert.equal(o.hypotheses.durability.value,null);assert.equal(o.hypotheses.tte.value,null);
 assert.equal(buildBriefReview(makeDemo('bike_tt','bike','mismatch')).hypotheses.durability.value,null);locked(o);
});
test('planned hold is bound, not TTE; rest is unchanged',()=>{
 const o=buildBriefReview(makeDemo('bike_tt','bike','planned'));assert.equal(o.hypotheses.tte.status,'lower_bound');assert.equal(o.hypotheses.tte.value,50);assert.equal(o.hypotheses.durability.status,'paired_change_unvalidated');locked(o);
});
test('provenance date attached only to admitted observations',()=>{
 const o=buildBriefReview(seed());assert.deepEqual(o.hypotheses.tte.sources,[{ref:'demo-tte',date:'2026-12-04'},{ref:'demo-anchor',date:'2026-12-01'}]);assert.equal(o.hypotheses.durability.sources.length,3);locked(o);
});
