import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

const windows = [15,30,60,300];
const token = x => typeof x === 'string' && x.length > 0;
const day = x => Number.isInteger(x) && x >= 0 && x < 88; // 01/10–27/12 inclusive
const clean = r => r && r.restricted === false && r.context === 'indoor' &&
  r.category === 'ppr' && r.axis === 'time' && r.unit === 'W' &&
  Number.isFinite(r.watt) && r.watt > 0 && token(r.activity) &&
  token(r.source) && day(r.day);
const same = (a,b) => a && b && a.activity === b.activity && a.day === b.day &&
  a.context === b.context && a.source === b.source && a.owner === b.owner &&
  a.duration === b.duration && token(a.owner);
function linked(r, e, w) {
  const c=e?.calendar, d=e?.detail;
  return e?.calendarComplete === true && e?.calendarMatches === 1 &&
    c?.restricted === false && d?.restricted === false && same(c,d) &&
    c.activity === r.activity && c.day === r.day && c.context === r.context &&
    c.source === r.source && Number.isFinite(c.duration) && c.duration >= w;
}
export function auditSelfIndoorDistinctDays(input, {localDetail=false}={}) {
  if (input?.scope !== 'self' || input?.catalogVerified !== true ||
      input?.recordsComplete !== true || !Array.isArray(input.records) ||
      !Array.isArray(input.evidence) ||
      input.records.some(r=>!windows.includes(r?.window))) throw Error('incomplete or unexpected scope');
  const ev = new Map();
  for (const e of input.evidence) {
    if (!token(e?.activity) || ev.has(e.activity)) throw Error('non-unique evidence key');
    ev.set(e.activity,e);
  }
  // Fix ranks prior to detail adjudication: never skip a conflicted first pair.
  const proposals = windows.map(w=>{
    const rows = input.records.filter(r=>r.window===w);
    if (rows.length>10) throw Error('rank limit exceeded');
    const eligible = rows.filter(clean);
    const orderOk = eligible.every((r,i)=>!i || r.watt<=eligible[i-1].watt);
    const first = orderOk ? eligible[0] : undefined;
    const second = first && eligible.find(r=>r.day!==first.day && r.activity!==first.activity);
    const pair = second ? [first,second] : first ? [first] : [];
    return {w,rows,eligible,orderOk,pair};
  });
  const chosen = new Set(proposals.flatMap(p=>p.pair.map(r=>r.activity)));
  if ([...ev.keys()].some(id=>!chosen.has(id))) throw Error('unexpected evidence beyond selected ranks');
  const owners = new Set();
  for(const p of proposals) for(const r of p.pair) {
    const e=ev.get(r.activity);
    if(linked(r,e,p.w)) owners.add(e.calendar.owner);
  }
  const ownerOk = owners.size===1;
  const verified = new Set();
  const result = [], detail = [];
  for (const p of proposals) {
    const pp=p.pair, e=pp.map(r=>ev.get(r.activity));
    const links=pp.map((r,i)=>ownerOk&&linked(r,e[i],p.w));
    for(let i=0;i<pp.length;i++) if(links[i]) verified.add(pp[i].activity);
    const two=pp.length===2 && links.every(Boolean);
    const src=two && pp[0].source===pp[1].source;
    // The device label is supplementary documentary provenance, not a sensor
    // serial number or evidence of calibration. Unknown does not equal same.
    const dev=src && e.every(x=>token(x.calendar.device) &&
      x.calendar.device===x.detail.device) &&
      e[0].calendar.device===e[1].calendar.device;
    const state=!p.orderOk?'rank_conflict':!pp.length?'no_eligible_record':
      !ownerOk?'owner_unverified':!links.every(Boolean)?'evidence_unverified':
      !two?'single_day_support':!src||!dev?'source_or_device_unverified':
      'two_distinct_days_documented';
    result.push({duration:p.w,returned:p.rows.length,restricted:p.rows.filter(r=>r.restricted!==false).length,
      eligible:p.eligible.length,distinctEligibleActivities:new Set(p.eligible.map(r=>r.activity)).size,
      distinctEligibleDays:new Set(p.eligible.map(r=>r.day)).size,selected:pp.length,
      verified:links.filter(Boolean).length,twoDistinctDays:two,sameSource:src,sameDeviceLabel:dev,state});
    if (localDetail && state==='two_distinct_days_documented') detail.push({duration:p.w,
      firstW:pp[0].watt,secondW:pp[1].watt,differenceW:pp[0].watt-pp[1].watt,
      secondOverFirst:pp[1].watt/pp[0].watt});
  }
  const supported=result.filter(r=>r.state==='two_distinct_days_documented').length;
  return {version:'self-indoor-distinct-days-v1',result,selectedActivities:chosen.size,
    verifiedActivities:verified.size,durationsWithVerifiedDistinctDays:result.filter(r=>r.twoDistinctDays).length,
    supportedDurations:supported,documentaryCriterionMet:supported>=1,
    interpretation:'record_source_support_only',glycolyticProfile:'indeterminate',
    nativeReplay:false,coachingPermission:false,exportAllowed:false,
    ...(localDetail?{privateLocalContrast:detail}:{})};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2);
  if(args.some(x=>x!=='--local-detail') || args.length>1) throw Error('unsupported argument');
  const input=JSON.parse(fs.readFileSync(0,'utf8'));
  console.log(JSON.stringify(auditSelfIndoorDistinctDays(input,{localDetail:args[0]==='--local-detail'})));
}
