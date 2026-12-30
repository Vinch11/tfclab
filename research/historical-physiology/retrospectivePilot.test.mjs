import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregatePilot, fitObservedRecords, mlssIdentifiabilityExample, auditInverseWithObservedMAP } from "./retrospectivePilot.mjs";

const row = (p, values, sport = "Route", ok = true) => ({
  i: 0, sport, p, ok, has_more: false,
  rows: [180, 420, 720].map((t, j) => ({
    inner_val: t, value: values[j], unit: sport === "CAP" ? "s/km" : "W", training_id: j,
  })),
});

test("exact hyperbola recovers model parameters; pace unit is converted", () => {
  const p = [180, 420, 720].map(t => 250 + 15000 / t);
  const f = fitObservedRecords(row(0, p));
  assert.ok(Math.abs(f.slope - 250) < 1e-8);
  assert.ok(Math.abs(f.reserve - 15000) < 1e-8);
  const pace = [180, 420, 720].map(t => 1000 / (4 + 200 / t));
  assert.ok(Math.abs(fitObservedRecords(row(0, pace, "CAP")).slope - 4) < 1e-8);
});
test("constant/ascending performance implies nonpositive reserve: reject", () => {
  assert.equal(fitObservedRecords(row(0, [200, 200, 200])), null);
  assert.equal(fitObservedRecords(row(0, [200, 240, 260])), null);
});
test("future observations cannot change fit; no later data is no comparison", () => {
  const initial = row(0, [330, 285, 270]);
  const a = aggregatePilot([initial, row(1, [300, 260, 250])]).Route;
  assert.equal(a.pairedDurations, 3);
  assert.equal(a.pairedAccounts, 1);
  assert.equal(aggregatePilot([initial]).Route.pairedAccounts, 0);
  const b = aggregatePilot([initial, row(1, [0, 0, 0], "Route", false)]).Route;
  assert.equal(b.modelMAE, null);
  assert.equal(b.coverage[1].unavailable, 1);
});
test("malformed units, duplicate windows and paginated queries are rejected", () => {
  const x = row(0, [330, 285, 270]); x.rows[0].unit = "kW";
  assert.equal(fitObservedRecords(x), null);
  const y = row(0, [330, 285, 270]); y.rows.push(y.rows[0]);
  assert.equal(fitObservedRecords(y), null);
  assert.equal(fitObservedRecords({ ...row(0, [330, 285, 270]), has_more: true }), null);
});
test("same session records do not count as three distinct sources", () => {
  const x = row(0, [330, 285, 270]); x.rows = x.rows.map(e => ({...e, training_id: 1}));
  const y = aggregatePilot([x]).Route.coverage[0];
  assert.equal(y.critical, 1); assert.equal(y.criticalDistinctSessions, 0);
});
test("same model MLSS is compatible with distinct VO2max and VLamax pairs", () => {
  const x = mlssIdentifiabilityExample(260, [4, 4.5, 5]);
  assert.deepEqual(x.map(e => e.forwardPower), [260, 260, 260]);
  assert.ok(x[2].vlamax - x[0].vlamax > 0.5);
});
test("documents current observed-MAP round-trip inconsistency (not a correction)", () => {
  assert.equal(auditInverseWithObservedMAP(260, 4.5, 340).forwardPower, 276);
  assert.equal(auditInverseWithObservedMAP(260, 4.5, 360.525).forwardPower, 260);
});
