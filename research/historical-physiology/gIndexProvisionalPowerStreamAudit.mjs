// Research only — minimized local Nolio input, aggregate stdout. No network or writes.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
export function audit(input) {
  const wins=[15,30,60,300],start="2026-09-19",end="2026-12-17";
  const finite=x=>typeof x==="number"&&Number.isFinite(x);
  const own=(x,k)=>Object.prototype.hasOwnProperty.call(x??{},k);
  const day=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
  const sumstate=(o,k)=>{o[k]=(o[k]??0)+1};
  function same(a,b){
    return !!a&&!!b&&!a.restriction&&!b.restriction&&a.id===b.id&&a.user===b.user&&a.sport===b.sport&&a.date_start===b.date_start&&a.source===b.source&&a.duration?.unit==="s"&&b.duration?.unit==="s"&&finite(a.duration.value)&&a.duration.value>0&&a.duration.value===b.duration.value;
  }
  function pageOk(a,page){
    return page?.ok===true&&same(a,page.training)&&page.stream?.available===true&&!page.stream.restriction&&page.stream.units?.time==="s"&&page.stream.units?.watts==="W"&&Array.isArray(page.stream.time)&&Array.isArray(page.stream.watts)&&page.stream.time.length===page.stream.watts.length&&page.stream.time.length>0&&page.stream.time.length<=6000;
  }
  function trace(a){
    if(!a?.full?.ok||!same(a.calendar,a.full.training)||!a.full.stream?.available||a.full.stream?.restriction)return {state:"unavailable"};
    if(!pageOk(a.calendar,a.full))return {state:"schema_unverified"};
    const s=a.full.stream;let t=[],w=[],reassembled=false;
    if(s.every_nth_sample===1){
      if((own(s,"from_index")&&s.from_index!==0)||(a.pages?.length??0)!==0)return {state:"incomplete"};
      t=s.time;w=s.watts;
    }else{
      if(!Number.isInteger(s.every_nth_sample)||s.every_nth_sample<2||!Array.isArray(a.pages)||a.pages.length<1||a.pages.length>4)return {state:"incomplete"};
      for(let j=0;j<a.pages.length;j++){
        const p=a.pages[j];
        if(!pageOk(a.calendar,p)||p.stream.every_nth_sample!==1||p.stream.from_index!==j*6000||
           (j<a.pages.length-1&&p.stream.time.length!==6000))return {state:"incomplete"};
        t.push(...p.stream.time);w.push(...p.stream.watts);
      }
      if(a.pages.at(-1).stream.time.length>=6000||Math.ceil(t.length/s.every_nth_sample)!==s.time.length||
        s.time.some((v,i)=>!Object.is(v,t[i*s.every_nth_sample])||!Object.is(s.watts[i],w[i*s.every_nth_sample])))return {state:"incomplete"};
      reassembled=true;
    }
    // A verified representation, not a sensor calibration or proof of a protocol.
    if(!t.every(finite)||!w.every(x=>finite(x)&&x>=0))return {state:"missing_or_invalid",reassembled};
    if(t[0]!==0&&t[0]!==1||Math.abs(t.at(-1)-a.calendar.duration.value)>1)return {state:"duration_unverified",reassembled};
    for(let i=1;i<t.length;i++)if(t[i]-t[i-1]!==1)return {state:"non_contiguous",reassembled};
    return {state:"complete",reassembled,w};
  }
  function compare(w,n,value){
    if(w.length<n)return "too_short";
    let max=-Infinity,ties=0;
    for(let i=0;i+n<=w.length;i++){
      let total=0;for(let j=i;j<i+n;j++)total+=w[j];
      const m=total/n;
      if(!finite(m))return "nonfinite_mean";
      if(m>max){max=m;ties=1}else if(m===max)ties++;
    }
    return {exact:max===value,halfW:Number.isInteger(value)&&Math.abs(max-value)<=.5,integer:Number.isInteger(value),ties};
  }
  if(!Array.isArray(input)||input.length!==2||new Set(input.map(c=>c.context)).size!==2||
    input.some(c=>!["route","trainer"].includes(c.context)||typeof c.account!=="string"||!c.sport||!Array.isArray(c.records)||c.records.length!==4||!Array.isArray(c.activities)))throw Error("Invalid frozen sample");
  const out={contexts:2,windows:0,activities:0,reassembledActivities:0,activityStates:{},windowStates:{},byDuration:{},exactWindows:0,integerRecordWindowsEvaluated:0,halfWIntegerWindows:0,contextsAllP30P60P300Exact:0,scientificAdmission:false,prescriptionAllowed:false,externalPayload:null};
  let used=new Set();
  for(const c of input){
    const traces=new Map();
    for(const a of c.activities){
      const k=a.calendar?.id;
      if(!k||used.has(k)||a.calendar.user!==c.account||a.calendar.sport!==c.sport)throw Error("Invalid linked activity");
      used.add(k);out.activities++;let t=trace(a);traces.set(k,t);sumstate(out.activityStates,t.state);out.reassembledActivities+=Number(t.reassembled===true);
    }
    const exacts=[];
    for(const n of wins){
      let rs=c.records.filter(r=>r.inner_val===n);if(rs.length!==1)throw Error("Invalid duration");
      let r=rs[0];if(r.record_type!=="time"||r.cat!=="ppr"||r.sport_id!==c.sport||r.unit!=="W"||!finite(r.value)||r.value<=0||!day(r.date)||r.date<start||r.date>end||!r.training_id||!r.source||r.restriction)throw Error("Invalid record");
      let a=c.activities.find(a=>a.calendar.id===r.training_id);
      if(!a||a.calendar.date_start!==r.date||a.calendar.source!==r.source||a.calendar.duration?.value<n)throw Error("Record provenance conflict");
      let t=traces.get(r.training_id);out.windows++;
      let d=out.byDuration[n]??={checked:0,evaluated:0,exact:0,uniqueExact:0,multipleExact:0,integerRecordWindowsEvaluated:0,halfWInteger:0};d.checked++;
      if(t.state!=="complete"){sumstate(out.windowStates,t.state);continue}
      let m=compare(t.w,n,r.value);
      if(typeof m==="string"){sumstate(out.windowStates,m);continue}
      d.evaluated++;sumstate(out.windowStates,m.exact?"exact":"not_exact");
      if(m.exact){d.exact++;out.exactWindows++;exacts.push(n);if(m.ties===1)d.uniqueExact++;else d.multipleExact++}
      if(m.integer){d.integerRecordWindowsEvaluated++;out.integerRecordWindowsEvaluated++}
      if(m.halfW){d.halfWInteger++;out.halfWIntegerWindows++}
    }
    out.contextsAllP30P60P300Exact+=Number([30,60,300].every(n=>exacts.includes(n)));
  }
  if(out.activities!==3||out.windows!==8)throw Error("Frozen sample changed");
  return out;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try { process.stdout.write(JSON.stringify(audit(JSON.parse(readFileSync(0,"utf8"))))+"\n"); }
  catch { process.stderr.write("Invalid or conflicting input; no aggregate emitted.\n");process.exitCode=1; }
}
