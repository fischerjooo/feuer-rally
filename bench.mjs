// Run from the repository root. Each revision supplies its own stage, driver and UI.
import { execFileSync } from "node:child_process";
import { buildSync } from "esbuild";
import { chromium } from "playwright";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import assert from "node:assert/strict";
function bundle(ref) {
  const dir = mkdtempSync("./.bench-");
  const read = (f) =>
    ref === "work"
      ? readFileSync(f, "utf8")
      : execFileSync("git", ["show", ref + ":" + f], { encoding: "utf8" });
  try {
    for (const name of [
      "engine.js",
      "driver.js",
      "stage.js",
      "pad.js",
      "view.js",
    ])
      writeFileSync(
        dir + "/" + name,
        read(name).replace(
          "renderer.render(world, cam);",
          "renderer.render(world,cam);window.stats=renderer.info.render;",
        ),
      );
    const code = buildSync({
      stdin: {
        resolveDir: dir,
        contents:
          read("app.js") +
          `
 import {drive} from './driver.js'
 window.testDrive=async()=>{
 start(true);mode='capture';count=0
 while(r.s<504&&r.time<200)drive(r)
 const times=[],calls=[],triangles=[]
 for(let i=0;i<56;i++){
 await new Promise(requestAnimationFrame)
 if(i>=7)times.push(performance.now())
 for(let j=0;j<12;j++)drive(r)
 render(1/60)
 calls.push(stats.calls);triangles.push(stats.triangles)
 }
 await new Promise(requestAnimationFrame)
 const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
 const avg=a=>Math.round(a.reduce((x,y)=>x+y)/a.length)
 return {s:r.s,hits:r.impacts,width:$('canvas').width,median:gaps[23],p95:gaps[45],fps:1000*48/(times.at(-1)-times[0]),calls:avg(calls),triangles:avg(triangles)}
 }`,
      },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    return {
      code,
      html: read("index.html").replace(/<script.*?<\/script>/, ""),
    };
  } finally {
    rmSync(dir, { recursive: true });
  }
}
const refs = [process.argv[2] || "HEAD", "work"];
const builds = refs.map(bundle);
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  for (let i of [0, 1, 1, 0, 0, 1]) {
    const p = await b.newPage({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
    });
    const c = await p.context().newCDPSession(p);
    await p.setContent(builds[i].html);
    const start = performance.now();
    await p.addScriptTag({ content: builds[i].code });
    const init = Math.round(performance.now() - start);
    const result = await p.evaluate(() => window.testDrive());
    assert.equal(result.hits, 0);
    assert.equal(result.width, 844);
    await c.send("HeapProfiler.collectGarbage");
    const heap = await c.send("Runtime.getHeapUsage");
    console.log(
      JSON.stringify({
        ref: refs[i],
        init,
        ...result,
        heap: heap.usedSize,
        external: heap.backingStorageSize,
      }),
    );
    await p.close();
  }
} finally {
  await b.close();
}
