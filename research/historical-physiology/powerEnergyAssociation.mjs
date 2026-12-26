// Research only: conditional reconstruction of in-sample OLS residuals.
// Wang et al. 2026 DOI 10.1186/s13102-026-02316-1, tables 3/4.
// Numeric facts only. Not a fitted TFCL model; no individual records.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
export function reconstruct(n,s,r,tol=.02,round=.005) {
  if(!Number.isInteger(n)||n<3||![s,r,tol,round].every(Number.isFinite)||s<0||Math.abs(r)>1||tol<=0||round<0) throw new RangeError('invalid moments');
  const factor=Math.sqrt((n-1)/n), abs=Math.abs(r);
  const calc=(sd,rr)=>sd*factor*Math.sqrt(Math.max(0,1-rr*rr));
  const req=sd=>sd*factor<=tol?0:Math.sqrt(1-(tol/(sd*factor))**2);
  return {constant:s*factor,rmse:calc(s,abs),rounded:[calc(Math.max(s-round,0),Math.min(1,abs+round)),calc(s+round,Math.max(0,abs-round))],ratio:Math.sqrt(1-abs*abs),required:[req(Math.max(0,s-round)),req(s+round)]};
}
export function run(){
 const x=[ [.38,.40,.02,.60,.25,.34], [.31,.38,-.10,.49,.31,.23] ];
 const labels=['10s-mean','10s-peak','30s-mean','30s-peak','75s-mean','75s-peak'];
 const rows=x.flatMap((group,j)=>group.map((r,i)=>({scale:j?'FFM':'W',effort:labels[i],...reconstruct(18,.11,r)})));
 const min=Math.min(...rows.map(x=>x.rounded[0])),max=Math.max(...rows.map(x=>x.rounded[1]));
 assert.ok(Math.abs(reconstruct(18,.11,0, .02,0).rmse-.11*Math.sqrt(17/18))<1e-12);
 assert.equal(reconstruct(18,.11,1,.02,0).rmse,0);
 assert.equal(reconstruct(18,.11,-.6).rmse,reconstruct(18,.11,.6).rmse);
 assert.ok(rows.every(x=>x.rounded[0]<=x.rmse&&x.rmse<=x.rounded[1]));
 assert.ok(rows.every(x=>x.rounded[0]>.02));
 assert.ok(Math.abs(reconstruct(18,.11,.6).ratio-.8)<1e-12);
 assert.throws(()=>reconstruct(18,.11,1.1),RangeError);
 console.log(JSON.stringify({assertions:7,constant:rows[0].constant,required:rows[0].required,min,max,nominalRange:[Math.min(...rows.map(x=>x.rmse)),Math.max(...rows.map(x=>x.rmse))],rows},null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)run();
