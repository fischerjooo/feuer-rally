import { version } from "./package.json";
import {
  driveTick,
  hz,
  end,
  scenes,
  benchmarkID,
  stats,
  ticksAt,
  validGap,
} from "./replay.js";
import { scene } from "./view.js";
import { createCar } from "./car.js";
import { updates } from "./update.js";
import { poll } from "./pad.js";

const $ = (id) => document.getElementById(id);
const target = new URL(location.href);
target.search = new URLSearchParams(target.search).get("return") || "";
target.searchParams.delete("benchmark");
const exit = () => location.replace(target);
const retry = () => location.reload();
const canvas = document.querySelector("canvas"),
  draw = scene(canvas),
  car = createCar();
car.initialWorld = car.sim.world.takeSnapshot();
for (const e of document.querySelectorAll("body > :not(canvas,#update)"))
  e.hidden = true;
const panel = document.createElement("section");
panel.id = "report";
panel.innerHTML = `<strong id="heading"></strong><div id="pace"></div><div id="metrics"></div>
<svg viewBox="0 0 300 45" aria-label="Frame intervals and Auto scale over time">
<path d="M0 34H300" stroke="#fff6" stroke-dasharray="3 3"/>
<polyline id="intervals" stroke="#ffad66" fill="none"/>
<polyline id="scales" stroke="#6ce5ed" fill="none"/></svg>
<div id="legend"><span>Peak ms (log) · line 16.7</span>　Auto scale</div>
<div id="details"></div><div id="actions">
<button id="back">Exit</button><button id="again" hidden>Rerun</button>
<button id="copy" hidden>Copy JSON</button><button id="expand" hidden>Full screen</button></div>
<textarea aria-label="Copy result manually" readonly hidden></textarea>`;
document.body.append(panel);
const style = document.createElement("style");
style.textContent = `
body > [hidden],#report [hidden]{display:none!important}
#report{position:fixed;bottom:0;left:0;background:#0b202ded;color:#fffbec;width:min(100%,455px);max-height:100dvh;overflow:auto;box-sizing:border-box;padding:10px 12px max(10px,env(safe-area-inset-bottom));font:13px/1.4 system-ui;font-variant-numeric:tabular-nums;touch-action:pan-y}
#report.done{left:50%;bottom:50%;transform:translate(-50%,50%);border-radius:10px}
#report strong{color:#ffdb79;font-size:16px}
#map{display:none!important}#report svg{position:static;filter:none;display:block;width:100%;height:44px}
#legend{color:#6ce5ed;font-size:11px}#legend span{color:#ffad66}
#actions{display:flex;gap:6px;margin-top:5px;flex-wrap:wrap}
#report button{padding:6px 9px;min-height:38px;font:bold 13px system-ui;background:#315367;color:white}
#report button:focus{outline:2px solid #ffdb79}#report textarea{user-select:text;width:94%}
#details,#metrics{white-space:pre-line}
@media(max-height:450px){#report:not(.done){width:290px;font-size:11px;padding:6px}#report:not(.done) svg{height:25px}#report.done{font-size:12px;padding:6px}}
`;
document.head.append(style);
$("back").onclick = exit;
$("again").onclick = retry;
const full = $("expand");
full.hidden = !document.fullscreenEnabled;
full.onclick = () =>
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  ).catch(() => {});
document.onfullscreenchange = () =>
  (full.textContent = document.fullscreenElement ? "Window" : "Full screen");
let viewport;
let busy = false,
  finished = false,
  output;
updates(
  () => false,
  (b) => {
    busy = b;
    panel.inert = b;
  },
);
$("copy").onclick = async () => {
  const text = JSON.stringify(output);
  try {
    await navigator.clipboard.writeText(text);
    $("copy").textContent = "Copied";
  } catch {
    const area = panel.querySelector("textarea");
    area.hidden = false;
    area.value = text;
    area.focus();
    area.select();
  }
};
addEventListener("keydown", (e) => {
  if (busy || e.repeat) return;
  if (e.key === "Escape") exit();
  if (e.code === "KeyU" && !$("update").hidden) $("update").click();
  if (e.code === "KeyF" && !full.hidden) full.click();
});
function controls() {
  if (busy || document.hidden || !document.hasFocus()) return;
  const a = poll(false, false).action;
  if (a === 1) return exit();
  const items = [...panel.querySelectorAll("button"), $("update")].filter(
    (b) => !b.hidden && !b.disabled,
  );
  const i = items.indexOf(document.activeElement);
  if (a >= 12 && a <= 15)
    items[
      (i + (a === 12 || a === 14 ? -1 : 1) + items.length) % items.length
    ].focus();
  if (a === 0 && i >= 0) items[i].click();
}
setInterval(controls, 24);
const gaps = [],
  changes = [],
  timeline = [],
  costs = [];
let previous,
  elapsed = 0,
  warm = 0,
  tick = 0,
  measure = false,
  lastPaint = -1;
let current,
  peak = 0,
  calls = 0,
  triangles = 0,
  peakCalls = 0,
  peakTriangles = 0;
const browser =
  /Firefox|Edg|Chrome|Safari/.exec(navigator.userAgent)?.[0] || "Browser";
const device = matchMedia("(pointer:coarse)").matches
  ? "touch"
  : "fine pointer";
const fixed = (x) => x.toFixed(1);
car.audit14 = (renderer, world, budget) => {
  const { calls: dc, triangles: tr } = renderer.info.render;
  calls = dc;
  triangles = tr;
  if (measure) {
    peakCalls = Math.max(peakCalls, dc);
    peakTriangles = Math.max(peakTriangles, tr);
  }
  if (
    !current ||
    budget.level !== current.level ||
    canvas.width !== current.width ||
    canvas.height !== current.height
  ) {
    current = {
      at: elapsed,
      width: canvas.width,
      height: canvas.height,
      ...budget,
    };
    if (measure) changes.push(current);
  }
};
function show() {
  const s = stats(gaps),
    camera = Math.floor(Math.min(59999, elapsed) / 5000) % 3;
  const phase = scenes[Math.floor(Math.min(59999, elapsed) / 15000)][0];
  $("heading").textContent = finished
    ? "Feuer Rally · " + benchmarkID + " · v" + version
    : measure
      ? phase +
        " · " +
        ["Chase", "Driver", "Hood"][camera] +
        " · " +
        Math.floor(elapsed / 1000) +
        "/60 s"
      : "Benchmark · warming up";
  $("pace").textContent =
    fixed(s.fps) +
    " FPS avg · p95 " +
    fixed(s.p95) +
    " · p99 " +
    fixed(s.p99) +
    " ms";
  $("metrics").textContent =
    current.width +
    "×" +
    current.height +
    " · Auto ×" +
    current.scale +
    " · " +
    current.detail +
    " m · FX ×" +
    current.particles +
    "\n" +
    (finished ? "Peak " + peakCalls : calls) +
    " draws · " +
    (finished ? peakTriangles : triangles) +
    " triangles · " +
    s.over25 +
    " over 25 ms" +
    (finished
      ? "\nAuto " +
        changes
          .map((c) => c.scale + "×/" + c.detail + "m")
          .slice(0, 4)
          .join(" → ") +
        " · " +
        (changes.length - 1) +
        " changes"
      : "");
  const points = (key, f) =>
    timeline
      .map((b, i) => i * 2.5 + "," + Math.max(1, 44 - f(b[key])))
      .join(" ");
  $("intervals").setAttribute(
    "points",
    points("ms", (x) => Math.log2(1 + x / 16.667) * 10),
  );
  $("scales").setAttribute(
    "points",
    points("scale", (x) => x * 34),
  );
  if (finished) {
    output = {
      id: benchmarkID,
      version,
      browser,
      device,
      viewport: [innerWidth, innerHeight],
      cadence: "RAF",
      gpuMs: null,
      peakCalls,
      peakTriangles,
      peakHeap: peak || null,
      ...s,
      changes,
      timeline,
      cpuSubmitMedian: stats(costs).median,
    };
    panel.className = "done";
    $("details").textContent =
      browser +
      " · " +
      device +
      " · " +
      innerWidth +
      "×" +
      innerHeight +
      " CSS · " +
      fixed(s.seconds) +
      " s · " +
      s.frames +
      " frames\nRAF median " +
      fixed(s.median) +
      " ms · " +
      s.overBudget +
      "/" +
      s.frames +
      " over 17 ms\nCPU + submit " +
      fixed(output.cpuSubmitMedian) +
      " ms median · GPU unavailable\nPeak JS heap " +
      (peak ? Math.round(peak / 1048576) + " MB" : "unavailable") +
      " · RAF measures callbacks only";
    $("again").hidden = $("copy").hidden = false;
    $("again").focus();
  }
}
function interrupt() {
  if (finished) return;
  finished = true;
  $("pace").textContent = $("metrics").textContent = "";
  panel.className = "done";
  panel.querySelector("svg").style.display = "none";
  $("legend").hidden = true;
  $("heading").textContent = "Benchmark interrupted";
  $("details").textContent =
    "Invalid run · focus, size or timing changed. Rerun in foreground.";
  $("again").hidden = false;
  $("again").focus();
}
addEventListener("blur", interrupt);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) interrupt();
});
canvas.addEventListener("webglcontextlost", interrupt);
function loop(now) {
  if (finished) return;
  if (busy) {
    interrupt();
    return;
  }
  const dt = previous === undefined ? 0 : now - previous;
  previous = now;
  if (
    document.hidden ||
    (measure &&
      (!validGap(dt) ||
        innerWidth !== viewport[0] ||
        innerHeight !== viewport[1] ||
        devicePixelRatio !== viewport[2]))
  )
    return interrupt();
  const start = performance.now();
  if (!measure) {
    warm += dt;
    while (tick < Math.min(480, Math.floor((warm * hz) / 1000) + 1)) {
      driveTick(car, tick++);
      draw.observe(car, 1 / hz);
    }
    draw(car, Math.floor(warm / 1000) % 3, dt / 1000, 0);
    if (warm >= 4000) {
      car.reset(scenes[0][1], 0, 0, scenes[0][2]);
      draw.resetCamera();
      viewport = [innerWidth, innerHeight, devicePixelRatio];
      tick = 0;
      current = null;
      measure = true;
      previous = undefined;
    } else show();
  } else {
    if (dt > 0) {
      elapsed += dt;
      gaps.push(dt);
    }
    const targetTick = ticksAt(elapsed);
    draw.prepare(scenes[Math.ceil(targetTick / 1800) || 1]?.[1]);
    while (tick < targetTick) {
      if (tick > 0 && tick % 1800 === 0) draw.resetCamera();
      driveTick(car, tick++, true);
      draw.observe(car, 1 / hz);
    }
    draw(car, Math.floor(Math.min(59999, elapsed) / 5000) % 3, dt / 1000, 0);
    costs.push(performance.now() - start);
    const bin = Math.min(119, Math.floor(elapsed / 500));
    if (dt > 0) {
      const b = (timeline[bin] ??= {
        ms: 0,
        scale: current.scale,
        calls,
        triangles,
      });
      b.ms = Math.max(dt, b.ms);
      b.scale = current.scale;
    }
    finished = tick === end;
    if (now - lastPaint > 250 || finished) {
      peak = Math.max(peak, performance.memory?.usedJSHeapSize || 0);
      lastPaint = now;
      show();
    }
  }
  if (!finished) requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
