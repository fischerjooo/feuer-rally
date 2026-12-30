import assert from "node:assert/strict";
import test from "node:test";
globalThis.location = { search: "?stage=saarijarvi" };
const { drive } = await import("./driver.js");
const { Run, lake, finish, notes, point, splits, rocks } =
  await import("./stage.js");
test("Saarijärvi: deterministic clean finish and two surface transitions", () => {
  assert.ok(lake);
  assert.equal(finish, 2351);
  assert.equal(notes.length, 15);
  for (const s of [0, 819, 990, finish]) assert.ok(point(s).gravel);
  for (const s of [820, 900, 989]) assert.ok(!point(s).gravel);
  assert.ok(rocks.every((b) => point(b.s).gravel));
  const runs = [new Run(), new Run()];
  for (const r of runs) {
    while (r.time < 210 && r.times.length < 3) drive(r);
    assert.equal(r.s, finish);
    assert.equal(r.impacts, 0);
    assert.equal(r.times.length, splits.length);
    assert.ok(r.times.every((v, i) => v > (r.times[i - 1] || 0)));
  }
  assert.deepEqual(runs[0].times, runs[1].times);
  console.log("Finnish splits", runs[0].times);
});
