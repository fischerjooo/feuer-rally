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
      ...(read("app.js").includes("./update.js") ? ["update.js"] : []),
      "package.json",
      "engine.js",
      "driver.js",
      "stage.js",
      "pad.js",
      ...(read("view.js").includes("./vehicle.js") ? ["vehicle.js"] : []),
      "view.js",
    ])
      writeFileSync(
        dir + "/" + name,
        read(name)
          .replace("let scale = 1,", "let scale = window.benchRatio ?? 1,")
          .replace("if (dt > 0.055", "if (!window.benchRatio && dt > 0.055")
          .replace(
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
 const s=r.s,gl=$('canvas').getContext('webgl2')
 if(window.benchRatio)while(r.times.length<3&&r.time<210)drive(r)
 return {s,finishTime:r.times[2],hits:r.impacts,css:[innerWidth,innerHeight],width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,over50:gaps.filter(g=>g>50).length,range:[gaps[0],gaps.at(-1)],median:gaps[23],p95:gaps[45],fps:1000*48/(times.at(-1)-times[0]),calls:avg(calls),triangles:avg(triangles)}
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
const pixels = process.argv.includes("--pixels");
const builds = refs.map(bundle);
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  let baseline;
  const scenarios = [
    { at: 504, camera: 0, width: 844 },
    { at: 504, camera: 0, width: 844, sim: true },
    { at: 504, camera: 1, width: 844 },
    { at: 504, camera: 0, width: 516 },
    { at: 24, camera: 0, width: 844 },
  ];
  for (const [i, options] of process.argv.includes("--descent") ||
  process.argv.includes("--ruts")
    ? [0, 1, 1, 0].map((i) => [
        i,
        {
          ...scenarios[0],
          stage: "sierra",
          ratio: 1,
          at: process.argv.includes("--ruts") ? 810 : 2290,
        },
      ])
    : process.argv.includes("--woods")
      ? ["", "saarijarvi"].flatMap((stage) =>
          [0, 1, 1, 0].map((i) => [
            i,
            { ...scenarios[0], stage, ratio: 1, at: stage ? 302 : 146 },
          ]),
        )
      : process.argv.includes("--stages")
        ? ["", "saarijarvi", "sierra", "sierra", "saarijarvi", ""].map(
            (stage) => [0, { ...scenarios[0], stage, ratio: 1 }],
          )
        : pixels
          ? [1, 0.7, 0.7, 1, 1, 0.7].map((ratio) => [
              0,
              { ...scenarios[0], ratio },
            ])
          : profile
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
    if (options.stage !== undefined) {
      await p.route("https://bench.test/**", (r) =>
        r.fulfill({ contentType: "text/html", body: builds[i].html }),
      );
      await p.goto("https://bench.test/?stage=" + options.stage);
    } else await p.setContent(builds[i].html);
    if (options.ratio)
      await p.evaluate((r) => (window.benchRatio = r), options.ratio);
    const start = performance.now();
    await p.addScriptTag({ content: builds[i].code });
    const init = Math.round(performance.now() - start);
    const result = await p.evaluate((o) => window.testDrive(o), options);
    assert.equal(result.hits, 0);
    assert.equal(
      result.width,
      Math.floor(options.width * (options.ratio ?? 1)),
    );
    if (pixels) {
      assert.deepEqual(result.css, [844, 390]);
      assert.equal(result.height, Math.floor(390 * options.ratio));
      assert.ok(result.finishTime > 0);
      const signature = [
        result.finishTime,
        result.s,
        result.hits,
        result.calls,
        result.triangles,
      ];
      if (!baseline) baseline = signature;
      assert.deepEqual(signature, baseline);
    }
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
