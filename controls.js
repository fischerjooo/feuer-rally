// Drive the real handlers with explicit frame boundaries. Browser time still
// advances between input edges. No debug hooks ship in the player bundle.
import { chromium } from "playwright";
import { build } from "esbuild";
import { readFileSync as read } from "node:fs";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const js = (
    await build({
      entryPoints: ["app.js"],
      bundle: true,
      write: false,
      plugins: [
        {
          name: "frames",
          setup(b) {
            b.onLoad({ filter: /app[.]js$/ }, (a) => ({
              contents: read(a.path, "utf8")
                .replaceAll(
                  "requestAnimationFrame(loop);",
                  "window.frame=loop;",
                )
                .replace(
                  "r.step(1 / 120, input);",
                  "r.step(1 / 120, input);trace.push({...input,u:r.u});",
                )
                .replace(
                  "last = performance.now();",
                  "window.arm=(now=performance.now())=>{last=now;acc=0;trace.length=0};arm();",
                ),
            }));
          },
        },
      ],
    })
  ).outputFiles[0].text;
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.trace = [];
    window.audioStarts = 0;
    const create = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      audioStarts++;
      return create.call(this);
    };
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [null, window.padFixture],
    });
  });
  await p.route("**/*", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: read("index.html", "utf8").replace(
        /<script type=module.*?<\/script>/,
        () => "<script>" + js + "</script>",
      ),
    }),
  );
  await p.goto("https://controls.test/");
  await p.locator("#start").tap();
  await p.evaluate(() => {
    const t = performance.now();
    frame(t);
    frame(t);
    for (let i = 1; i <= 7; i++) frame(t + i * 500);
    arm();
  });
  const tick = async () =>
    p.evaluate(async () => {
      await new Promise((r) => setTimeout(r, 30));
      frame(performance.now());
      return trace.splice(0);
    });
  const last = async () => (await tick()).at(-1);
  const neutral = (x) =>
    assert.equal(x.gas + Math.abs(x.turn) + x.brake + x.slide, 0);
  // Wall-clock stalls after keyup can legitimately age a pulse out of
  // the 500 ms catch-up window. Replay both cases on the same timeline.
  await p.waitForFunction(() => performance.now() >= 660);
  const [pulse, expired] = await p.evaluate(() =>
    [0, 550].map((delay) => {
      const end = performance.now(),
        start = end - 110 - delay;
      arm(start);
      for (const [type, offset] of [
        ["keydown", 10],
        ["keyup", 75],
      ]) {
        const event = new KeyboardEvent(type, {
          code: "KeyD",
          key: "d",
          bubbles: true,
        });
        Object.defineProperty(event, "timeStamp", { value: start + offset });
        window.dispatchEvent(event);
      }
      frame(end);
      return trace.splice(0);
    }),
  );
  assert.ok(pulse.some((v) => v.turn === 1));
  assert.equal(pulse.filter((v) => v.turn === 1).length, 7);
  neutral(pulse.at(-1));
  assert.ok(expired.length > 0);
  expired.forEach(neutral);
  const c = await p.context().newCDPSession(p);
  const points = await p.evaluate(() =>
    ["#gas", "[data-key=ArrowRight]", "[data-key=ArrowDown]"].map((sel, id) => {
      const { x, y, width, height } = document
        .querySelector(sel)
        .getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2, id: id + 1 };
    }),
  );
  const touch = (type, touchPoints = []) =>
    c.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", points);
  let x = await last();
  assert.deepEqual([x.gas, x.turn, x.brake], [1, 1, 1]);
  await touch("touchEnd", [points[2]]);
  x = await last();
  assert.deepEqual([x.gas, x.turn, x.brake], [1, 1, 0]);
  await touch("touchCancel");
  neutral(await last());
  await p.evaluate(() => {
    const g = document.querySelector("#gas");
    g.ongotpointercapture = (e) => (window.captured = e.pointerId);
    g.addEventListener("lostpointercapture", () => (window.lost = true), {
      once: true,
    });
  });
  await touch("touchStart", [points[0]]);
  await touch("touchMove", [{ ...points[0], x: points[0].x - 12 }]);
  await p.waitForFunction(() => window.captured);
  assert.equal((await last()).gas, 1);
  await p.evaluate(() => {
    const g = document.querySelector("#gas");
    const i = window.captured;
    if (g.hasPointerCapture(i)) g.releasePointerCapture(i);
  });
  await touch("touchMove", [{ ...points[0], x: points[0].x - 42 }]);
  await p.waitForFunction(() => window.lost);
  neutral(await last());
  await touch("touchEnd");
  await touch("touchStart", [
    points[0],
    { ...points[0], id: 4, x: points[0].x + 6 },
  ]);
  await touch("touchEnd", [points[0]]);
  assert.equal((await last()).gas, 1);
  assert.equal(await p.locator("#gas.down").count(), 1);
  await touch("touchEnd");
  neutral(await last());
  assert.equal(await p.locator("#gas.down").count(), 0);
  await p.keyboard.down("w");
  assert.equal((await last()).gas, 1);
  assert.equal((await last()).gas, 1);
  await p.keyboard.press("Escape");
  await p.locator("#start").tap();
  neutral(await last());
  await p.keyboard.up("w");
  await p.evaluate(() => {
    window.padFixture = {
      id: "fixture",
      index: 1,
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
  });
  await tick();
  await tick();
  await p.evaluate(
    () => (padFixture.buttons[7] = { pressed: true, value: 0.63 }),
  );
  assert.ok((await last()).gas > 0);
  await touch("touchStart", [
    points[0],
    { ...points[0], id: 4, x: points[0].x + 6 },
  ]);
  await touch("touchEnd", [points[0]]);
  assert.equal((await last()).gas, 0.63);
  assert.equal(await p.locator("#gas").isVisible(), false);
  await touch("touchEnd");
  assert.equal((await last()).gas, 0.63);
  await p.keyboard.down("w");
  assert.equal((await last()).gas, 1);
  await p.keyboard.up("w");
  assert.ok((await last()).gas < 1);
  await p.evaluate(() => (window.padFixture = null));
  neutral(await last());
  assert.equal(await p.evaluate(() => audioStarts), 1);
  assert.deepEqual(errors, []);
  console.log(
    "Short taps, three fingers, cancellation, capture loss, pause, audio and pad handoff passed",
  );
} finally {
  await b.close();
}
