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
    ["chase", 960, 540, 146, false],
    ["driver", 960, 540, 392, true],
    ["switchback", 960, 540, 580, false],
    ["mobile", 844, 390, 983, false],
    ["dash", 960, 540, 504, 2],
    ["hood", 960, 540, 531, 3],
    ["wheel", 844, 390, 743, 4],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: ["mobile","wheel","hood"].includes(name),
      isMobile: name === "mobile",
    });
    await p.setContent(read("index.html").replace(/<script.*?<\/script>/, ""));
    await p.addScriptTag({ content: code });
    const [at, impacts] = await p.evaluate(
      ([s, c]) => window.captureStage(s, c),
      [s, cockpit],
    );
    assert.ok(at >= s && impacts === 0);
    await p.screenshot({ path: dir + "/" + name + ".jpg", quality: 82 });
    await p.close();
  }
} finally {
  await browser.close();
}
