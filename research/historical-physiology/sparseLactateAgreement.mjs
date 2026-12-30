// Stage 65: aggregate agreement only; not an estimator or admission gate.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

export function agreement({n,d,s,a=0.02,rounding=0.0005}) {
  if (!Number.isInteger(n)||n<2||![d,s,a,rounding].every(Number.isFinite)||s<0||a<=0||rounding<0) throw new RangeError('invalid moments');
  const dl=Math.max(0,Math.abs(d)-rounding), du=Math.abs(d)+rounding;
  const sl=Math.max(0,s-rounding), su=s+rounding;
  const rmse=(x,y)=>Math.hypot(x,Math.sqrt((n-1)/n)*y);
  const low=rmse(dl,sl), high=rmse(du,su);
  const Q=n*low**2, M=du+su*(n-1)/Math.sqrt(n);
  const minOutside=Q<=n*a*a?0:Math.min(n,Math.max(1,Math.ceil((Q-n*a*a)/(M*M-a*a)-1e-12)));
  return {rmse:rmse(d,s),rmseRounded:[low,high],maeLower:dl,loa:[d-1.96*s,d+1.96*s],minOutside,maxWithin:n-minOutside};
}
export function run() {
 const r=agreement({n:152,d:-0.019,s:0.021});
 assert.ok(r.rmseRounded[0]>0.02);
 assert.equal(r.minOutside,1);
 assert.equal(agreement({n:10,d:0,s:0,rounding:0}).minOutside,0);
 assert.equal(agreement({n:10,d:0.03,s:0,rounding:0}).minOutside,10);
 const vals=[-0.01,-0.01,-0.05,-0.05],d=vals.reduce((a,b)=>a+b)/4,s=Math.sqrt(vals.reduce((a,b)=>a+(b-d)**2,0)/3);
 const q=agreement({n:4,d,s,rounding:0});
 assert.ok(Math.abs(q.rmse-Math.sqrt(vals.reduce((a,b)=>a+b*b,0)/4))<1e-12);
 assert.ok(q.minOutside<=2);
 assert.throws(()=>agreement({n:1,d:0,s:0}),RangeError);
 console.log(JSON.stringify({assertions:7,minute5:r,polynomialIllustrative:agreement({n:152,d:0,s:0.06/1.96,rounding:0}).rmse},null,2));
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) run();
