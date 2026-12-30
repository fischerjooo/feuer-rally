import test from "node:test";
import assert from "node:assert/strict";
import { impact } from "./stage.js";
const energy = (r) => r.u ** 2 + r.v ** 2 + 1.45 * r.w ** 2;
test("normal rebound loses energy, glancing contact preserves travel and rotates", () => {
  for (const rock of [false, true]) {
    for (let i = -90; i <= 90; i++) {
      const r = { u: 20, v: 0, w: 0, wheels: [] },
        a = Math.PI + (i * Math.PI) / 180;
      impact(r, a, rock);
      assert.ok(energy(r) <= 400.0001);
      if (!i) assert.ok(Math.abs(r.u + (rock ? 2.8 : 5.2)) < 0.001);
      if (i === 80) assert.ok(r.u > 17 && Math.abs(r.w) > 1);
    }
  }
});
for (const route of ["", "saarijarvi", "sierra"]) {
  globalThis.location = { search: "?stage=" + route };
  const { Run, point } = await import("./stage.js?" + route);
  test(
    (route || "Kesselpass") +
      " shoulder launch, side impact, reverse and recovery",
    () => {
      function spawn(side, yaw) {
        const r = new Run();
        r.reset(1000);
        const p = point(r.s);
        r.d = side * (p.width + 0.7);
        r.x += r.d * Math.cos(p.a);
        r.y -= r.d * Math.sin(p.a);
        r.a += yaw;
        return r;
      }
      for (const side of [-1, 1]) {
        const car = spawn(side, 0);
        for (let i = 0; i < 240; i++)
          car.step(1 / 120, { gas: 1, turn: -side * 0.25 });
        assert.ok(car.s > 1001, car.s);
        const r = spawn(side, (side * Math.PI) / 2);
        r.u = 12;
        for (let i = 0; i < 120; i++) r.step(1 / 120);
        assert.equal(r.impacts, 1);
        assert.equal(r.penalty, 2);
        const wall = side * r.d;
        for (let i = 0; i < 180; i++)
          r.step(1 / 120, { brake: 1, turn: side * 0.45 });
        assert.ok(r.u < 0 && side * r.d < wall - 0.6, [r.u, r.d, wall]);
        const at = r.s,
          splits = [...r.times];
        r.reset();
        assert.equal(r.s, at);
        assert.deepEqual(r.times, splits);
        assert.equal(r.penalty, 7);
        assert.equal(r.u, 0);
        assert.equal(r.d, 0);
      }
    },
  );
}
