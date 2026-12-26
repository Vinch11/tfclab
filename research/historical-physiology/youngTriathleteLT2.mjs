// Stage 67 research-only: published aggregate statistics, no records.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
export function rmseFromLoa(n,d,h,round=.05){
 if(!Number.isInteger(n)||n<2||![d,h,round].every(Number.isFinite)||h<0||round<0)throw new RangeError('invalid moments');
 const val=(b,w)=>Math.hypot(b,Math.sqrt((n-1)/n)*w/1.96);
 return {rmse:val(d,h),rounded:[val(Math.max(0,Math.abs(d)-round),Math.max(0,h-round)),val(Math.abs(d)+round,h+round)]};
}
export function olsRmse(n,s,r2){
 if(!Number.isInteger(n)||n<2||!Number.isFinite(s)||s<0||!Number.isFinite(r2)||r2<0||r2>1)throw new RangeError('invalid OLS');
 const val=(sd,r)=>sd*Math.sqrt((n-1)/n*(1-r));
 return {rmse:val(s,r2),rounded:[val(Math.max(0,s-.5),Math.min(1,r2+.0005)),val(s+.5,Math.max(0,r2-.0005))]};
}
// If common submaximal linear fit O(P)=a+bP is used, fraction times peak
// cancels to O(P); model then needs already-known reference P.
export function anchoredEstimate(P,x,a,b){
 if(![P,x,a,b].every(Number.isFinite)||P<=0||x<=0||a+b*x<=0||a+b*P<=0)throw new RangeError('invalid inputs');
 return x*(a+b*P)/(a+b*x);
}
export function run(){
 const abs=[[-9.3,14.6],[-4.1,10.9],[-3.4,5.8]].map(([d,h])=>rmseFromLoa(83,d,h));
 const rel=[[83,[-4.2,6.4],[-1.9,4.8],[-1.5,2.5]],[61,[-4.7,6],[-1.8,4.6],[-1.4,2.5]],[22,[-2.3,5.5],[-2.1,5.8],[-1.9,2.5]]].map(([n,...rows])=>rows.map(([d,h])=>rmseFromLoa(n,d,h)));
 const ols=[[83,49,.855,.942,.991],[61,51,.852,.941,.990],[22,25,.568,.862,.981]].map(([n,s,...rows])=>rows.map(r=>olsRmse(n,s,r)));
 const reduction=abs.slice(1).map(a=>({w:abs[0].rmse-a.rmse,percent:100*(1-a.rmse/abs[0].rmse)}));
 assert.equal(rmseFromLoa(2,3,0,0).rmse,3);
 assert.ok(abs[0].rounded[0]>10);
 assert.ok(abs[1].rounded[1]<10&&abs[2].rounded[1]<10);
 assert.equal(olsRmse(10,10,1).rmse,0);
 assert.ok(Math.abs(anchoredEstimate(200,180,0,13)-200)<1e-10);
 assert.ok(Math.abs(anchoredEstimate(200,180,500,10)-200-500*(180-200)/(500+1800))<1e-10);
 assert.throws(()=>anchoredEstimate(200,0,0,13),RangeError);
 console.log(JSON.stringify({assertions:7,abs,rel,ols,reduction},null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)run();
