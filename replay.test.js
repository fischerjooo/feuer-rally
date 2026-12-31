import test from "node:test";
import assert from "node:assert/strict";
globalThis.location = { search: "?stage=falke" };
const { ready } = await import("./rigid.js");
await ready;
const { createCar } = await import("./car.js");
const { driveTick, ticksAt, stats, validGap, end } =
  await import("./replay.js");
test("FALKE-01 at 30 and 60 Hz reaches identical vehicle states at all 12 camera cuts", () => {
  function run(rate) {
    const car = createCar(),
      samples = [];
    car.initialWorld = car.sim.world.takeSnapshot();
    try {
      let tick = 0;
      for (let frame = 1; frame <= 60 * rate; frame++) {
        while (tick < ticksAt((frame * 1000) / rate)) driveTick(car, tick++);
        if (frame % (rate * 5) === 0)
          samples.push([
            tick,
            car.s,
            car.u,
            car.d,
            car.a,
            car.wheels.map((w) => w.omega),
          ]);
      }
      assert.equal(tick, end);
      assert.equal(car.impacts, 0);
      assert.ok(car.s > 2481);
      return samples;
    } finally {
      car.dispose();
    }
  }
  assert.deepEqual(run(30), run(60));
});
test("Benchmark reports elapsed cadence, percentiles and stalls without discarding slow frames", () => {
  for (const rate of [30, 60]) {
    const s = stats(Array(60 * rate).fill(1000 / rate));
    assert.equal(s.frames, 60 * rate);
    assert.ok(Math.abs(s.fps - rate) < 1e-6);
    assert.equal(s.over25, rate === 30 ? 1800 : 0);
  }
  const a = stats([...Array(95).fill(15), 20, 25, 35, 56, 450]);
  assert.equal(a.p95, 15);
  assert.equal(a.p99, 56);
  assert.equal(a.over25, 3);
  assert.equal(validGap(2001), false);
  assert.equal(validGap(1000), true);
  assert.equal(ticksAt(9), 1);
  assert.equal(ticksAt(60004), 7200);
});
test("Rounded 60 Hz callbacks avoid false warnings without filtering slow frames", () => {
  assert.equal(stats([16.6, 16.7, 16.7, 18]).overBudget, 1);
});
