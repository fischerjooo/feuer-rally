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
 window.testDrive=async({camera,at,sim})=>{
 start(true);mode='capture';count=0
 inside=camera; while(r.s<at&&r.time<200)drive(r)
 const times=[],calls=[],triangles=[]
 for(let i=0;i<56;i++){
 await new Promise(requestAnimationFrame)
 if(i>=7)times.push(performance.now())
 for(let j=0;j<12;j++)drive(r)
 if(!sim)render(1/60)
 calls.push(sim?0:stats.calls);triangles.push(sim?0:stats.triangles)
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
const profile = process.argv.includes("--profile");
const builds = refs.map(bundle);
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const scenarios = [
    { at: 504, camera: 0, width: 844 },
    { at: 504, camera: 0, width: 844, sim: true },
    { at: 504, camera: 4, width: 844 },
    { at: 504, camera: 0, width: 516 },
    { at: 24, camera: 0, width: 844 },
  ];
  for (const [i, options] of profile
    ? [...scenarios, ...scenarios.slice().reverse()].map((o) => [0, o])
    : [0, 1, 1, 0, 0, 1].map((i) => [i, scenarios[0]])) {
    const p = await b.newPage({
      viewport: {
        width: options.width,
        height: Math.round((options.width * 390) / 844),
      },
      isMobile: true,
      hasTouch: true,
    });
    const c = await p.context().newCDPSession(p);
    await p.setContent(builds[i].html);
    const start = performance.now();
    await p.addScriptTag({ content: builds[i].code });
    const init = Math.round(performance.now() - start);
    const result = await p.evaluate((o) => window.testDrive(o), options);
    assert.equal(result.hits, 0);
    assert.equal(result.width, options.width);
    await c.send("HeapProfiler.collectGarbage");
    const heap = await c.send("Runtime.getHeapUsage");
    console.log(
      JSON.stringify({
        ref: refs[i],
        options,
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
