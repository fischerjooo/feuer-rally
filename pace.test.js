import assert from "node:assert/strict";
import test from "node:test";
for (const [search, crest, loose] of [
  ["", 107, 405],
  ["?stage=saarijarvi", 319, 990],
]) {
  globalThis.location = { search };
  const { notes, pace, finish, Run } = await import("./stage.js" + search);
  test((search || "Alpine") + " ordering, hazard timing and recovery", () => {
    for (const speed of [9, 24, 32]) {
      let previous;
      for (let s = 0; s <= finish; s += 0.5) {
        const c = pace(s, speed, previous);
        const i = notes.findIndex((n) => n.end > s);
        assert.equal(c.current, notes[i]);
        if (c.linked) {
          assert.equal(c.linked, notes[i + 1]);
          assert.ok(s >= c.current.start);
        }
        if (speed === 9) assert.ok(!c.action);
        if (
          previous?.action &&
          previous.target === c.target &&
          s < c.target.start
        ) {
          assert.ok(c.action, "lost instruction at " + s);
          if (previous.action === "BRAKE") assert.equal(c.action, "BRAKE");
        }
        previous = c;
      }
      assert.deepEqual(previous, {});
    }
    assert.equal(pace(crest - 25, 9).hazard, "CREST");
    assert.equal(pace(loose - 15, 9).hazard, "GRAVEL");
    const r = new Run();
    r.reset(crest - 15);
    r.u = 32;
    const fast = pace(r.s, r.u);
    r.reset();
    assert.ok(!pace(r.s, r.u, fast).action);
    assert.equal(pace(0, 0, fast).current, notes[0]);
  });
  if (search)
    test("preparation leads the four short Finnish transitions at 86.4 km/h", () => {
      for (const entry of [188, 1149, 1429, 1968]) {
        const c = pace(entry - 50, 24);
        assert.equal(c.linked.start, entry);
        assert.equal(c.action, "LIFT");
        assert.equal(pace(entry - 24, 24, c).action, "BRAKE");
        assert.equal(pace(entry - 50, 9).action, "");
      }
    });
}
