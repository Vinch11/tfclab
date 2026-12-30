import { pathToFileURL } from 'node:url';
export function pairedMoments(n, x, y, sx, sy, r) {
  if (!Number.isInteger(n) || n < 2 || ![x,y,sx,sy,r].every(Number.isFinite) || sx<0 || sy<0 || Math.abs(r)>1) throw new RangeError('invalid moments');
  const bias=x-y;
  const sd=Math.sqrt(Math.max(0,sx*sx+sy*sy-2*r*sx*sy));
  return {bias,sd,rmse:Math.sqrt(bias*bias+(n-1)/n*sd*sd),maeLower:Math.abs(bias),loa:[bias-1.96*sd,bias+1.96*sd]};
}
export function relativeBounds() {
  // Published whole-percentage point rounded means and sample SDs.
  const nominal=[pairedMoments(16,32,47,8,9,1),pairedMoments(16,32,47,8,9,-1)];
  // Under nearest-unit rounding, |bias| ranges 14..16, SD difference
  // has infimum zero and sum has supremum 18 (endpoints conservative).
  return {nominalRMSE:[nominal[0].rmse,nominal[1].rmse],roundedRMSE:[14,Math.hypot(16,Math.sqrt(15/16)*18)],roundedMAELower:14};
}
export function results() {
  // Secondary, exploratory absolute-watt analysis: Table 2
  // r=.92 is for W changes, NOT for percentage changes.
  return {relative:relativeBounds(),absoluteExploratory:pairedMoments(16,379.1,553.2,153.9,215.9,.92)};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(results(),null,2));
