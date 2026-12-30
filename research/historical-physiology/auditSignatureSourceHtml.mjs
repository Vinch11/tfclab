/** Aggregate audit only. Do not write real rendered HTML to disk. */
import {buildNolioSourceReview} from "./signatureNolioSourceReview.mjs";
import {renderSignatureSourceReview} from "./signatureSourceReviewHtml.mjs";
export function auditSignatureSourceHtml(inputs) {
 const out={profiles:0,sourceRows:0,sourceActionMatched:0,nativeValuesMatched:0,emptyRowsWithoutValue:0,
   rawIdentifierLeaks:0,activeElements:0,deterministic:0};
 for(const x of inputs){
  const y=buildNolioSourceReview(x),h=renderSignatureSourceReview([y]);
  if(!y.profile)throw new Error("profile rejected");
  out.profiles++;
  if(h===renderSignatureSourceReview([y]))out.deterministic++;
  const m=y.profile.metrics.find(x=>x.id.startsWith("record_"));
  if(/<(script|form|iframe|img|link|button|input)\b/i.test(h))out.activeElements++;
  const ids=[x.account,x.subjectKey,...x.sources.flatMap(s=>[s.spec.sport,s.activity?.id,s.response?.data?.[0]?.training_id]).filter(Boolean)];
  if(ids.some(id=>h.includes(id)))out.rawIdentifierLeaks++;
  for(const s of m.sourceSearch){
   const re=new RegExp('<article data-context="'+s.context+'" data-source-state="'+s.state+'" data-action="'+s.action+'">([\\s\\S]*?)</article>');
   const a=h.match(re);out.sourceRows++;
   if(a){
    out.sourceActionMatched++;
    const v=m.observations.find(x=>x.context===s.context);
    if(v){
     if(a[1].includes('<span data-native-value>'+v.value+'</span>')&&a[1].includes('<small data-native-unit>'+v.unit+'</small>')&&
       a[1].includes('<time>'+v.date+'</time>'))out.nativeValuesMatched++;
    }else if(a[1].includes("data-no-observation")&&!a[1].includes("data-native-value"))out.emptyRowsWithoutValue++;
   }
  }
 }
 return out;
}
