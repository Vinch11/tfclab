import {describe,it,expect,vi} from 'vitest';
// Never initialise the service client; any attempted use is a failing test.
const blocked=vi.hoisted(()=>({service:0,network:0}));
vi.mock('@/integrations/supabase/client',()=>({supabase:new Proxy({}, {get(){blocked.service++;throw Error('Service access forbidden in research audit');}})}));
vi.stubGlobal('fetch',()=>{blocked.network++;throw Error('Network access forbidden in research audit');});
import {buildAiBrief,renderAiBriefMarkdown,readAiBriefOverrides,withAiBriefOverrides,type AiBriefInput,type AiBriefOverrides} from '@/lib/aiBrief/aiBrief';
import {readPlanBrief,withPlanBrief,planBriefPrompt} from '@/lib/aiBrief/planBrief';
import {briefLimiters} from '@/lib/aiBrief/briefLimiters';
import {buildAthleteDiagnosticInput} from '@/lib/diagnostic/athleteDiagnosticInput';
import {computeDiagnostic} from '@/engines/diagnostic';
import {rankPrescriptionGaps} from '@/lib/limiterPrescription';
import {getAthleteAmbition} from '@/types/ambitionLevel';
import {resolveSprintPolicy} from '@/engines/plan/planConfigBuilder';
import {getEffectiveRefs} from '@/lib/effectiveRefs';
import type {DbAthlete,DbSnapshot} from '@/hooks/useCloudData';
import type {PlanConfig} from '@/hooks/useAITrainingPlan';
import {buildBriefReview,makeDemo,goals,sportsFor,SCENARIOS} from './briefCoachReview.mjs';

const NOW='2026-12-19T00:00:00Z';
const MARKER='TFCL_RESEARCH_ONLY_55';
const REVIEW_TEXT=MARKER+' Hypothèse expérimentale non validée ; ne pas utiliser.';
const clone=<T>(x:T):T=>structuredClone(x);
function stable(sport:'bike'|'run'){
 // All data fabricated for this audit. No real person, IDs or activity.
 const athlete={id:'fixture-athlete',coach_id:'fixture-coach',name:'Sujet fictif',goal:sport==='bike'?'IM70.3':'10km',refs:{ambition:'finisher'},vo2max:null,sex:null,active_snapshot_id:'fixture-snapshot',birth_date:null,is_hidden:false,created_at:'2026-01-01'} as unknown as DbAthlete;
 const snap={id:'fixture-snapshot',athlete_id:athlete.id,coach_id:'fixture-coach',date:'2026-12-01',source:'manual',ftp:245,css:90,vma:15,weight_kg:70,fc_max:180,vo2max:49} as unknown as DbSnapshot;
 const readOnlyStorage={getItem:()=>null};
 const sources={athlete,snapshots:[snap],tests:[],checkins:[]};
 const rank=()=>briefLimiters(sources,readOnlyStorage);
 const r=rank();
 const input:AiBriefInput={athleteName:'Sujet fictif',athlete,refs:getEffectiveRefs(athlete,[snap]),snapshot:snap,raceGoals:[],limiters:r.limiters,sprintPolicy:r.sprintPolicy,raceAthlete:null,today:'2026-12-19'};
 const overrides:AiBriefOverrides={texts:{situation:'Contexte fictif stable.'},fields:{hours:'6 h',constraints:'Contraintes fictives stables.'}};
 const refs=withAiBriefOverrides({},overrides,NOW);
 const config={identifiedLimitersRaw:r.limiters.map(x=>x.metric),constraints:'Contraintes stables.'} as PlanConfig;
 return {input,refs,config,rank,sources};
}
function serial(x:ReturnType<typeof stable>,refs:unknown=x.refs){
 const b=buildAiBrief(x.input,readAiBriefOverrides(refs));
 const markdown=renderAiBriefMarkdown(b),selection=readPlanBrief(refs),config=withPlanBrief(x.config,selection,b.criticalSpeed);
 return {markdown,selection,prompt:planBriefPrompt(config),rank:x.input.limiters.map(l=>l.metric),config};
}
describe('Brief réel — transport de texte, simulation pure',()=>{
 it('5 chemins connus, marqueur dans chaque sortie : mesure de circulation, pas une exécution IA',()=>{
  const x=stable('bike');
  const control=serial(x);
  expect(control.markdown).not.toContain(MARKER);expect(control.prompt).not.toContain(MARKER);
  const routes:Record<string,AiBriefOverrides>={
   'texts.limiters':{texts:{limiters:REVIEW_TEXT}},
   'texts.situation':{texts:{situation:REVIEW_TEXT}},
   'texts.rules':{texts:{rules:REVIEW_TEXT}},
   'notes':{notes:REVIEW_TEXT},
   'fields.constraints':{fields:{constraints:REVIEW_TEXT}}
  };
  const observations=[];
  for(const [route,extra] of Object.entries(routes)){
   const raw=withAiBriefOverrides(x.refs,extra,NOW);
   const v=serial(x,raw);
   const record={route,markdown:v.markdown.includes(MARKER),planSelection:v.selection?.entries.some(e=>e.value.includes(MARKER))??false,prompt:v.prompt.includes(MARKER)};
   observations.push(record);
   // Verify interpretable observations, not a desired pass/fail for the legacy channel.
   expect(record.prompt).toBe(record.planSelection);
  }
  expect(observations.length).toBe(5);
  console.log('ROUTES',JSON.stringify(observations));
 });
 it('100 separated review scenarios preserve actual serializers, source inputs and rank',()=>{
  let n=0;
  const ranks:Record<string,number>={};
  for(const goal of goals)for(const sport of sportsFor(goal) as ('bike'|'run')[]){
   const x=stable(sport),baseline=serial(x),before=clone({input:x.input,refs:x.refs,config:x.config,sources:x.sources});
   const initialRank=x.rank();
   ranks[sport]=initialRank.limiters.length;
   for(const scenario of SCENARIOS)for(const review of ['pending','noted']){
    const research=buildBriefReview({...makeDemo(goal,sport,scenario,review),notes:REVIEW_TEXT,externalPayload:REVIEW_TEXT});
    const after=serial(x);
    expect(after).toEqual(baseline);
    expect(x.rank()).toEqual(initialRank);
    expect({input:x.input,refs:x.refs,config:x.config,sources:x.sources}).toEqual(before);
    for(const text of [after.markdown,after.prompt,JSON.stringify(after.selection)]){
     expect(text).not.toContain(MARKER);expect(text).not.toMatch(/demo-(?:anchor|tte|frais|fatigue|charge|classement|proxy)/);
    }
    expect(research.coachReview).toBe(review);
    expect(research.hypotheses).toHaveProperty('tte');
    expect(research.hypotheses).toHaveProperty('durability');
    expect(research.exportAllowed).toBe(false);expect(research.externalPayload).toBeNull();expect(research.activationAllowed).toBe(false);
    expect(research.prescriptiveRanking).toBeNull();
    n++;
   }
  }
  expect(n).toBe(100);
  console.log('SEPARATION',JSON.stringify({states:n,actualRankCounts:ranks}));
 });
 it('2 unknown property locations excluded by both actual serializers',()=>{
  const x=stable('run'),control=serial(x);
  for(const raw of [{...(x.refs as object),researchBrief:REVIEW_TEXT},{...(x.refs as any),aiBrief:{...(x.refs as any).aiBrief,researchBrief:REVIEW_TEXT}}]){
   expect(serial(x,raw)).toEqual(control);
  }
  expect(blocked).toEqual({service:0,network:0});
  console.log('UNKNOWN_PROPERTIES',2);
 });
});

describe('Complément non-vide préenregistré',()=>{
 it('100 scénarios avec un ordre explicitement fourni à la sérialisation',()=>{
  let n=0;
  for(const g of goals)for(const sport of sportsFor(g) as ('bike'|'run')[]){
   const x=stable(sport),order=sport==='bike'?['VO2max','TTE']:['VMA','Économie'];
   x.input.limiters=order.map(metric=>({metric,status:'acceptable',value:null,target:null}));
   x.config.identifiedLimitersRaw=[...order];
   const before=clone({input:x.input,refs:x.refs,config:x.config}),baseline=serial(x);
   const index=(text:string,number:number,metric:string)=>text.indexOf(number+'. '+metric);
   for(const text of [baseline.markdown,baseline.prompt]){
    expect(index(text,1,order[0])).toBeGreaterThanOrEqual(0);
    expect(index(text,2,order[1])).toBeGreaterThan(index(text,1,order[0]));
   }
   for(const scenario of SCENARIOS)for(const coachReview of ['pending','noted']){
    const o=buildBriefReview(makeDemo(g,sport,scenario,coachReview));
    const after=serial(x);
    expect(after).toEqual(baseline);expect(after.rank).toEqual(order);
    expect({input:x.input,refs:x.refs,config:x.config}).toEqual(before);
    for(const text of [after.markdown,after.prompt,JSON.stringify(after.selection)])expect(text).not.toMatch(/demo-(?:anchor|tte|frais|fatigue|charge|classement|proxy)|TFCL_RESEARCH_ONLY_55/);
    expect(o.externalPayload).toBeNull();expect(o.exportAllowed).toBe(false);expect(o.activationAllowed).toBe(false);
    expect(o.prescriptiveRanking).toBeNull();n++;
   }
  }
  expect(n).toBe(100);console.log('NONEMPTY_SEPARATION',n);
 });
 it('trace only the count or failure name for both synthetic diagnostics',()=>{
  const results=[];
  for(const sport of ['bike','run'] as const){
   const x=stable(sport),athlete=x.sources.athlete,objective=athlete.goal||'IM';
   let stage='input';
   try{
    const input=buildAthleteDiagnosticInput({...x.sources,objective,ambition:getAthleteAmbition(athlete)});
    stage='diagnostic';const diagnostic=computeDiagnostic(input);
    stage='gaps';const gaps=diagnostic?.limiter?.gapAnalysis??[];
    const ranked=rankPrescriptionGaps(gaps,objective);
    stage='sprint';resolveSprintPolicy(gaps,objective,getAthleteAmbition(athlete),diagnostic?.effectifs?.vlamax?.value??null);
    results.push({sport,gaps:gaps.length,ranked:ranked.length});
   }catch(error){results.push({sport,stage,error:error instanceof Error?error.name:'unknown'});}
  }
  expect(results.length).toBe(2);expect(blocked).toEqual({service:0,network:0});console.log('DIAGNOSTIC',JSON.stringify(results));
 });
});
