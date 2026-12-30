import assert from "node:assert/strict";
import test from "node:test";
globalThis.location = { search: "?stage=sierra" };
const { Run, sierra, road, rocks, finish, notes, pace, splits, point } =
  await import("./stage.js");
const { drive } = await import("./driver.js");
test("Sierra Roja summit, cuttings and surface boundaries", () => {
  assert.ok(sierra);
  assert.equal(notes.length, 18);
  assert.deepEqual(splits, [939, 1878, 2818]);
  assert.ok(point(1462).h > 100 && point(finish).h < 10);
  for (const s of [0, 429, 1810, finish]) assert.ok(!point(s).gravel);
  for (const s of [430, 1809]) assert.ok(point(s).gravel);
  assert.equal(pace(390, 12).hazard, "GRAVEL");
  assert.equal(pace(1200, 12).hazard, "CREST");
  assert.ok(
    rocks.length &&
      rocks.every((b) => point(b.s).gravel && Math.abs(b.d) > point(b.s).width),
  );
  for (const p of road) {
    assert.ok(
      p.x > -905 + 27 && p.x < 415 - 27 && p.y < 1300 - 27 && p.y > -60 + 27,
    );
  }
});
test("SS03 clean repeat, split recovery and finish lock", () => {
  const runs = [new Run(), new Run(), new Run()];
  for (const r of runs) {
    while (r.time < 210 && r.times.length < 3) {
      drive(r);
      if (r === runs[2] && r.times.length === 1 && !r.penalty) {
        const s = r.s;
        r.reset();
        assert.equal(s, r.s);
        assert.equal(r.penalty, 5);
      }
    }
    assert.equal(r.impacts, 0);
    assert.equal(r.s, finish);
    assert.equal(r.times.length, 3);
    const end = r.time;
    r.step(1 / 120, { gas: 1 });
    assert.equal(r.time, end);
  }
  assert.deepEqual(runs[0].times, runs[1].times);
  assert.equal(runs[2].times[0], runs[0].times[0]);
  assert.ok(runs[2].times[2] > runs[0].times[2] + 5);
  console.log("Spain clean and recovered", runs[0].times, runs[2].times);
});
