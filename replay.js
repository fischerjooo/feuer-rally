import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [1200, 720],
    [844, 390],
    [1280, 720],
    [800, 360],
    [1366, 768],
  ]) {
    const mobile = width < 1000;
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.on("pageerror", (e) => console.log(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 140));
    });
    const shot = (label) =>
      page.screenshot({ path: "/tmp/fr" + width + label + ".jpg" });
    if (width === 390)
      await page.addInitScript(() =>
        Object.defineProperty(document, "fullscreenEnabled", { value: false }),
      );
    await page.goto(
      process.env.GAME_URL || "file://" + process.cwd() + "/Feuer-Rally.html",
    );
    await page.waitForFunction(
      () => document.querySelector("#display .version").textContent,
    );
    assert.match(
      await page.locator("#display .version").innerText(),
      /^v\d+\.\d+\.\d+$/,
    );
    if (width === 390) assert.ok(await page.locator("#fullscreen").isHidden());
    await shot("start");
    const tap = (sel) =>
      page.locator(sel)[mobile ? "tap" : "click"]({ timeout: 12000 });
    if (width === 844 || width === 1280) {
      if (await page.locator("#fullscreen").isVisible()) {
        await tap("#fullscreen");
        await page.waitForFunction(() => !!document.fullscreenElement);
        await page.waitForSelector('#fullscreen[aria-pressed="true"]');
        if (mobile) await page.keyboard.press("f");
        else await page.evaluate(() => document.exitFullscreen());
        await page.waitForSelector('#fullscreen[aria-pressed="false"]');
        await page.waitForFunction(() => !document.fullscreenElement);
      }
      await page.evaluate(() => (localStorage.feuerBest = "77"));
      if (mobile) await tap("#stage");
      else await page.keyboard.press("t");
      await page.waitForURL(/stage=saarijarvi/);
      const info = await page.locator("#info").innerText();
      assert.match(info, /SAARIJÄRVI/);
      assert.doesNotMatch(info, /Best/);
      await shot("lake");
    }
    if (width === 800 || width === 1366) {
      await page.evaluate(() => {
        localStorage.feuerBest = "90";
        localStorage.feuerBestSaarijarvi = "100";
      });
      if (mobile) await tap("#alternate");
      else await page.keyboard.press("Shift+t");
      await page.waitForURL(/stage=sierra/);
      const info = await page.locator("#info").innerText();
      assert.match(info, /SIERRA ROJA/);
      assert.doesNotMatch(info, /Best/);
      await shot("sierra");
    }
    await tap("#start");
    const cdp = await page.context().newCDPSession(page);
    async function prepareTouch(...buttons) {
      const touchPoints = [];
      for (const sel of buttons) {
        let { x, y, width, height } = await page.locator(sel).boundingBox();
        touchPoints.push({
          x: x + width / 2,
          y: y + height / 2,
          id: touchPoints.length,
        });
      }
      return () =>
        cdp.send("Input.dispatchTouchEvent", {
          type: buttons.length ? "touchStart" : "touchEnd",
          touchPoints,
        });
    }
    const hold = async (...buttons) => (await prepareTouch(...buttons))();
    if (mobile) await hold("#gas");
    else await page.keyboard.down("w");
    await page.waitForTimeout(5700);
    await shot("run");
    assert.ok(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll(".pad button")).every(
          (b) => !b.clientWidth || b.scrollWidth <= b.clientWidth,
        ),
      ),
    );
    console.log(
      "frame gaps",
      await page.evaluate(async () => {
        const times = [];
        for (let i = 0; i < 16; i++)
          times.push(await new Promise(requestAnimationFrame));
        const gaps = times
          .slice(1)
          .map((t, i) => t - times[i])
          .sort((a, b) => a - b);
        return [gaps[7], gaps[14]];
      }),
    );
    const state = () =>
      page.evaluate(() => [
        document.querySelector("#clock").innerText,
        document.querySelector("#speed").innerText,
        document.querySelector("#msg").innerText,
      ]);
    console.log(width, await state());
    assert.ok(parseInt((await state())[0].split("\n")[1]) > 0);
    if (mobile) await hold("#gas", "#turn button:last-child");
    else await page.keyboard.down("d");
    await page.waitForTimeout(1400);
    if (mobile) await hold();
    else {
      await page.keyboard.up("d");
      await page.keyboard.up("w");
    }
    console.log(await state());
    await tap("#recover");
    await tap("#view");
    await shot("cab");
    await tap("#pause");
    await tap("#restart");
    assert.match((await state())[0], /0:00.00/);
    // Leave the accelerator held while applying the service brake.
    if (width === 844 || width === 1200) {
      // Resolve geometry before accelerating: layout reads on the GPU-bound
      // test browser can otherwise delay the second finger by several seconds.
      const brake = mobile
        ? await prepareTouch("#gas", '[data-key="ArrowDown"]')
        : () => page.keyboard.down("s");
      if (mobile) await hold("#gas");
      else await page.keyboard.down("w");
      await page.waitForFunction(
        () => Number(document.querySelector("#speed span").textContent) >= 35,
      );
      await brake();
      await page.waitForFunction(
        () => Number(document.querySelector("#speed span").textContent) === 0,
      );
      console.log("Pedal overlap stop", width, await state());
      assert.ok(parseInt((await state())[0].split("\n")[1]) < 85);
      if (mobile) await hold();
      else {
        await page.keyboard.up("w");
        await page.keyboard.up("s");
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
