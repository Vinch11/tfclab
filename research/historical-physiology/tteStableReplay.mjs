// Run with Node and an externally bundled src/lib/tteEffectif.ts from
// 0a6807661746c5e683b29ade2ce43987c4c84688. No production imports in the app.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { computeTTEEffectif } = createRequire(import.meta.url)(resolve(process.argv[2]));
const profile = { sport: "bike", objectif: "Cyclisme", tte_mode: null, age: null };
const predict = ftp => computeTTEEffectif({ ...profile, ftp });
let grid = 0;
for (let q = 4; q <= 3200; q++) {
  const ftp = q / 4;
  const result = predict(ftp);
  assert.equal(result.source, "estimated");
  assert.equal(result.confidence, 0.5);
  assert.equal(result.tte_min, Math.max(35, Math.min(60, Math.round(35 + (ftp - 200) * 0.05))));
  grid++;
}
assert.equal(predict(null).source, "unknown");
assert.equal(computeTTEEffectif({ ...profile, ftp: 240, sport: "run" }).source, "unknown");
assert.equal(computeTTEEffectif({ ...profile, ftp: 240, tte_mode: "OBSERVED", tte_observed_min: 57 }).tte_min, 57);

function bounds(n, watts, sdWatts, tte, sdTte, wattTolerance, timeTolerance) {
  const pop = Math.sqrt((n - 1) / n);
  const aLo = 25 + 0.05 * (watts - wattTolerance);
  const aHi = 25 + 0.05 * (watts + wattTolerance);
  const s = 0.05 * (sdWatts + wattTolerance) * pop;
  const lowPart = m => Math.max(0, m);
  const highPart = m => (m + Math.hypot(m, s)) / 2;
  const predLo = Math.max(35, aLo + lowPart(35 - aHi) - highPart(aHi - 60) - 0.5);
  const predHi = Math.min(60, aHi + highPart(35 - aLo) - lowPart(aLo - 60) + 0.5);
  const yLo = tte - timeTolerance;
  const yHi = tte + timeTolerance;
  const bias = [predLo - yHi, predHi - yLo];
  const sdYLo = Math.max(0, sdTte - timeTolerance) * pop;
  const sdYHi = (sdTte + timeTolerance) * pop;
  const absBiasFloor = Math.max(0, bias[0], -bias[1]);
  const sdPredMax = Math.min(12.5, s + 0.5);
  return { predLo, predHi, bias, sdPredMax,
    rmseFloor: Math.hypot(absBiasFloor, Math.max(0, sdYLo - sdPredMax)),
    comparator: [Math.hypot(Math.max(0, yLo - 44, 44 - yHi), sdYLo),
      Math.hypot(Math.max(Math.abs(yLo - 44), Math.abs(yHi - 44)), sdYHi)] };
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / (a.length - 1));
const inside = (x, lo, hi) => assert.ok(lo - 1e-8 <= x && x <= hi + 1e-8);
for (const w of [[100, 100, 100], [709, 710, 711], [1, 200, 237, 498, 800], [209, 210, 211]]) {
  const y = w.map((_, i) => 25 + 11 * i);
  const p = w.map(x => predict(x).tte_min);
  const b = bounds(w.length, mean(w), sd(w), mean(y), sd(y), 0, 0);
  inside(mean(p), b.predLo, b.predHi);
  inside(sd(p) * Math.sqrt((w.length - 1) / w.length), 0, b.sdPredMax);
  const rmse = arr => Math.sqrt(mean(y.map((v, i) => (v - arr[i]) ** 2)));
  assert.ok(b.rmseFloor <= rmse(p) + 1e-8);
  inside(rmse(y.map(() => 44)), ...b.comparator);
}
console.log(JSON.stringify({ grid, cohort: bounds(23, 236, 38, 50.9, 15.7, 0.5, 0.05) }, null, 2));
