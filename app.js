import { sound, ignition } from "./engine.js";
import { Run, road, point, splits, notes, finish, limits } from "./stage.js";
import { scene } from "./view.js";
const $ = (s) => document.querySelector(s),
  draw = scene($("canvas"));
let r = new Run(),
  keys = {},
  mode = "ready",
  inside = false,
  manual = false,
  count = 3,
  last = 0,
  acc = 0,
  message = "",
  ttl = 0,
  best = 0;
try {
  best = +localStorage.feuerBest || 0;
} catch {}
const time = (t) =>
  Math.floor(Math.round(t * 100) / 6000) +
  ":" +
  ((Math.round(t * 100) % 6000) / 100).toFixed(2).padStart(5, "0");
$("#map").setAttribute("viewBox", "-180 -1390 710 1450");
$("path").setAttribute(
  "d",
  "M" +
    road
      .slice(0, finish + 1)
      .filter((p) => p.s % 4 === 0)
      .map((p) => p.x + " " + -p.y)
      .join("L"),
);
$("g").innerHTML = splits
  .map((i) => '<circle r="23" cx="' + road[i].x + '" cy="' + -road[i].y + '"/>')
  .join("");
function menu() {
  sound();
  $("#cab").hidden = true;
  $("#info").innerHTML =
    (mode === "finish"
      ? "FINISH　" +
        time(r.time + r.penalty) +
        "　+" +
        r.penalty +
        "s included<br>" +
        r.times.map((v) => time(v)).join("　")
      : "KESSELPASS　 /　2.02 KM<br>Tarmac → Gravel → Tarmac<br>HP = hairpin · 2 tight → 5 fast") +
    (best ? "<br>Best　" + time(best) : "");
  $("#start").textContent =
    mode === "paused"
      ? "Resume →"
      : mode === "finish"
        ? "Race again →"
        : "Start stage →";
  $("#restart").hidden = mode !== "paused";
  $("#menu").hidden = false;
  $("#hud").hidden = true;
  document.body.className = "";
  keys = {};
  document.querySelectorAll(".down").forEach((b) => b.classList.remove("down"));
}
function start(fresh) {
  try {
    ignition();
  } catch {}
  if (fresh) {
    r = new Run();
    count = 3;
    ttl = 0;
  }
  $("#cab").hidden = !inside;
  mode = "play";
  last = performance.now();
  acc = 0;
  $("#menu").hidden = true;
  $("#hud").hidden = false;
  document.body.className = "play";
  render(0);
}
function pause() {
  if (mode === "play") {
    mode = "paused";
    menu();
  }
}
function say(t) {
  message = t;
  ttl = 2;
}
$("#start").onclick = () => start(mode !== "paused");
$("#restart").onclick = () => start(true);
$("#pause").onclick = pause;
$("#view").onclick = () => {
  inside = !inside;
  $("#cab").hidden = !inside;
};
$("#recover").onclick = () => {
  if (mode === "play" && count <= 0) {
    r.reset();
    say("Recovered +5 s");
  }
};
$("#gear").onclick = () => {
  manual = !manual;
  $("#gear").textContent = manual ? "Manual · Q / E" : "Auto gears";
};
if (matchMedia("(pointer:coarse)").matches) $("#gear").hidden = true;
window.onblur = pause;
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
window.onkeydown = (e) => {
  if (mode !== "play") return;
  if (e.code === "Tab" || e.code === "Enter") return;
  e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === "Escape") pause();
  if (e.code === "KeyC") $("#view").click();
  if (e.code === "KeyR") $("#recover").click();
  if (manual)
    r.gear = Math.max(
      1,
      Math.min(5, r.gear + (e.code === "KeyE") - (e.code === "KeyQ")),
    );
};
window.onkeyup = (e) => (keys[e.code] = false);
for (const b of document.querySelectorAll("[data-key]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys[b.dataset.key] = true;
    b.classList.add("down");
  };
  b.onlostpointercapture = () => {
    keys[b.dataset.key] = false;
    b.classList.remove("down");
  };
}
function render(dt) {
  const p = point(r.s),
    n = notes.find((v) => v.end > r.s);
  draw(r, inside, dt, keys.ArrowDown || keys.KeyS);
  $("#dot").setAttribute("cx", p.x);
  $("#dot").setAttribute("cy", -p.y);
  $("#clock").innerHTML =
    time(r.time + r.penalty) + "<br><small>" + Math.floor(r.s) + " m</small>";
  $("#speed").innerHTML =
    "<b>" +
    r.gear +
    "</b> " +
    Math.round(r.u * 3.6) +
    ' <small>km/h</small><i style="width:' +
    Math.min(100, (r.u / limits[r.gear]) * 100) +
    '%"></i>';
  $("#note").innerHTML = n
    ? (n.dir === "R" ? "↱ " : "↰ ") +
      n.grade +
      "<br><small>" +
      (n.start > r.s ? Math.ceil(n.start - r.s) + " m" : "TURN") +
      "</small>"
    : "FINISH<br>" + Math.ceil(finish - r.s) + " m";
  const next = notes[notes.indexOf(n) + 1];
  if (n && next && next.start - r.s < 105 && r.s >= n.start)
    $("#note").innerHTML +=
      "<span> › " + (next.dir === "R" ? "↱" : "↰") + next.grade + "</span>";
  $("#msg").textContent =
    count > 0
      ? Math.ceil(count)
      : r.hit
        ? "Impact +2 s"
        : ttl > 0
          ? message
          : Math.abs(r.d) > p.width
            ? "Loose shoulder"
            : p.gravel
              ? "Gravel"
              : "";
}
function loop(now) {
  requestAnimationFrame(loop);
  if (mode !== "play") return;
  const dt = Math.max(0, Math.min(0.5, (now - last) / 1000));
  last = now;
  acc += dt;
  const input = {
    gas: +!!(keys.ArrowUp || keys.KeyW),
    brake: +!!(keys.ArrowDown || keys.KeyS),
    turn: !!(keys.ArrowRight || keys.KeyD) - !!(keys.ArrowLeft || keys.KeyA),
    slide: +!!keys.Space,
    manual,
  };
  while (acc >= 1 / 120) {
    acc -= 1 / 120;
    ttl -= 1 / 120;
    if (count > 0) {
      count -= 1 / 120;
      continue;
    }
    const len = r.times.length;
    r.step(1 / 120, input);
    if (r.times.length > len)
      say("Split " + (len + 1) + " ・ " + time(r.times[len]));
    if (r.times.length === 3) {
      mode = "finish";
      best = Math.min(best || Infinity, r.times[2]);
      try {
        localStorage.feuerBest = best;
      } catch {}
      menu();
      break;
    }
  }
  if (mode === "play")
    sound(
      0.01 + r.u / limits[r.gear],
      input.gas,
      Math.abs(r.v) + (point(r.s).gravel ? r.u * 0.1 : 0),
    );
  render(dt);
}
menu();
render(0);
requestAnimationFrame(loop);
