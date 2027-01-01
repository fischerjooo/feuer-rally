import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const url = pathToFileURL("Feuer-Rally.html").href;
  await p.goto(url + "?stage=falke&weather=wet");
  await p.waitForFunction(() =>
    document.querySelector("#info")?.innerText.includes("FALKENGRAT"),
  );
  await p.evaluate(() => {
    localStorage["fr-rigid-v1-falke14_wet_0"] = "390";
    localStorage.feuerRigidSequential = "1";
    localStorage.feuerCar = "coupe";
  });
  const state = () => p.evaluate(() => JSON.stringify(localStorage));
  for(const id of ["Play","choose","continue","abs","garageBack","garageBack","garageBack"])await p.locator("#"+id).tap()
  // Auto may calibrate up to the exact click. Keep a complete storage snapshot
  // across navigation, including its hint, without sampling during touch delay.
  await p.evaluate(()=>document.querySelector('#benchmark').addEventListener('click',()=>{
    sessionStorage.beforeReplay=JSON.stringify(localStorage)
  },{capture:true,once:true}))
  await p.locator("#benchmark").tap();
  await p.locator("#heading").waitFor();
  const before=await p.evaluate(()=>sessionStorage.beforeReplay)
  assert.ok(before)
  assert.equal(await state(),before)
  await p.locator("#again").waitFor();
  assert.match(await p.locator("#heading").innerText(), /FALKE-01/);
  const report = await p.locator("#report").innerText();
  console.log(report);
  assert.match(report, /60\.\d s · \d+ frames/);
  assert.match(report, /p99/);
  assert.ok(
    await p
      .locator("#report")
      .evaluate(
        (e) =>
          e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight,
      ),
  );
  await p.screenshot({ path: "reports/benchmark.jpg" });
  assert.equal(await state(), before);
  await p.locator("#again").tap();
  await p.waitForFunction(() => document.querySelector("#again")?.hidden);
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await p.locator("#again").waitFor();
  assert.match(await p.locator("#heading").innerText(), /interrupted/);
  assert.ok(await p.locator("#copy").isHidden());
  assert.equal(await state(),before)
  await p.locator("#back").tap();
  await p.waitForFunction(() =>
    document.querySelector("#info")?.innerText.includes("FALKENGRAT"),
  );
  assert.ok(p.url().endsWith("?stage=falke&weather=wet"));
  assert.equal(await p.locator("#abs").innerText(), "ABS on");
  assert.equal(await state(), before);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
