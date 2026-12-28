/** Research-only tests of consultation provenance, not physiological validation. */
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {reviewCurrentGIndexHistoryCase,HISTORY_REVIEW_CONFIG} from "./gIndexProvisionalHistoryReview.mjs";
import {projectGIndexHistoryReview} from "./signatureCoachPresentation.mjs";
const clone=structuredClone;
const make=()=>{
 const envelope={reviewDate:"2026-12-28",retrievedDate:"2026-12-28",dateFrom:"2026-12-18",dateTo:"2026-12-27"};
 return {...envelope,dossier:{subject:"usr_fixture",contexts:Object.entries(HISTORY_REVIEW_CONFIG).map(([context,d])=>{
  const sport="spt_fixture_"+context;
  return {context,sport,scope:"ready",catalogWindows:d.windows,
   query:{retrievedDate:envelope.retrievedDate,dateFrom:envelope.dateFrom,dateTo:envelope.dateTo,sport,category:d.cat,axis:"time",top:1,windows:d.windows},
   response:{ok:true,has_more:false,data:[]},calendars:{},details:{}};
 })}};
};
function add(x,i,n,day,id){
 const c=x.dossier.contexts[i],d=HISTORY_REVIEW_CONFIG[c.context],training_id="trn_fixture_"+id;
 const record={record_type:"time",cat:d.cat,inner_val:n,sport_id:c.sport,unit:d.unit,value:500,date:day,training_id,source:"synthetic"};
 const activity={id:training_id,user:x.dossier.subject,sport:c.sport,date_start:day,source:"synthetic",duration:{value:600,unit:"s"}};
 c.response.data.push(record);c.calendars[day]??={ok:true,complete:true,matches:[]};c.calendars[day].matches.push(activity);
 c.details[training_id]={ok:true,restricted:false,detail:clone(activity)};
 return training_id;
}
const call=x=>spawnSync(process.execPath,[fileURLToPath(new URL("./gIndexProvisionalHistoryAudit.mjs",import.meta.url)),"--current-manual-case"],{input:JSON.stringify(x),encoding:"utf8"});
const cell=(x,i,n)=>reviewCurrentGIndexHistoryCase(x).contexts[i].cells.find(z=>z.durationSec===n);
test("inclusive start/end with exact provenance and deterministic guarded projection",()=>{
 const x=make();add(x,0,15,x.dateFrom,"a");add(x,0,300,x.dateTo,"b");
 const r=reviewCurrentGIndexHistoryCase(x),p=projectGIndexHistoryReview(r);
 assert.equal(cell(x,0,15).observation.date,x.dateFrom);assert.equal(cell(x,0,300).observation.date,x.dateTo);
 assert.equal(p.profile,"Indéterminé");assert.equal(p.objectiveFit,"Non évaluée");assert.equal(p.prescriptionAllowed,false);
 assert.equal(p.manualReviewOnly,true);assert.equal(p.externalPayload,null);assert.match(p.consultation.note,/pas une preuve/);
 assert.equal(p.consultation.declaredReviewDate,x.reviewDate);assert.ok(!/trn_|usr_|spt_/.test(JSON.stringify(p)));
 const a=call(x),b=call(x);assert.equal(a.status,0,a.stderr);assert.equal(a.stdout,b.stdout);assert.deepEqual(JSON.parse(a.stdout),p);
});
test("outside-period records are never shown",()=>{
 const x=make();add(x,0,15,"2026-12-17","a");add(x,0,300,"2026-12-28","b");
 for(const n of [15,300]){assert.equal(cell(x,0,n).state,"incomplete");assert.equal(cell(x,0,n).observation,null);}
 assert.equal(projectGIndexHistoryReview(reviewCurrentGIndexHistoryCase(x)).rows[0].cells[0].observation,null);
});
for(const [field,value] of [["reviewDate","2026-12-27"],["retrievedDate","2026-12-29"],["dateTo","2026-12-28"],["dateTo","2026-12-29"],["dateFrom","2026-12-30"],["dateFrom","2026-02-30"]]){
 test("invalid consultation "+field+" "+value,()=>{
  const x=make();x[field]=value;assert.throws(()=>reviewCurrentGIndexHistoryCase(x));assert.notEqual(call(x).status,0);
 });
}
for(const [field,value] of [["dateTo","2026-12-26"],["sport","spt_other"],["windows",[15,300]],["category","par"],["top",2],["axis","distance"],["retrievedDate","2026-12-27"]]){
 test("query mismatch "+field,()=>{const x=make();x.dossier.contexts[0].query={...x.dossier.contexts[0].query,[field]:value};assert.throws(()=>reviewCurrentGIndexHistoryCase(x));});
}
test("restrictions, wrong subject, truncated result never emit observations",()=>{
 const x=make(),a=add(x,0,15,x.dateFrom,"a"),b=add(x,0,30,x.dateFrom,"b");
 x.dossier.contexts[0].details[a].detail.restriction=true;
 x.dossier.contexts[0].details[b].detail.user="usr_other";
 assert.equal(cell(x,0,15).state,"unavailable");assert.equal(cell(x,0,15).observation,null);
 assert.equal(cell(x,0,30).state,"conflict");assert.equal(cell(x,0,30).observation,null);
 x.dossier.contexts[0].response.has_more=true;assert.equal(cell(x,0,30).state,"unavailable");
});
test("projector rejects falsified window or date and cannot unlock",()=>{
 const x=make();add(x,0,15,x.dateFrom,"a");const r=reviewCurrentGIndexHistoryCase(x);
 for(const mutate of [r=>r.reviewWindow.dateFrom="2026-12-19",r=>r.reviewWindow=null,r=>r.prescriptionAllowed=true,r=>r.contexts[0].cells[0].observation.date="2026-12-28"]){
  const copy=clone(r);mutate(copy);assert.throws(()=>projectGIndexHistoryReview(copy));
 }
});
test("unavailable context and missing catalog window are distinct, not physiological absence",()=>{
 const x=make();x.dossier.contexts[0].scope="unavailable";x.dossier.contexts[1].catalogWindows=[];
 assert.equal(cell(x,0,15).state,"unavailable");assert.equal(cell(x,1,15).state,"window_absent");
});
