import { drive } from "./driver.js";
import test from "node:test";
import assert from "node:assert/strict";
import { Run, point, notes, finish, clamp } from "./stage.js";
test("brake and steer through the route with no impacts", () => {
  const r = new Run();
  let maxD = 0;
  for (let i = 0; i < 36000 && r.times.length < 3; i++) {
    drive(r);
    maxD = Math.max(maxD, Math.abs(r.d));
  }
  console.log("splits", r.times, "max offset", maxD, "hits", r.impacts);
  assert.equal(r.s, finish);
  assert.equal(r.impacts, 0);
  assert.equal(r.times.length, 3);
  const t = r.time;
  r.step(0.01, { gas: 1 });
  assert.equal(t, r.time);
});
test("missing turn hits barrier, recovery preserves distance", () => {
  const r = new Run();
  while (!r.impacts && r.time < 20) r.step(1 / 120, { gas: 1 });
  assert.equal(r.penalty, 2);
  const s = r.s;
  r.reset();
  assert.equal(r.penalty, 7);
  assert.equal(r.u, 0);
  assert.equal(r.s, s);
});
test("gravel extends braking distance and manual gear limits speed", () => {
  function distance(s) {
    const r = new Run();
    r.reset(s);
    r.u = 15;
    for (let i = 0; i < 360 && r.u > 0; i++) r.step(1 / 120, { brake: 1 });
    assert.equal(r.u, 0);
    return r.s - s;
  }
  assert.ok(distance(490) > distance(50));
  const r = new Run();
  for (let i = 0; i < 600; i++) r.step(1 / 120, { gas: 1, manual: true });
  assert.equal(r.gear, 1);
  assert.ok(r.u < 16);
});
test("handbrake changes chassis rotation", () => {
  function yaw(slide) {
    const r = new Run();
    r.u = 16;
    for (let i = 0; i < 70; i++) r.step(1 / 120, { slide, turn: 0.6 });
    return r.a;
  }
  assert.ok(yaw(1) > yaw(0));
});
import { rocks, rut, road } from "./stage.js";
test("loose pockets slow the car and repeat exactly", () => {
  const p = road.find((p) => p.loose > 0.8);
  assert.ok(rut(p, 0.92) < -0.04);
  function coast(s) {
    const r = new Run();
    r.reset(s);
    r.u = 18;
    r.step(1 / 120);
    return r.ax + (9.81 * (point(s + 1).h - point(s).h) * 18) / 120;
  }
  assert.ok(coast(p.s) < coast(410));
  assert.equal(coast(p.s), coast(p.s));
});
test("rock impacts penalize once and leave a clear line", () => {
  assert.deepEqual(
    rocks.map((b) => b.s),
    Array.from({ length: 16 }, (_, i) => 460 + i * 46),
  );
  for (const b of rocks) {
    const p = point(b.s - 2.3),
      r = new Run();
    r.reset(p.s);
    const d = Math.sign(b.d) * (p.width + 0.8);
    r.x += d * Math.cos(p.a);
    r.y -= d * Math.sin(p.a);
    r.u = 15;
    const before = r.penalty;
    for (let i = 0; i < 25 && !r.hit; i++) r.step(1 / 120);
    assert.ok(r.hit && r.u < 6);
    for (let i = 0; i < 120; i++)
      r.step(1 / 120, { gas: 1, turn: -Math.sign(b.d) });
    assert.equal(r.penalty, before + 2);
    assert.ok(Math.abs(r.d) < p.width, [b.s, r.d, p.width].join());
  }
});

test("shoulder ripples start outside the road and stay below 35 mm", async () => {
  const { rut, road } = await import("./stage.js");
  assert.ok(road.some((p) => Math.abs(rut(p, p.width + 1)) > 0.025));
  for (const p of road) {
    assert.equal(Math.abs(rut(p, p.width)), 0);
    assert.equal(Math.abs(rut(p, p.width + 4)), 0);
    assert.ok(Math.abs(rut(p, -p.width - 1)) <= 0.034);
  }
});
