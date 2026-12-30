// Research-only necessary arithmetic bound. Never returns an authorization.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const disciplines=['swim','bike','run','brick','strength'];
const dayNames=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
const int=(x,min=0,max=100)=>Number.isInteger(x)&&x>=min&&x<=max;
const range=x=>x&&int(x.min)&&int(x.max,x.min);
const invalid=reason=>({status:'review_missing_or_invalid_contract',reason,prescriptionAllowed:false});
export function necessaryCapacity(entry,coach,wholeDayBans=[]){
 const q=entry?.quota,l=entry?.layout;
 if(!q||!l||!disciplines.every(k=>range(q[k]))||!range(q.totalSessions)||!int(q.minFullRestDays,0,7)||!int(q.maxSessionsPerDay,1,7)||!int(coach?.maxSessionsPerDay,1,7)||!int(coach?.maxDoubleDaysPerWeek,0,7)||q.maxDoubleDaysPerWeek!==undefined&&!int(q.maxDoubleDaysPerWeek,0,7)||!Array.isArray(wholeDayBans)||wholeDayBans.some(d=>!dayNames.includes(d)))return invalid('quota_caps_or_days');
 const events=l.requiredEvents??[];
 if(!Array.isArray(events)||events.some(e=>!dayNames.includes(e.dayName)||!disciplines.includes(e.sport))||l.officialRaceOutsideTrainingQuota===true&&!events.length)return invalid('race_contract');
 if(l.officialRaceOutsideTrainingQuota===true&&events.some(e=>!['brick','run'].includes(e.sport)))return invalid('unsupported_outside_quota_sport');
 const available=Math.min(7-q.minFullRestDays,7-new Set(wholeDayBans).size);
 const daily=Math.min(q.maxSessionsPerDay,coach.maxSessionsPerDay),doubles=Math.min(available,coach.maxDoubleDaysPerWeek,q.maxDoubleDaysPerWeek??7);
 const capacity=Math.min(available*daily,available+doubles*(daily-1));
 const outside=l.officialRaceOutsideTrainingQuota===true?['brick','run'].reduce((n,k)=>n+Math.max(0,events.filter(e=>e.sport===k).length-q[k].max),0):0;
 const options=[];
 for(let b=q.brick.min;b<=q.brick.max;b++){
  const bike=Math.max(0,q.bike.min-b),total=Math.max(0,q.totalSessions.min-b);
  const required=Math.max(total,q.swim.min+bike+q.run.min+b+q.strength.min)+outside;
  options.push({brick:b,required});
 }
 const minRequired=Math.min(...options.map(x=>x.required));
 return {status:minRequired>capacity?'necessary_capacity_conflict':'not_ruled_out_by_optimistic_bound',capacity,minRequired,deficit:Math.max(0,minRequired-capacity),days:available,daily,doubles,outside,options,prescriptionAllowed:false};
}
function selftest(){
 const r=n=>({min:n,max:n}), mk=(swim,bike,run,brick,total,rest=1)=>({quota:{swim:r(swim),bike:r(bike),run:r(run),brick:r(brick),strength:r(0),totalSessions:r(total),maxSessionsPerDay:2,minFullRestDays:rest},layout:{requiredEvents:[]}}),cap={maxSessionsPerDay:2,maxDoubleDaysPerWeek:3};
 let e=mk(5,2,2,0,9);assert.equal(necessaryCapacity(e,cap).status,'not_ruled_out_by_optimistic_bound');
 e.layout={officialRaceOutsideTrainingQuota:true,requiredEvents:[{dayName:'dimanche',sport:'brick'}]};assert.deepEqual([necessaryCapacity(e,cap).capacity,necessaryCapacity(e,cap).minRequired],[9,10]);assert.equal(necessaryCapacity(e,cap).status,'necessary_capacity_conflict');
 e=mk(2,2,2,1,7);assert.equal(necessaryCapacity(e,cap).minRequired,6);e.layout={requiredEvents:[{dayName:'dimanche',sport:'brick'}]};assert.equal(necessaryCapacity(e,cap).minRequired,6);
 assert.equal(necessaryCapacity(mk(3,2,2,0,7),{...cap,maxDoubleDaysPerWeek:0}).capacity,6);
 assert.equal(necessaryCapacity(mk(3,2,2,0,7),{...cap,maxDoubleDaysPerWeek:-1}).status,'review_missing_or_invalid_contract');
 assert.equal(necessaryCapacity({...mk(3,2,2,0,7),layout:{officialRaceOutsideTrainingQuota:true}},cap).status,'review_missing_or_invalid_contract');
 assert.equal(necessaryCapacity(mk(3,2,2,0,7),cap,['lundi','mardi']).days,5);
 assert.equal(necessaryCapacity(mk(1,1,1,0,3),cap).prescriptionAllowed,false);
 return 10;
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 const count=selftest();
 if(!process.argv[2]){console.log(JSON.stringify({assertions:count}));process.exit(0);}
 const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 if(data.version!=='det-ccd8cd85b659da80150ed70a469e4d4a01dfc7a097660e05a97d3db3dcfcb410')throw Error('wrong audit');
 const rows=data.rows.filter(x=>x.mode==='candidate').map(x=>{
  const first=x.uniqueQuotas?.[0]??{},final=x.plan?.quota??{};
  const check=q=>Object.entries(q).map(([week,e])=>({week:Number(week),...necessaryCapacity(e,x.config)}));
  const pre=check(first),post=check(final);
  const missingOrConflict=[...pre,...post].some(z=>z.status!=='not_ruled_out_by_optimistic_bound');
  const deficits=x.plan?.audit?.filter(w=>w.under?.length||w.floors?.length||w.unknownFloors?.length).map(w=>w.week)??[];
  const reviewReasons=[...new Set([...(x.plan?.gate??[]),...missingOrConflict?['necessary_capacity_or_contract_review']:[],...!x.plan?['no_plan']:[]])];
  return {id:x.id,state:x.state,pre,post,deficits,reviewReasons,reviewStatus:reviewReasons.length?'review_required':'not_blocked_by_this_subset_of_checks',prescriptionAllowed:false};
 });
 console.log(JSON.stringify({assertions:count,rows},null,2));
}
