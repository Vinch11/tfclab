// Aggregate-only de Lange et al. 2025, doi:10.14814/phy2.70302, results 3.1/3.2 and Table 2
import assert from 'node:assert/strict';
export function pairedBounds(n,m1,s1,m2,s2,half=0) {
  if(!Number.isInteger(n)||n<2||![m1,s1,m2,s2,half].every(Number.isFinite)||s1<0||s2<0||half<0) throw new RangeError('invalid moments');
  const bias=[m1-m2-2*half,m1-m2+2*half];
  const absmin=bias[0]*bias[1]<=0?0:Math.min(...bias.map(Math.abs));
  const absmax=Math.max(...bias.map(Math.abs));
  const sdmin=Math.max(0,Math.abs(s1-s2)-2*half);
  const sdmax=s1+s2+2*half;
  return {bias,maeLower:absmin,rmse:[Math.hypot(absmin,Math.sqrt((n-1)/n)*sdmin),Math.hypot(absmax,Math.sqrt((n-1)/n)*sdmax)]};
}
export function constantError(n,goal,mean,sd) {
  if(!Number.isInteger(n)||n<2||![goal,mean,sd].every(Number.isFinite)||sd<0) throw new RangeError('invalid moments');
  return {bias:mean-goal,rmse:Math.hypot(mean-goal,Math.sqrt((n-1)/n)*sd)};
}
assert.equal(pairedBounds(5,2,1,2,1).rmse[0],0);
assert.deepEqual(pairedBounds(2,2,0,1,0).rmse,[1,1]);
assert.equal(constantError(5,3,3,0).rmse,0);
assert.throws(()=>pairedBounds(1,1,1,1,1),RangeError);
assert.throws(()=>constantError(5,1,1,-1),RangeError);
const goals=[[90,7.5,2.5],[80,15,5],[75,10,15],[75,10,15]];
const TAPER=[[[83.6,9.5],[12.8,6.1],[3.7,3.8]],[[80.1,4.5],[14.9,2.7],[5.1,3.3]],[[76.9,4.4],[13,4.1],[10.2,2.5]],[[73.5,6.5],[14.4,4.8],[12.1,5.3]]];
const CON=[[[84.4,5.3],[11.5,3.9],[4.1,1.9]],[[77.4,5.4],[16.7,3.6],[5.7,2.0]],[[73.9,3.6],[13.7,2.3],[12.4,2.8]],[[75.4,2.8],[11.7,3.4],[12.9,1.5]]];
// Table 2 CON zone 3 phase II SD must match source exactly; see source table.
const rows=Object.entries({TAPER,CON}).flatMap(([group,v])=>v.flatMap((z,i)=>z.map(([mean,sd],j)=>({group,phase:i+1,zone:j+1,goal:goals[i][j],mean,sd,...constantError(group==='TAPER'?8:7,goals[i][j],mean,sd)}))));
assert.equal(rows.length,24);
const relatives=pairedBounds(15,-8.3,9.3,-14.2,14.4,.05);
const reduction=constantError(8,50,47.4,6.1);
console.log(JSON.stringify({relatives,reduction,rows},null,2));
