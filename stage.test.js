import test from "node:test";
import assert from "node:assert/strict";
import { Run, point, notes, finish, clamp } from "./stage.js";
test("brake and steer through the route with no impacts", () => {
  const r = new Run();
  let maxD = 0;
  for (let i = 0; i < 36000 && r.times.length < 3; i++) {
    const look = 6 + 0.37 * r.u,
      p = point(r.s + look);
    const error = Math.atan2(p.x - r.x, p.y - r.y) - r.a;
    const turn = clamp(
      (((Math.atan2(Math.sin(error), Math.cos(error)) * 5.1) / look) *
        (1 + 0.004 * r.u * r.u)) /
        0.55,
      -1,
      1,
    );
    let target = 28;
    for (const n of notes)
      if (n.end > r.s)
        target = Math.min(
          target,
          Math.sqrt(n.r * 4.2 + Math.max(0, n.start - r.s - 7) * 9),
        );
    r.step(1 / 120, {
      turn,
      gas: +(r.u < target),
      brake: +(r.u > target + 0.6),
    });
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
