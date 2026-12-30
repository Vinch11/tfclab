import assert from "node:assert/strict";
import test from "node:test";
import {gridSupport} from "./bikeGridSupport.mjs";
const pairs = () => Array.from({length: 30}, (_, i) =>
  [[(i + 1) + "_1", "1.200"], [(i + 1) + "_2", "0.900"]]).flat();

test("only second visits contribute and an endpoint is representable", () => {
  const x = gridSupport(pairs());
  assert.equal(x.above + x.below, 0);
  assert.equal(x.meanFloor, 0);
});

test("distance uses both boundaries and allows half a printed unit", () => {
  const data = pairs();
  data[1][1] = "0.149";
  data[3][1] = "0.902";
  const x = gridSupport(data);
  assert.deepEqual([x.below, x.above, x.robust], [1, 1, 2]);
  assert.equal(x.meanFloor, 3 / 30000);
  assert.equal(x.roundedMaxFloor, 0.0015);
  assert.equal(x.roundedMeanFloor, 4 / 60000);
});

test("missing visits, duplicate keys and unsupported reference precision block analysis", () => {
  const data = pairs();
  assert.throws(() => gridSupport(data.slice(1)));
  assert.throws(() => gridSupport([...data, data[0]]));
  data[0][1] = "0.70";
  assert.throws(() => gridSupport(data));
});
