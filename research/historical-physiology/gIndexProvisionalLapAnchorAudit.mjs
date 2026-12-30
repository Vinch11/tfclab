// Research-only. Inputs are minimized local connector responses, no I/O except CLI stdin/stdout.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const wins=[15,30,60,300],start="2026-09-19",end="2026-12-17";
const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const num=x=>typeof x==="number"&&Number.isFinite(x);
const positive=x=>num(x)&&x>0;
const watts=s=>s?.unit==="W"&&num(s.value)&&s.value>=0;
const label=x=>typeof x==="string"?x:x?.untrusted_text;
function anchor(a,earliest,account,key){
 const cutoff=new Date(Date.parse(earliest)-86400000).toISOString().slice(0,10);
 if(!a||a.key!==key||a.account!==account||a.cutoff!==cutoff)return "unavailable";
 if(cutoff<start)return a.state==="no_earlier_day_in_window"?"outside_window":"unavailable";
 if(a.good!==true||!Array.isArray(a.rows)||!a.metric||a.unit!==(key==="FTP"?"W":"kg"))return "unavailable";
 if(!a.rows.length)return "empty";
 let latest="",values=new Set();
 for(const r of a.rows){
  if(r.restriction)return "restricted";
  if(!day(r.date_start)||r.date_start<start||r.date_start>cutoff||r.item!==a.metric||r.user!==account||r.unit!==a.unit||!positive(r.value))return "ambiguous";
  if(r.date_start>latest){latest=r.date_start;values=new Set()}
  if(r.date_start===latest)values.add(r.value);
 }
 return values.size===1?"dated":"conflict";
}
function lapRecord(r,a,context){
 if(!a||a.linked!==true||a.lapRestriction||!Array.isArray(a.laps)||a.account!==context.account||a.activity?.id!==r.training_id||a.activity?.user!==context.account||a.activity?.sport!==context.sport||a.activity?.date_start!==r.date||a.activity?.source!==r.source||a.activity?.duration?.unit!=="s"||!positive(a.activity?.duration?.value)||a.activity.duration.value<r.inner_val||a.activity.restriction)
    return {state:"unavailable",exactDuration:0,mean:0,withZeros:0,both:0,incomplete:0,disagreement:0};
 let exactDuration=0,mean=0,withZeros=0,both=0,incomplete=0,disagreement=0,unverifiedDuration=0;
 for(const l of a.laps){
  // Only device laps, whose scalar duration in seconds is documented in Nolio's Get Training Info API.
  if(l.source!=="device"||!positive(l.duration)){unverifiedDuration++;continue}
  if(l.duration!==r.inner_val)continue;
  exactDuration++;
  const m=l.stats?.watts_avg,z=l.stats?.watts_avg_with_zeros,validM=watts(m),validZ=watts(z);
  if(!validM||!validZ)incomplete++;
  const eqM=validM&&m.value===r.value,eqZ=validZ&&z.value===r.value;
  mean+=Number(eqM);withZeros+=Number(eqZ);both+=Number(eqM&&eqZ);
  if(validM&&validZ&&eqM!==eqZ)disagreement++;
 }
 const state=both>1?"multiple":both===1?"unique":exactDuration?"no_unambiguous_match":unverifiedDuration?"duration_unverified":"no_exact_duration";
 return {state,exactDuration,mean,withZeros,both,incomplete,disagreement,unverifiedDuration};
}
export function audit(input){
 if(!Array.isArray(input)||input.length!==2||new Set(input.map(x=>x.context)).size!==2||input.some(x=>!["route","trainer"].includes(x.context)||typeof x.account!=="string"||!x.sport||!Array.isArray(x.records)||x.records.length!==4||!Array.isArray(x.activities)||!Array.isArray(x.anchors)))throw Error("Invalid frozen sample");
 const result={contexts:2,windows:0,activities:0,laps:0,states:{},duration:{},matches:{meanWindows:0,withZerosWindows:0,bothWindows:0,exactDurationWindows:0,exactDurationLaps:0,meanLaps:0,withZerosLaps:0,bothLaps:0,incompleteStats:0,discordantConventions:0,unverifiedDurationLapsPerWindow:0},anchors:{FTP:{},POIDS:{}},joint:{datedPair:0,threeUnique:0,threeAny:0,threeAnyAndFTP:0,protocolAttested:0,eligibleNative:0},scientificAdmission:false,prescriptionAllowed:false,externalPayload:null};
 const activities=new Set();
 for(const c of input){
  if(c.activities.some(a=>activities.has(a.activity?.id)||!a.activity?.id))throw Error("Shared/invalid activity");
  for(const a of c.activities){activities.add(a.activity.id);result.activities++;result.laps+=Array.isArray(a.laps)?a.laps.length:0}
  let windows={};
  for(const n of wins){
   const rec=c.records.filter(r=>r.inner_val===n);if(rec.length!==1)throw Error("Window conflict");const r=rec[0];
   if(r.record_type!=="time"||r.cat!=="ppr"||r.sport_id!==c.sport||label(r.unit)!=="W"||!positive(r.value)||!day(r.date)||r.date<start||r.date>end||!r.training_id||!r.source||r.restriction)throw Error("Invalid record");
   const links=c.activities.filter(a=>a.activity?.id===r.training_id);
   const v=lapRecord(r,links.length===1?links[0]:null,c);
   windows[n]=v;result.windows++;result.states[v.state]=(result.states[v.state]??0)+1;
   let d=result.duration[n]??={windows:0,exactDuration:0,both:0,mean:0,withZeros:0};d.windows++;d.exactDuration+=Number(v.exactDuration>0);d.both+=Number(v.both>0);d.mean+=Number(v.mean>0);d.withZeros+=Number(v.withZeros>0);
   let m=result.matches;m.meanWindows+=Number(v.mean>0);m.withZerosWindows+=Number(v.withZeros>0);m.bothWindows+=Number(v.both>0);m.exactDurationWindows+=Number(v.exactDuration>0);
   m.exactDurationLaps+=v.exactDuration;m.meanLaps+=v.mean;m.withZerosLaps+=v.withZeros;m.bothLaps+=v.both;m.incompleteStats+=v.incomplete;m.discordantConventions+=v.disagreement;m.unverifiedDurationLapsPerWindow+=v.unverifiedDuration??0;
  }
  const earliest=c.records.map(r=>r.date).sort()[0];
  const states={};for(const key of ["FTP","POIDS"]){let a=c.anchors.filter(a=>a.key===key);let state=anchor(a.length===1?a[0]:null,earliest,c.account,key);states[key]=state;result.anchors[key][state]=(result.anchors[key][state]??0)+1}
  result.joint.datedPair+=Number(states.FTP==="dated"&&states.POIDS==="dated");
  const threeAny=[30,60,300].every(n=>windows[n].both>0),threeUnique=[30,60,300].every(n=>windows[n].both===1);
  result.joint.threeAny+=Number(threeAny);result.joint.threeUnique+=Number(threeUnique);result.joint.threeAnyAndFTP+=Number(threeAny&&states.FTP==="dated");
  // No maximality or past availability proof is carried by this connector scope.
 }
 return result;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{process.stdout.write(JSON.stringify(audit(JSON.parse(readFileSync(0,"utf8"))))+"\n")}catch{process.stderr.write("Invalid or conflicting input; no aggregate emitted.\n");process.exitCode=1}
}
