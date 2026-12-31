// Replay the same control trace as the stage test, with the actual UI and renderer.
// Test harness is compiled in memory and is never included in site/.
import { buildSync } from "esbuild";
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const read = (f) => readFileSync(f, "utf8");
const code = buildSync({
  stdin: {
    contents:
      read("app.js") +
      `
import {drive} from './driver.js'
// The gallery advances physics itself, so consume each transition before rendering.
function press(code,held){
 const now=performance.now()
 buttons.put(code,held?code:null,now)
 buttons.at(now)
}
window.finishStage=()=>{
 start(true);count=0
 while(r.s<finish-.6&&r.time<210)drive(r)
 press('KeyW',true)
}
window.feather=()=>{
 const trace=[]
 for(let i=0;i<180;i++){
  const brake=+(i>=58&&i<110||i>=116&&i<121||i>=127&&i<133)
  press('KeyS',!!brake)
  r.step(1/120,{brake})
  if(i%12===0){render(0);trace.push(call.action)}
 }
 return trace
}
window.brakeTrace=()=>{
 press('KeyS',true)
 for(let i=0;i<120;i++){
  r.step(1/120,{brake:1})
  if(i%4===0){render(0);if(call.action==="EASE")return r.u}
 }
 return 0
}
window.previewSpeed=u=>{r.u=u; render(0)}
window.captureStage=(s,cockpit)=>{
 start(true); mode="capture"; count=0
 while(r.s<s&&r.time<200)drive(r)
 for(let i=0;i<Number(cockpit);i++)$("#view").click()
 render(0)
 return [r.s,r.impacts]
}`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
}).outputFiles[0].text;
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const dir = process.env.GALLERY || "gallery";
mkdirSync(dir, { recursive: true });
try {
  for (const [name, width, height, s, cockpit] of [
    ["ease", 568, 320, 2310, 0],
    ["descent", 844, 390, 2310, 1],
    ["apex", 1280, 720, 2348, 0],
    ["switch", 844, 390, 1105, 1],
    ["canyon", 960, 540, 843, 0],
    ["ridge", 844, 390, 1352, 2],
    ["linked", 844, 390, 1919, 1],
    ["causeway", 844, 390, 866, 2],
    ["shore", 844, 390, 935, 2],
    ["birch", 960, 540, 302, 0],
    ["chase", 960, 540, 146, false],
    ["driver", 960, 540, 392, true],
    ["switchback", 960, 540, 580, false],
    ["mobile", 844, 390, 983, false],
    ["cabin", 960, 540, 504, 1],
    ["hood", 960, 540, 531, 2],
    ["crest", 844, 390, 743, 1],
  ]) {
    if (
      process.env.MOUNTS &&
      ![
        "chase",
        "driver",
        "crest",
        "hood",
        "cabin",
        "descent",
        "mobile",
        "ridge",
      ].includes(name)
    )
      continue;
    const sierra = [
      "ease",
      "descent",
      "apex",
      "switch",
      "canyon",
      "ridge",
    ].includes(name);
    if (process.env.ONLY_SIERRA && !sierra) continue;
    if (
      process.env.ONLY_LAKE &&
      !["linked", "birch", "causeway", "shore"].includes(name)
    )
      continue;
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: [
        "ease",
        "switch",
        "ridge",
        "linked",
        "mobile",
        "crest",
        "hood",
        "causeway",
        "shore",
      ].includes(name),
      isMobile:
        name === "ease" ||
        name === "switch" ||
        name === "mobile" ||
        name === "ridge",
    });
    const lake = ["linked", "birch", "causeway", "shore"].includes(name);
    await p.route("https://gallery.test/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: read("index.html").replace(/<script.*?<\/script>/, ""),
      }),
    );
    await p.goto(
      "https://gallery.test/" +
        (sierra ? "?stage=sierra" : lake ? "?stage=saarijarvi" : ""),
    );
    await p.addScriptTag({ content: code });
    const [at, impacts] = await p.evaluate(
      ([s, c]) => window.captureStage(s, c),
      [s, cockpit],
    );
    assert.ok(at >= s && impacts === 0);
    if (name === "descent" || name === "ease") {
      assert.ok((await p.locator("#speed").boundingBox()).height < 100);
      await p.evaluate(() => window.previewSpeed(20));
      assert.match(await p.locator("#note").innerText(), /BRAKE/);
      if (name === "descent")
        await p.screenshot({ path: dir + "/approach.jpg", quality: 82 });
      if (name === "ease") {
        const actions = await p.evaluate(() => window.feather());
        assert.ok(actions.includes("BRAKE") && !actions.includes("EASE"));
        await p.evaluate(() => {
          window.captureStage(2310, 0);
          window.previewSpeed(20);
        });
      }
      assert.ok((await p.evaluate(() => window.brakeTrace())) > 12);
      assert.match(await p.locator("#note.ease").innerText(), /EASE/);
    }
    if (name === "birch")
      assert.match(await p.locator("#note").innerText(), /BRAKE/);
    if (name === "switch") {
      await p.evaluate(() => window.previewSpeed(27));
      assert.match(await p.locator("#note").innerText(), /↱3.*› ↰2 BRAKE/s);
      assert.equal(await p.locator("#note.slow").count(), 0);
    }
    if (name === "linked") {
      const cue = p.locator("#note");
      for (const [u, advice] of [
        [9, ""],
        [30, "BRAKE"],
        [24, "LIFT"],
      ]) {
        await p.evaluate((u) => window.previewSpeed(u), u);
        const text = await cue.innerText();
        assert.match(text, /↱5.*› ↰5/s);
        assert.equal(text.match(/BRAKE|LIFT/)?.[0] || "", advice);
      }
    }
    await p.screenshot({ path: dir + "/" + name + ".jpg", quality: 82 });
    if (name === "canyon" || name === "birch" || name === "chase") {
      await p.evaluate(() => window.finishStage());
      await p.waitForFunction(() =>
        document.querySelector("#info").innerText.includes("FINISH"),
      );
      const key = sierra
        ? "feuerBestSierra"
        : lake
          ? "feuerBestSaarijarvi"
          : "feuerBest";
      assert.ok(await p.evaluate((k) => Number(localStorage[k]) > 100, key));
      if (name === "chase") {
        await p.evaluate(() => {
          const g = {
            id: "Generic USB",
            index: 1,
            connected: true,
            mapping: "",
            axes: [0, 0, 0, 0],
            buttons: Array(17).fill(0),
          };
          Object.defineProperty(navigator, "getGamepads", {
            value: () => [null, g],
          });
          window.input = (i) => (g.buttons[i] = 1);
        });
        await p.waitForFunction(() => document.activeElement.id === "start");
        await p.evaluate(() => window.input(1));
        await p.waitForFunction(
          () => !document.querySelector("#info").innerText.includes("FINISH"),
        );
        await p.evaluate(() => window.input(13));
        await p.waitForFunction(() => document.activeElement.id === "stage");
        await Promise.all([
          p.waitForURL(/stage=saarijarvi/),
          p.evaluate(() => window.input(0)),
        ]);
      }
    }
    await p.close();
  }
} finally {
  await browser.close();
}
