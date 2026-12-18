import assert from "node:assert/strict";
import test from "node:test";
import { assessRecord, checkActivity, routeHistory } from "./nolioSourcedRecord.mjs";

const spec = {sportsRead: true, sport: "test-bike", count: 1, category: "ppr", available: true};
const row = {training_id: "trn_synthetic", cat: "ppr", record_type: "time", sport_id: "test-bike",
  unit: {untrusted_text: "W"}, date: "2026-10-01", value: 100, inner_val: 1200};
const response = {has_more: false, data: [row]};

test("a dated 20-minute effort supports its own description", () => {
  assert.equal(assessRecord(spec, response), "sourced");
  assert.equal(routeHistory("sourced", "describe_20min"), "describe_observation");
  const running = {...row, cat: "par", unit: "s/km", sport_id: "test-run"};
  assert.equal(assessRecord({...spec, category: "par", sport: "test-run"}, {...response, data: [running]}), "sourced");
});

test("incomplete or restricted provenance cannot authorise an observation", () => {
  assert.equal(assessRecord(spec, null), "unavailable");
  assert.equal(assessRecord(spec, {...response, restriction: "withheld"}), "unavailable");
  assert.equal(assessRecord(spec, {...response, has_more: true}), "unavailable");
  assert.equal(assessRecord(spec, {...response, data: []}), "empty");
  assert.equal(assessRecord({...spec, count: 0}, null), "sport_absent");
  for (const change of [{unit: "kg"}, {cat: "par"}, {inner_val: 300}, {date: "2026-11-31"},
    {date: "2026-12-18"}, {sport_id: "test-run"}, {value: NaN}, {training_id: ""}]) {
    assert.equal(assessRecord(spec, {...response, data: [{...row, ...change}]}), "incomplete");
  }
});

test("reserved case must link to the same realised activity", () => {
  const activity = {id: row.training_id, user: "test-account", sport: spec.sport, date_start: row.date};
  assert.equal(checkActivity(row, activity, "test-account"), "matched");
  for (const change of [{id: "other"}, {sport: "other"}, {date_start: "2026-10-02"}, {user: "other"}]) {
    assert.equal(checkActivity(row, {...activity, ...change}, "test-account"), "conflict");
  }
  assert.equal(checkActivity(row, null, "test-account"), "unavailable");
});

test("testing is targeted to an explicit question after existing references are searched", () => {
  assert.equal(routeHistory("empty", "describe_20min", "reviewed_no_matching_reference"), "search_existing_activity");
  assert.equal(routeHistory("sourced", "cycling_sprint_lactate"), "search_existing_reference");
  assert.equal(routeHistory("empty", "cycling_sprint_lactate", "reviewed_no_matching_reference"), "review_targeted_sprint_lactate_test");
  assert.equal(routeHistory("sourced", "cycling_sprint_lactate", "documented_matching_protocol"), "review_existing_reference");
  assert.equal(routeHistory("sourced", "cycling_sprint_lactate", true), "search_existing_reference");
  for (const state of ["unavailable", "conflict", "incomplete"]) {
    assert.equal(routeHistory(state, "cycling_sprint_lactate", "reviewed_no_matching_reference"), "verify_source");
  }
  for (const request of ["plan", "quantitative_vlamax", "tte", "rank_limiters"]) {
    assert.equal(routeHistory("sourced", request, "reviewed_no_matching_reference"), "locked");
  }
});
