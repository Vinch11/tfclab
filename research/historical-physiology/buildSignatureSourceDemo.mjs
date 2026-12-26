/** Demonstration only: deliberately fictitious values and identifiers. */
import {buildNolioSourceReview} from "./signatureNolioSourceReview.mjs";
import {renderSignatureSourceReview} from "./signatureSourceReviewHtml.mjs";
function source(sport,context,value){
 const category=sport==="run"?"par":"ppr",key="spt_demo_"+context;
 const spec={sportsRead:true,count:1,sport:key,available:true,category};
 const record={date:"2026-10-15",value,unit:sport==="run"?"s/km":"W",inner_val:1200,
  record_type:"time",cat:category,sport_id:key,training_id:"trn_demo_"+context};
 return {context,spec,scopeReviewed:true,traceKey:"ref-demo-"+context+"-trace",dependencyKey:"ref-demo-"+context+"-effort",
  response:{data:value===null?[]:[record],has_more:false},activity:value===null?null:{id:record.training_id,user:"usr_demo",sport:key,date_start:record.date}};
}
const run=buildNolioSourceReview({sport:"run",account:"usr_demo",subjectKey:"ref-demo",sources:[source("run","route",299)]});
const bike=buildNolioSourceReview({sport:"bike",account:"usr_demo",subjectKey:"ref-demo",sources:[source("bike","route",null),source("bike","trainer",231)]});
process.stdout.write(renderSignatureSourceReview([run,bike],{demo:true}));
