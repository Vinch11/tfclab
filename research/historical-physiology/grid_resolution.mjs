// Offline research replay. Pass the directory containing the two pinned bundles.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";

const require = createRequire(import.meta.url);
const bundles = resolve(process.argv[2]);
const {fitBikeOnNolio} = require(resolve(bundles, "lab/nolioCalibration.cjs"));
const {generateMaderPowerDurationCurve} = require(resolve(bundles, "v2/maderPowerDurationCurve.cjs"));
const weight = 75;
const cent = value => Math.round(100 * value);
const straddles = (lo, hi) => lo < 38 && hi > 38;
const close = (values, target) => values.length === target.length &&
  values.every((w, j) => 100 * Math.abs(w - target[j]) <= 2 * target[j]);
assert(!straddles(38, 40) && !straddles(36, 38) && straddles(37, 39));
assert(close([98, 102], [100, 100]) && !close([103], [100]));

function run(durations) {
  function curve(vo2, c) {
    return generateMaderPowerDurationCurve({vo2max:vo2, vlamax:c/100, weight}, durations)
      .points.map(p => p.powerWatts);
  }
  const bank = [];
  for (let vo2 = 51; vo2 <= 69; vo2 += 0.5) {
    for (let c = 15; c <= 90; c++) bank.push({vo2, c, watts:curve(vo2,c)});
  }
  const ambiguous = [], mismatches = [], exact = [], nonzeroFit = [], primary = [], witnesses = [];
  for (let c = 15; c <= 90; c++) {
    const watts = curve(60,c);
    const points = durations.map((durationSec,i) => ({durationSec,value:watts[i],date:null}));
    const fit = fitBikeOnNolio({poids:weight,vo2max:60,vlamaxEffectif:{value:null}},points);
    assert.deepEqual(fit.points.map(p=>p.durationSec), durations);
    const target = fit.points.map(p=>p.fitted);
    if (!watts.every((w,i) => w === target[i])) nonzeroFit.push(c);
    const stable = [cent(fit.sensitivity.vlaMin),cent(fit.sensitivity.vlaMax)];
    const candidates = bank.filter(p => close(p.watts,target));
    const lo = candidates.reduce((x,y) => y.c < x.c ? y : x);
    const hi = candidates.reduce((x,y) => y.c > x.c ? y : x);
    if (straddles(...stable)) ambiguous.push(c);
    if (straddles(...stable)) witnesses.push({c,watts,lo,hi});
    if (stable[0] !== lo.c || stable[1] !== hi.c) mismatches.push({c,stable,independent:[lo.c,hi.c]});
    const identical = candidates.filter(p => p.watts.every((w,i)=>w===target[i]));
    if (straddles(Math.min(...identical.map(p=>p.c)),Math.max(...identical.map(p=>p.c)))) exact.push(c);
    if ([35,41].includes(c)) primary.push({c,watts,stable,lo,hi});
  }
  const primaryClose = close(primary[0].watts,primary[1].watts) && close(primary[1].watts,primary[0].watts);
  return {durations,profiles:76,ambiguous,exact,nonzeroFit,mismatches,primary,primaryClose,witnesses};
}
console.log(JSON.stringify([[30,60,300,1200],[30,60,90,120,180,300,600,900,1200]].map(run)));
