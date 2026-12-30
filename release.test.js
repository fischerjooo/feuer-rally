import test from "node:test";
import assert from "node:assert/strict";
for (const [id, entry] of [
  ["", 554],
  ["saarijarvi", 1559],
  ["sierra", 2339],
  ["sierra", 853],
]) {
  const search = "?stage=" + id;
  globalThis.location = { search };
  const { Run, pace, notes, point } = await import("./stage.js" + search);
  const n = notes.find((x) => x.start === entry);
  test("modulate brake into " + entry, () => {
    function run(respond) {
      const r = new Run();
      let from = entry - 90;
      while (from < entry && pace(from, 23).action !== "BRAKE") from += 0.1;
      assert.equal(pace(from, 23).target, n);
      r.reset(from);
      r.u = 23;
      let cue,
        release = Infinity,
        count = 0;
      while (r.s < entry && r.time < 8 && r.u > 0.2) {
        const brake = +(r.time >= 0.48 && r.time < release);
        if (Math.round(r.time * 120) % 4 === 0) {
          const next = pace(r.s, r.u, cue, { brake, ax: r.ax });
          if (next.action === "EASE" && cue?.action !== "EASE") {
            assert.equal(brake, 1);
            count++;
            if (respond) release = r.time + 0.2;
          }
          if (!brake && r.time >= release) assert.ok(!next.action);
          cue = next;
        }
        r.step(1 / 120, { brake });
      }
      assert.equal(count, 1);
      assert.equal(r.impacts, 0);
      return r;
    }
    const held = run(false),
      eased = run(true);
    console.log(entry, "short", entry - held.s, "entry km/h", eased.u * 3.6);
    assert.ok(
      held.u <= 0.2 &&
        eased.s >= entry &&
        eased.u > 7 &&
        eased.u < Math.sqrt(n.r * 4.2) + 1.5,
    );
    const trail = { brake: 0.35, ax: -3 };
    assert.equal(pace(entry + 1, 9, null, trail).action, "EASE");
    assert.notEqual(pace(n.end - 1, 9, null, trail).action, "EASE");
    assert.notEqual(pace(entry - 6, 28, null, trail).action, "EASE");
  });
  test("handbrake release and countersteer " + entry, () => {
    const r = new Run();
    r.reset(entry);
    r.u = 12;
    const dir = n.dir === "R" ? 1 : -1;
    let peak = 0,
      step = 0;
    for (let i = 0; i < 120; i++) {
      const ay = r.ay;
      r.step(1 / 120, {
        slide: +(i < 42),
        gas: 1,
        turn: dir * (i < 42 ? 0.45 : i < 80 ? -0.35 : 0.1),
      });
      if (i === 41) assert.ok(r.u < 12);
      if (i === 42) step = Math.abs(r.ay - ay);
      peak = Math.max(peak, Math.abs(r.w));
    }
    console.log(entry, "step", step, "peak", peak, "end", r.w, r.d);
    assert.ok(step < 1 && peak > 0.3 && Math.abs(r.w) < peak * 0.6);
    assert.ok(
      r.rearLock < 0.002 && r.impacts === 0 && Math.abs(r.d) < point(r.s).width,
    );
    r.step(1 / 120, { slide: 1 });
    r.reset();
    assert.equal(r.rearLock, 0);
  });
}
