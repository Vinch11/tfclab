/** R-A2Z-05 isolated duration/delivery audit; Node 24, no network/DB. */
const manifest={
  "src/lib/aiPlanPDFExport.ts": "0cb0826f8794b24d284c28bf94116cdf39ac1b50",
  "src/engines/plan/computePlan.ts": "b71b33f96b4c6d99ed092b0bdf9b0ca3ad291473",
  "supabase/functions/_shared/repairSportingEquivalence.ts": "cccde10fa37f2ecd41bd96fb3246d6486b2a9a49",
  "src/lib/plan/coachVolumeValidation.ts": "d9cc4677b8aa52333c127922d163454d62c884fd",
  "src/components/AIPlanViewer.tsx": "4de46e2be4ae7ef1b0d67edc5d9189c665fbf050",
  "src/lib/plan/planText.ts": "4fe711ee014deba5176c971d90e394f541f8a6ac",
  "src/lib/plan/sessionPrescriptionQuality.ts": "afe79c29f65353ca55301d9bc15971de87f96ced",
  "src/lib/v2/criticalPowerModel.ts": "51338634dbb8e51b7d2510111f6c8c72ea94e77d",
  "src/engines/plan/wbalPostProcessor.ts": "27c64d99c921bfaf82be6bf2f5f57a23580cb800",
  "supabase/functions/_shared/nolioPrescription.ts": "17e8e865daf16b1d7bf66bb45f025e066f97f941",
  "supabase/functions/_shared/raceDayIdentity.ts": "31c90d003b852033038fcdd6b025eb6e8085e2d2",
  "src/components/NolioSessionButton.tsx": "3de244ab125b20e77e5470fb248b7c747f1b27dd",
  "src/lib/plan/planAdvisoryPolicy.ts": "b1a0c45dc4cd0aa851785e19db6b6645a2dfe17f",
  "src/lib/plan/weeklyTimeBreakdown.ts": "4e5905f567cbe52bf9a4eb27c14bb39f9defb7d1",
  "src/lib/plan/planDeliverySafety.ts": "82d15d90c1f602f620db410c0f9d127607503121",
  "supabase/functions/nolio-send-plan/index.ts": "c07f9dc28148f49f45d88b4656d16b659ff45a9a",
  "src/engines/plan/planValidator.ts": "bc5f31f6c43b9654536bd812ef14f32c823e9e53",
  "src/lib/plan/nolioSessionStructure.ts": "79af0c4991d87bdf24a54726a1833f7844cd2e9d",
  "src/lib/plan/resolveDurationRanges.ts": "f4f9514495cd4a7983e8e5093b9aed81559b97fb"
};

import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const root=resolve(process.argv[2]??'.'),src={};
for(const [p,sha] of Object.entries(manifest)){const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[p]=b.toString('utf8');}
const p={
 cp:'src/lib/v2/criticalPowerModel.ts',post:'src/engines/plan/wbalPostProcessor.ts',compute:'src/engines/plan/computePlan.ts',
 validator:'src/engines/plan/planValidator.ts',weekly:'src/lib/plan/weeklyTimeBreakdown.ts',budget:'src/lib/plan/coachVolumeValidation.ts',
 repair:'supabase/functions/_shared/repairSportingEquivalence.ts',race:'supabase/functions/_shared/raceDayIdentity.ts',
 structure:'src/lib/plan/nolioSessionStructure.ts',ranges:'src/lib/plan/resolveDurationRanges.ts',text:'src/lib/plan/planText.ts',
 grammar:'supabase/functions/_shared/nolioPrescription.ts',quality:'src/lib/plan/sessionPrescriptionQuality.ts',advisory:'src/lib/plan/planAdvisoryPolicy.ts'
};
const L=(path,a,b=a)=>src[path].split('\n').slice(a-1,b).join('\n'),dir=mkdtempSync(join(tmpdir(),'tfcl-a2z-duration-'));
const map={'@/lib/v2/criticalPowerModel':'cp','@/engines/plan/planValidator':'validator',
 '../../../supabase/functions/_shared/repairSportingEquivalence':'repair','../../../supabase/functions/_shared/raceDayIdentity':'race',
 '../../../supabase/functions/_shared/nolioPrescription':'grammar','./resolveDurationRanges':'ranges','./planText':'text'};
function write(name,ts){let js=stripTypeScriptTypes(ts,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,path)=>{if(map[path])return 'from "./'+map[path]+'.mjs"';assert.match(path,/^\.\/\w+\.mjs$/,'unexpected runtime import '+path);return m;});writeFileSync(join(dir,name+'.mjs'),js);}
const load=name=>import(pathToFileURL(join(dir,name+'.mjs')).href);
function init(){
 for(const n of ['cp','post','weekly','budget','repair','race','structure','ranges','text','grammar','quality','advisory'])write(n,src[p[n]]);
 write('validator',L(p.validator,677,726));
 write('pipeline','import {weeklyTimeBreakdown,formatScheduledMinutes} from "./weekly.mjs";\nimport {applyWbalRecoveryRecalc} from "./post.mjs";\nexport function run(plan,athleteData){\n'+L(p.compute,532,545)+'\n}');
}
const b=(reps,dur,pct,rest)=>({reps,dur,pct,rest});
const cases=[
 {b:b(4,60,120,120),decl:35},{b:b(4,30,130,60),decl:30},{b:b(4,180,115,180),decl:46},
 {b:b(4,180,130,30),decl:38.5},{b:b(4,30,130,30),decl:28.5},{b:b(4,60,90,120),decl:35},
 {b:b(4,60,120,120),decl:35,noFit:true},{b:b(4,60,90,120)},{b:b(4,60,90,120),decl:25},
 {distance:true},{distance:true,decl:45},{incomplete:true},{b:b(4,60,90,120),decl:35,extras:true},
 {event:true,decl:60}
];
const clone=x=>structuredClone(x);
function make(c){
 let details,title='Synthèse test',sport='bike';
 if(c.b){let x=c.b;details='Échauffement: 15min Z1 | Main: '+x.reps+'×'+x.dur+'s @ '+x.pct+'%FTP, R='+x.rest+'s | Retour au calme: 10min Z1';}
 if(c.distance){sport='run';details='Échauffement: 15min Z1 | Main: 6×400m @ Z4, R=60s | Retour au calme: 10min Z1';}
 if(c.incomplete)details='Endurance Z2';
 if(c.event){title='Course objectif';details='60min Z3';}
 const session={weekNumber:1,weekTheme:'test',phase:'base',dayName:'Lundi',dayIndex:0,sport,title,details,isRest:false,zones:['Z2'],...(c.decl===undefined?{}:{durationMin:c.decl})};
 const sessions=[session];
 if(c.extras)sessions.push({...session,dayIndex:1,dayName:'Mardi',sport:'strength',title:'Renforcement',details:'45min renforcement 3×10',durationMin:45},{...session,dayIndex:2,dayName:'Mercredi',sport:'rest',title:'Repos',details:'',isRest:true,durationMin:undefined});
 const athlete={pmax5s:1000,p30s:c.noFit?null:250+20000/30,p60s:c.noFit?null:250+20000/60,map5min:250+20000/300,ftp:240,weightKg:75};
 const initial=c.b?1500+c.b.reps*c.b.dur+(c.b.reps-1)*c.b.rest:c.event?3600:null;
 const max=c.decl??(initial!==null?initial/60:45);
 const plan={weeks:[{weekNumber:1,sessions}],weeklyQuotas:{1:{weekType:'load',volumeBudget:{globalWeek:1,referenceSource:'coach',maxMinutes:max,weeklyIncreasePctMax:0.1}}}};
 return {session,athlete,plan,initial,max};
}
function exact(c,rest){return c.b?1500+c.b.reps*c.b.dur+(c.b.reps-1)*rest:c.event?3600:null;}
function tree(mods,s){
 try{const parts=mods.structure.nolioStructureForSession(s,null);
 if(!parts?.length)return {state:'unparseable',seconds:null,reason:'structure manquante'};
 const nodes=parts.flatMap(x=>mods.grammar.parsePrescription(x.text)),seconds=mods.grammar.prescriptionSeconds(nodes);
 return {state:seconds===null?'distance':'timed',seconds};
 }catch(e){return {state:'unparseable',seconds:null,reason:e.message};}
}
function doseOK(c,before,after,post){
 if(c.b){
  const x=post.detectInterval(after.details);
  return !!x&&x.reps===c.b.reps&&x.durationSec===c.b.dur&&x.pctIntensity===c.b.pct&&x.intensityRef==='FTP'&&after.details.includes('Échauffement: 15min Z1')&&after.details.includes('Retour au calme: 10min Z1');
 }
 return before.details===after.details;
}
function loadCheck(mods,plan){
 const raw=mods.budget.validateCoachLoadIssues(plan,plan.weeklyQuotas);
 return {raw,advisories:mods.advisory.asPlanAdvisories(raw)};
}
function expectedLoad(seconds,max,event){
 if(event)return null;
 if(seconds===null)return 'unverified';
 const excess=seconds/60-max;
 return excess<=1e-6?null:(excess<=Math.max(5,max*0.1)?'warning':'error');
}
function actualLoad(raw){
 const x=raw.find(i=>i.rule==='coach_load_violation');
 return x?(x.message.includes('non vérifiable')?'unverified':x.severity):null;
}
function totalsOK(c,weekly,seconds,unknown=false){
 if(seconds===null)return unknown&&weekly.missing===1&&weekly.endurance===0;
 return weekly.missing===0&&Math.abs(weekly.endurance-(c.event?0:seconds/60))<1e-8&&Math.abs(weekly.competition-(c.event?seconds/60:0))<1e-8&&weekly.strengthSessions===(c.extras?1:0);
}
function prototype(mods,input,c){
 const plan=clone(input.plan),s=plan.weeks[0].sessions[0],ath=input.athlete,notes=[],audit={};
 const before=tree(mods,s),declared=s.durationMin;
 if(before.state!=='timed'){notes.push('temps non vérifiable; durée déclarée distincte');return {plan,s,notes,audit,tree:before,unknown:true};}
 if(!(Number.isFinite(declared)&&declared>0)||Math.abs(declared*60-before.seconds)>1e-7){
  notes.push('durée initiale manquante ou contradictoire: réconciliation en revue');
 }else if(c.b){
  const fit=mods.cp.analyzeCriticalPower({pmax_5s:ath.pmax5s,p30s_w:ath.p30s,p60s_w:ath.p60s,map5min_w:ath.map5min,ftp:ath.ftp,weight_kg:ath.weightKg});
  if(fit){
   if(![fit.cp,fit.effectiveCP,fit.wprime,fit.r2].every(Number.isFinite)||fit.cpBounded||fit.dataQuality!=='good'||mods.cp.effectiveWprime(fit.wprime)!==fit.wprime||!(Number.isFinite(ath.ftp)&&ath.ftp>0)){notes.push('recalcul à revoir: qualité ou ancre');}
   else{
    const x=mods.post.detectInterval(s.details);
    if(x&&x.intensityRef==='FTP'&&mods.post.detectAllIntervals(s.details).length===1){
     const power=Math.round(ath.ftp*x.pctIntensity/100);
     if(power>fit.effectiveCP){
      const rx=mods.cp.prescribeIntervalRecovery(fit.effectiveCP,fit.wprime,power,x.durationSec,0);
      if(!Number.isFinite(rx.optimalRecoverySec)||rx.optimalRecoverySec<=0||rx.maxReps<x.reps||(power-fit.effectiveCP)*x.durationSec>=fit.wprime)notes.push('dose à revoir');
      else if(rx.optimalRecoverySec!==x.originalRestSec){
       const marker='R='+x.originalRestSec+'s';assert.equal(s.details.split(marker).length,2,'scope mono-bloc secondes');
       s.details=s.details.replace(marker,'R='+rx.optimalRecoverySec+'s');
       audit.restOriginal=x.originalRestSec;audit.restProposed=rx.optimalRecoverySec;
       notes.push('modification de repos à valider par le coach, non livrée');
      }
     }
    }
   }
  }
 }
 const after=tree(mods,s);
 if(after.state!=='timed'){notes.push('nouvelle structure non vérifiable');return {plan,s,notes,audit,tree:after,unknown:true};}
 s.durationMin=after.seconds/60;
 if(actualLoad(loadCheck(mods,plan).raw))notes.push('plafond de charge à vérifier');
 return {plan,s,notes,audit,tree:after,unknown:false};
}
try{
 init();const names=['cp','post','pipeline','weekly','budget','structure','grammar','quality','advisory'],mods=Object.fromEntries(await Promise.all(names.map(async n=>[n,await load(n)])));
 const rows=[];
 for(let idx=0;idx<cases.length;idx++){
  const c=cases[idx],input=make(c),original=clone(input.plan),before=tree(mods,input.session);
  const nativePlan=clone(input.plan);const native=mods.pipeline.run(nativePlan,input.athlete),n=native.plan.weeks[0].sessions[0];
  const nRest=c.b?mods.post.detectInterval(n.details)?.originalRestSec:null,nSeconds=exact(c,nRest);
  const nTree=tree(mods,n),nWeekly=mods.weekly.weeklyTimeBreakdown(native.plan.weeks[0].sessions),nLoad=loadCheck(mods,native.plan),nQuality=mods.quality.missingPrescriptionDetails(n,n.sport==='run'?'Course':'Vélo');
  const nativeReview=actualLoad(nLoad.raw)!==null||nQuality.includes('cohérence entre étapes et durée totale')||(nQuality.length>0&&nSeconds===null);
  const nNeeded=nTree.state!=='timed'||c.decl===undefined||(nSeconds!==null&&Math.abs(c.decl*60-nSeconds)>1e-6)||(c.b&&nRest!==c.b.rest)||actualLoad(nLoad.raw)!==null;
  const nChecks=[nTree.seconds===nSeconds&&(nSeconds===null||nTree.state==='timed'),totalsOK(c,nWeekly,nSeconds,nWeekly.missing===1),actualLoad(nLoad.raw)===expectedLoad(nSeconds,input.max,c.event),!nNeeded||nativeReview,doseOK(c,input.session,n,mods.post)&&JSON.stringify(native.plan.weeks[0].sessions.slice(1))===JSON.stringify(original.weeks[0].sessions.slice(1))];
  const q=prototype(mods,input,c),cs=q.s,cRest=c.b?mods.post.detectInterval(cs.details)?.originalRestSec:null,cSeconds=exact(c,cRest);
  const cWeekly=q.unknown?{endurance:0,competition:0,missing:1,strengthSessions:0,competitionSessions:0}:mods.weekly.weeklyTimeBreakdown(q.plan.weeks[0].sessions);
  const cLoad=q.unknown?{raw:[],advisories:[],status:'unverified'}:loadCheck(mods,q.plan);
  const cQuality=mods.quality.missingPrescriptionDetails(cs,cs.sport==='run'?'Course':'Vélo');
  const cNeeded=cSeconds===null||c.decl===undefined||(cSeconds!==null&&Math.abs(c.decl*60-cSeconds)>1e-6)||(c.b&&cRest!==c.b.rest)||expectedLoad(cSeconds,input.max,c.event)!==null;
  const cChecks=[q.tree.seconds===cSeconds&&(cSeconds===null||q.tree.state==='timed'),totalsOK(c,cWeekly,cSeconds,q.unknown),(q.unknown?'unverified':actualLoad(cLoad.raw))===expectedLoad(cSeconds,input.max,c.event),!cNeeded||q.notes.length>0,doseOK(c,input.session,cs,mods.post)&&JSON.stringify(input.plan)===JSON.stringify(original)&&JSON.stringify(q.plan.weeks[0].sessions.slice(1))===JSON.stringify(original.weeks[0].sessions.slice(1))];
  rows.push({case:idx+1,initial:input.initial,declared:c.decl??null,ceiling:input.max,before,native:{rest:nRest,arithmetic:nSeconds,tree:nTree,weekly:nWeekly,recalc:native.wbalStats,plannedVolume:native.plan.weeks[0].computedVolumeMin??null,load:nLoad,quality:nQuality,review:nativeReview,checks:nChecks,details:n.details},candidate:{rest:cRest,arithmetic:cSeconds,tree:q.tree,weekly:cWeekly,load:cLoad,quality:cQuality,notes:q.notes,audit:q.audit,checks:cChecks,details:cs.details}});
 }
 function summary(key){const counts=[0,0,0,0,0];for(const row of rows)row[key].checks.forEach((v,i)=>counts[i]+=Number(v));return {counts,total:counts.reduce((a,b)=>a+b,0),denominator:70};}
 const report={version:'R-A2Z-05',summary:{native:summary('native'),candidate:summary('candidate')},rows};
 console.log(JSON.stringify(report,null,2));if(report.summary.candidate.total!==70)process.exitCode=1;
}finally{rmSync(dir,{recursive:true,force:true});}
