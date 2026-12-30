import test from "node:test";
import assert from "node:assert/strict";
for (const [search, paved, loose, bend] of [
  ["", 50, 490, 554],
  ["?stage=saarijarvi", 850, 12, 1042],
]) {
  globalThis.location = { search };
  const { Run, brakeAdvice, notes } = await import("./stage.js" + search);
  test(
    (search || "Kesselpass") +
      " brake priority, modulation and approach advice",
    () => {
      function stop(s, brake, gas = 0) {
        const r = new Run();
        r.reset(s);
        r.u = 15;
        for (let i = 0; i < 1200 && r.u > 0; i++)
          r.step(1 / 120, { gas, brake });
        assert.equal(r.u, 0);
        assert.equal(r.impacts, 0);
        return r.s - s;
      }
      for (const s of [paved, loose]) {
        assert.equal(stop(s, 1, 1), stop(s, 1));
        assert.ok(stop(s, 0.55) > stop(s, 1));
      }
      assert.ok(stop(loose, 1) > stop(paved, 1));
      const n = notes.find((n) => n.start === bend);
      assert.ok(brakeAdvice(bend - 36, 25, n));
      assert.ok(!brakeAdvice(bend - 36, 9, n));
      assert.ok(!brakeAdvice(bend - 140, 25, n));
      assert.ok(!brakeAdvice(bend, 25, n));
    },
  );
}
