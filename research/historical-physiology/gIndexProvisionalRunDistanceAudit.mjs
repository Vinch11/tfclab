// Research only. Input: pseudonymised linked CAP records and distance streams.
// No network or writes; output contains aggregate counts only.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const own=(x,k)=>Object.hasOwn(x??{},k);
const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function same(a,b){
 return !!a&&!!b&&!a.restriction&&!b.restriction&&a.id===b.id&&a.user===b.user&&a.sport===b.sport&&a.date_start===b.date_start&&a.source===b.source&&a.duration?.unit==="s"&&b.duration?.unit==="s"&&finite(a.duration.value)&&a.duration.value>=300&&a.duration.value===b.duration.value;
}
function pageOk(calendar,p){
 const s=p?.stream;
 return p?.ok===true&&same(calendar,p.training)&&s?.available===true&&!s.restriction&&s.units?.time==="s"&&s.units?.distance==="m"&&Array.isArray(s.time)&&Array.isArray(s.distance)&&s.time.length===s.distance.length&&s.time.length>0&&s.time.length<=6000;
}
function trace(a){
 const c=a.calendar,f=a.full;
 if(!f?.ok||!same(c,f.training)||!f.stream?.available||f.stream.restriction)return {state:"unavailable"};
 if(!pageOk(c,f))return {state:"schema_unverified"};
 const s=f.stream;let t=[],d=[],reassembled=false;
 if(s.every_nth_sample===1){
  if((own(s,"from_index")&&s.from_index!==0)||(a.pages?.length??0)!==0)return {state:"incomplete"};
  t=s.time;d=s.distance;
 }else{
  if(!Number.isInteger(s.every_nth_sample)||s.every_nth_sample<2||!Array.isArray(a.pages)||a.pages.length<1||a.pages.length>4)return {state:"incomplete"};
  for(let j=0;j<a.pages.length;j++){
   const p=a.pages[j];
   if(!pageOk(c,p)||p.stream.every_nth_sample!==1||p.stream.from_index!==j*6000||
    (j<a.pages.length-1&&p.stream.time.length!==6000))return {state:"incomplete"};
   t.push(...p.stream.time);d.push(...p.stream.distance);
  }
  if(a.pages.at(-1).stream.time.length>=6000||Math.ceil(t.length/s.every_nth_sample)!==s.time.length||
    s.time.some((v,i)=>!Object.is(v,t[i*s.every_nth_sample])||!Object.is(s.distance[i],d[i*s.every_nth_sample])))return {state:"incomplete"};
  reassembled=true;
 }
 if(!t.every(finite)||!d.every(x=>finite(x)&&x>=0))return {state:"missing_or_invalid",reassembled};
 if((t[0]!==0&&t[0]!==1)||Math.abs(t.at(-1)-c.duration.value)>1)return {state:"duration_unverified",reassembled};
 for(let i=1;i<t.length;i++){
  if(t[i]-t[i-1]!==1)return {state:"non_contiguous",reassembled};
  if(d[i]<d[i-1])return {state:"distance_nonmonotonic",reassembled};
 }
 return {state:"complete",reassembled,d};
}
function best(d,n){
 if(d.length<=n)return null;
 let max=0,where=-1,ties=0;
 for(let i=0;i+n<d.length;i++){
  const delta=d[i+n]-d[i];
  if(delta>max){max=delta;where=i;ties=1;}
  else if(delta===max)ties++;
 }
 if(!(max>0)||!finite(max))return null;
 const pace=1000*n/max;
 return finite(pace)?{pace,where,ties}:null;
}
function relation(a,b){
 if(a.ties!==1||b.ties!==1)return "ambiguous_ties";
 const s=a.where,l=b.where;
 if(s>=l&&s+15<=l+300)return "contained";
 if(Math.max(s,l)<Math.min(s+15,l+300))return "partial_overlap";
 return "disjoint";
}
const bump=(o,k)=>{o[k]=(o[k]??0)+1;};
export function audit(input){
 if(!Array.isArray(input)||input.length!==4||new Set(input.map(x=>x.account)).size!==4||new Set(input.map(x=>x.calendar?.id)).size!==4)throw Error("Frozen sample changed");
 const out={selectedAccounts:5,empty15Records:5,records300:4,activities:4,samplesComplete:0,activitiesReassembled:0,activityStates:{},windowsBothPositive:0,record300Exact:0,record300NotExact:0,integerRecord300Evaluated:0,integerHalfUnit300:0,unique300:0,unique15:0,relationAll:{},relationExact300:{},scientificAdmission:false,prescriptionAllowed:false,externalPayload:null};
 for(const a of input){
  const r=a.record,c=a.calendar;
  if(!a.account||!a.sport||!r||!c||r.record_type!=="time"||r.cat!=="par"||r.inner_val!==300||r.sport_id!==a.sport||r.unit!=="s/km"||
   !finite(r.value)||r.value<=0||!day(r.date)||r.date<"2026-09-19"||r.date>"2026-12-17"||r.training_id!==c.id||!r.source||r.restriction||
   c.user!==a.account||c.sport!==a.sport||c.date_start!==r.date||c.source!==r.source||c.restriction||c.duration?.unit!=="s"||!finite(c.duration.value)||c.duration.value<300)throw Error("Record provenance conflict");
  const t=trace(a);bump(out.activityStates,t.state);out.activitiesReassembled+=Number(t.reassembled===true);
  if(t.state!=="complete")continue;
  out.samplesComplete+=t.d.length;
  const s=best(t.d,15),l=best(t.d,300);
  if(!s||!l)continue;
  out.windowsBothPositive++;out.unique15+=Number(s.ties===1);out.unique300+=Number(l.ties===1);
  const rel=relation(s,l);bump(out.relationAll,rel);
  const exact=l.pace===r.value;
  out.record300Exact+=Number(exact);out.record300NotExact+=Number(!exact);
  if(exact)bump(out.relationExact300,rel);
  if(Number.isInteger(r.value)){out.integerRecord300Evaluated++;out.integerHalfUnit300+=Number(Math.abs(l.pace-r.value)<=0.5);}
 }
 out.documentaryCriterionMet=out.record300Exact>0;
 return out;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{process.stdout.write(JSON.stringify(audit(JSON.parse(readFileSync(0,"utf8"))))+"\n");}
 catch{process.stderr.write("Invalid or conflicting input; no aggregate emitted.\n");process.exitCode=1;}
}
