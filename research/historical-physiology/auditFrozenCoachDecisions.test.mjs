import { test } from "node:test";
import assert from "node:assert/strict";
import { auditDecisions } from "./auditFrozenCoachDecisions.mjs";
const day = d => "2026-01-" + String(d).padStart(2, "0") + "T12:00:00Z";
const shared = { subject: "synthetic-A", sport: "bike", version: "fixture-v1", objective: "fixture" };
const f = { ...shared, id: "baseline", evidenceRef: "freeze", action: "rank", firstPriority: "A", developer: "dev",
  cutoff: day(1), sealedAt: day(3), criterion: { metric: "duration", unit: "min", protocol: "protocol-A", lower: 35, upper: 45 } };
const r = { ...shared, baselineId: f.id, reviewer: "reader", firstPriority: "A", cutoff: f.cutoff,
  sealedAt: day(2), disclosedAt: day(4), evidenceRef: "ref" };
const o = { ...shared, baselineId: f.id, performedAt: day(5), recordedAt: day(6), value: 40,
  metric: "duration", unit: "min", protocol: "protocol-A", evidenceRef: "trace" };
test("retains abstentions and distinguishes rank from follow-up", () => {
  const actual = auditDecisions([f, { ...f, id: "abstention", action: "abstain" }], [r], [o]);
  assert.deepEqual(actual, { frozen: 2, abstained: 1, invalid: 0, pendingReview: 0, rankComparable: 1,
    rankAgree: 1, pendingOutcome: 0, outcomeComparable: 1, withinCriterion: 1 });
  const missed = auditDecisions([f], [{ ...r, firstPriority: "B" }], [{ ...o, value: 58 }]);
  assert.equal(missed.rankAgree + missed.withinCriterion, 0);
  assert.equal(missed.rankComparable + missed.outcomeComparable, 2);
});
test("rejects duplicated freezes, ambiguous reviews, duplicate outcomes and unverifiable dates", () => {
  assert.equal(auditDecisions([f, f], [r], [o]).invalid, 2);
  assert.equal(auditDecisions([f], [r,r], [o]).rankComparable, 0);
  assert.equal(auditDecisions([f], [r], [o,o]).outcomeComparable, 0);
  assert.equal(auditDecisions([f], [r], [o,o]).rankComparable, 0);
  assert.equal(auditDecisions([f], [r], [{ ...o, evidenceRef: r.evidenceRef }]).rankComparable, 0);
  for (const invalid of ["2026-01-03", "2026-02-31T12:00:00Z", null]) {
    assert.equal(auditDecisions([{ ...f, sealedAt: invalid }], [r], [o]).invalid, 1);
  }
});
test("blocks leakage, different scope, author and shared source", () => {
  for (const patch of [{ reviewer: f.developer }, { disclosedAt: r.sealedAt }, { cutoff: day(2) },
    { evidenceRef: f.evidenceRef }, { sealedAt: day(5), disclosedAt: day(6) }, { version: "other" },
    { sport: "run" }, { subject: "another" }]) {
    assert.equal(auditDecisions([f], [{ ...r, ...patch }], [o]).rankComparable, 0);
  }
});
test("requires compatible and dated observed endpoint independent of ranking agreement", () => {
  for (const patch of [{ metric: "distance" }, { unit: "s" }, { protocol: "different" },
    { value: null }, { performedAt: f.sealedAt }, { recordedAt: day(4) }, { subject: "other" }]) {
    assert.equal(auditDecisions([f], [r], [{ ...o, ...patch }]).outcomeComparable, 0);
  }
  assert.equal(auditDecisions([f], [], [o]).outcomeComparable, 1);
  assert.equal(auditDecisions([f], [r], []).rankComparable, 1);
});
