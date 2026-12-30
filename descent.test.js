import test from "node:test";
import assert from "node:assert/strict";
globalThis.location = { search: "?stage=sierra" };
const { Run, road, notes, brakeAdvice } = await import("./stage.js");
test("Sierra descent accounts for gravity during reaction and keeps slow approaches quiet", () => {
  const n = notes.find((n) => n.start === 2339);
  assert.ok(brakeAdvice(2310, 20, n));
  assert.ok(!brakeAdvice(2310, 12, n));
  assert.ok(!brakeAdvice(2240, 20, n));
});
test("matched straight braking and crossfall at 72 km/h", () => {
  const original = road.slice(0, 90);
  function trial(grade, bank = 0, gravel = false) {
    for (const p of original)
      road[p.s] = { ...p, h: p.s * grade, bank, gravel, loose: 0 };
    const r = new Run();
    r.reset(10);
    r.u = 20;
    while (r.u > 0 && r.time < 8) r.step(1 / 120, { brake: 1 });
    assert.equal(r.u, 0);
    assert.equal(r.impacts, 0);
    return [r.s - 10, r.d];
  }
  try {
    const up = trial(0.13)[0],
      flat = trial(0)[0],
      down = trial(-0.13)[0],
      loose = trial(-0.13, 0, true)[0],
      left = trial(-0.13, 0.06)[1],
      right = trial(-0.13, -0.06)[1];
    console.log({ up, flat, down, loose, left, right });
    assert.ok(up < flat && flat < down && down < loose);
    assert.ok(left < 0 && right > 0 && Math.abs(left + right) < 0.001);
  } finally {
    original.forEach((p) => (road[p.s] = p));
  }
});
