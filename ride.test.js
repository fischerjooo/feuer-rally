import test from "node:test";
import assert from "node:assert/strict";
globalThis.location = { search: "?stage=sierra" };
const { Run, pace, road } = await import("./stage.js");
const dt = 1 / 120;
test("pedal taps do not flash EASE at different render rates", () => {
  for (const hz of [60, 30, 15, 10, 5]) {
    for (const feather of [true, false]) {
      const r = new Run();
      r.reset(2310);
      r.u = 20;
      let cue,
        trace = [];
      for (let i = 0; i < 180 && r.s < 2339; i++) {
        const brake = +(
          i >= 58 &&
          (!feather ||
            i < 110 ||
            (i >= 116 && i < 121) ||
            (i >= 127 && i < 133))
        );
        if (i % (120 / hz) === 0) {
          const next = pace(r.s, r.u, cue, {
            brake,
            ax: r.ax,
            held: r.brakeTime,
            time: r.time,
          });
          if (next.action !== cue?.action) trace.push(next.action);
          cue = next;
        }
        r.step(dt, { brake });
      }
      assert.deepEqual(trace, feather ? ["BRAKE"] : ["BRAKE", "EASE"]);
    }
  }
});
test("settling cannot silence a new hazard or sustained overspeed", () => {
  const c = pace(2320, 15, null, { brake: 1, held: 0.4, ax: -10, time: 1 });
  assert.equal(c.action, "EASE");
  const free = { brake: 0, ax: 0, time: 1.1 };
  assert.equal(pace(2327, 15, c, free).action, "");
  for (const [s, u, p] of [
    [2321, 17, free],
    [2327, 15, { ...free, ax: 3 }],
    [2327, 15, { ...free, time: 1.5 }],
    [2470, 26, free],
  ])
    assert.equal(pace(s, u, c, p).action, "BRAKE");
});
test("independent contacts, bounded spring travel, reset and flat equilibrium", () => {
  const original = road.slice(0, 94);
  try {
    for (const p of original) road[p.s] = { ...p, h: 0, bank: 0 };
    function pass(bump) {
      road[30].h = bump;
      const r = new Run();
      r.reset(20);
      r.u = 16;
      let travel = 0,
        lo = 1,
        hi = 1,
        first = [];
      for (let i = 0; i < 400; i++) {
        r.step(dt, { gas: 0.15 });
        for (let [k, w] of r.wheels.entries()) {
          if (w.ground > 0 && first[k] === undefined) first[k] = i;
          travel = Math.max(travel, Math.abs(w.body - w.ground));
        }
        hi = Math.max(hi, r.load);
        lo = Math.min(lo, r.load);
      }
      assert.ok(r.wheels.every((w) => Math.abs(w.body) < 0.001));
      if (!bump) {
        assert.equal(travel, 0);
        assert.equal(lo, hi);
        return;
      }
      assert.ok(first[0] < first[1] && first[2] < first[3]);
      assert.ok(travel > 0.02 && travel <= 0.13 && lo < 0.99 && hi > 1.01);
      r.reset(30);
      assert.equal(r.load, 1);
      assert.ok(r.wheels.every((w) => w.body === w.ground && w.speed === 0));
      console.log({ travel, lo, hi });
    }
    pass(0);
    pass(0.08);
  } finally {
    original.forEach((p) => (road[p.s] = p));
  }
});
