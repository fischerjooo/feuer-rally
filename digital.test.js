import { test } from "node:test";
import assert from "node:assert/strict";
import { digital } from "./digital.js";
test("a completed sub-frame press acts only during its held interval", () => {
  const b = digital(() => 1000);
  b.put(1, "ArrowUp", 1);
  b.put(1, null, 66);
  for (let t = 1; t <= 24; t++)
    assert.equal(b.at((t * 1000) / 120)("ArrowUp"), t <= 7);
});
test("keyboard and touch ownership are independent, cancellation is idempotent", () => {
  const b = digital(() => 1000);
  b.put(7, "ArrowUp", 1);
  b.put("ArrowUp", "ArrowUp", 2);
  b.put(8, "Space", 3);
  b.put(7, null, 4);
  b.put(7, null, 5);
  assert.ok(b.at(6)("ArrowUp") && b.keys("Space"));
  b.put(8, null, 7);
  assert.ok(!b.at(8)("Space") && b.keys("ArrowUp"));
  b.put("ArrowUp", null, 9);
  assert.ok(!b.at(10)("ArrowUp"));
});
test("reset clears queued transitions plus current keys, stale pulses cannot resurrect", () => {
  const b = digital(() => 1000);
  b.put(7, "ArrowUp", 1);
  b.put(7, null, 2);
  assert.ok(!b.at(503)("ArrowUp"));
  b.put(8, "Space", 4);
  b.at(5);
  b.put(9, "KeyW", 6);
  b.clear();
  assert.ok(!b.at(7)("KeyW") && !b.keys("Space"));
});
test("presses during countdown expire, held throttle survives irregular frames until release", () => {
  const b = digital(() => 4000);
  b.put("Space", "Space", 2200);
  b.put("Space", null, 2300);
  b.put("KeyW", "KeyW", 2850);
  for (const t of [2900, 3000, 3008.33, 3083, 3299]) {
    assert.ok(b.at(t)("KeyW"));
    assert.ok(!b.keys("Space"));
  }
  b.put("KeyW", null, 3300);
  assert.ok(!b.at(3310)("KeyW"));
});
