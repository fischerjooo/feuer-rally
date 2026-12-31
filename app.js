import { digital } from "./digital.js";

import { version } from "./package.json";
import { updates } from "./update.js";
import { poll, resetPad, forgetPad } from "./pad.js";
import { sound, ignition } from "./engine.js";
import {
  lake,
  sierra,
  Run,
  road,
  point,
  splits,
  pace,
  finish,
  limits,
} from "./stage.js";
import { scene } from "./view.js";
const buttons = digital(),
  touches = new Map();
const $ = (s) => document.querySelector(s),
  draw = scene($("canvas"));
let r = new Run(),
  mode = "ready",
  inside = 0,
  manual = false,
  count = 3,
  last = 0,
  acc = 0,
  message = "",
  ttl = 0,
  best = 0;
const refreshUpdate = updates(() => mode);
for (const label of document.querySelectorAll(".version"))
  label.textContent = "v" + version;
const full = $("#fullscreen");
function syncFull() {
  full.hidden = !document.fullscreenEnabled;
  const on = !!document.fullscreenElement;
  full.title = on ? "Exit fullscreen" : "Enter fullscreen";
  full.setAttribute("aria-label", full.title);
  full.setAttribute("aria-pressed", String(on));
  full.textContent = on ? "↙" : "⛶";
}
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    full.title = "Fullscreen unavailable";
  }
};
document.addEventListener("fullscreenchange", syncFull);
syncFull();
const stages = [
  ["", "Kesselpass", "AUSTRIA", "feuerBest", "Tarmac → Gravel → Tarmac"],
  [
    "saarijarvi",
    "Saarijärvi",
    "FINLAND",
    "feuerBestSaarijarvi",
    "Gravel → Paved causeway → Gravel",
  ],
  [
    "sierra",
    "Sierra Roja",
    "SPAIN",
    "feuerBestSierra",
    "Tarmac → Red gravel → Tarmac",
  ],
];
const index = sierra ? 2 : lake ? 1 : 0;
const [, title, country, record, surface] = stages[index];
const name = title.toUpperCase();
document.title = "Feuer Rally • " + title;
$("#brand").textContent = "SS 0" + (index + 1) + " / 03 ・ " + country;
const stage = $("#stage");
const choices = [stage, $("#alternate")];
let armed;
function showStages() {
  choices.forEach((button, i) => {
    const [route, other] = stages[(index + i + 1) % stages.length];
    button.textContent = (armed === button ? "Quit → " : "→ ") + other;
    button.onclick = () => {
      if (mode === "play") return;
      if (mode === "paused" && armed !== button) {
        armed = button;
        showStages();
        return;
      }
      const url = new URL(location.href);
      if (!route) url.searchParams.delete("stage");
      else url.searchParams.set("stage", route);
      location.replace(url);
    };
  });
}
try {
  best = +localStorage[record] || 0;
} catch {}
const time = (t) =>
  Math.floor(Math.round(t * 100) / 6000) +
  ":" +
  ((Math.round(t * 100) % 6000) / 100).toFixed(2).padStart(5, "0");
$("#map").setAttribute(
  "viewBox",
  sierra
    ? "-905 -1300 1320 1360"
    : lake
      ? "-205 -2220 320 2280"
      : "-180 -1390 710 1450",
);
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
let pad = {},
  padChoice;
// A replacement can occupy the same browser slot between animation frames.
for (const event of ["gamepadconnected", "gamepaddisconnected", "focus"]) {
  window.addEventListener(event, () => {
    forgetPad();
    pad = {};
    controller();
  });
}
function clear() {
  padChoice = undefined;
  resetPad();
  buttons.clear();
  touches.clear();
  document.querySelectorAll(".down").forEach((b) => b.classList.remove("down"));
}
function controller() {
  pad = poll();
  if (
    pad.changed ||
    document.body.hasAttribute("data-controller") !== pad.connected
  ) {
    clear();
    document.body.toggleAttribute("data-controller", pad.connected);
    $("#gear").hidden =
      !pad.connected && matchMedia("(pointer:coarse)").matches;
    if (!pad.connected && manual) $("#gear").click();
  }
  if (document.hidden || !document.hasFocus()) return;
  const a = pad.action;
  if (mode !== "play" && pad.connected && (!padChoice || padChoice.hidden)) {
    padChoice = $("#start");
    padChoice.focus();
  }
  if (mode === "play" && !pad.stick && a === 12 && !$("#update").hidden)
    return $("#update").click();
  if (mode !== "play") {
    if (a >= 12 && a <= 15) {
      const options = [
        $("#start"),
        ...choices,
        $("#gear"),
        $("#restart"),
        full,
        $("#update"),
      ].filter((b) => !b.hidden && !b.disabled);
      const from = Math.max(0, options.indexOf(padChoice));
      padChoice =
        options[
          (from + (a === 12 || a === 14 ? -1 : 1) + options.length) %
            options.length
        ];
      padChoice.focus();
    } else if (a === 1) {
      if (armed) {
        armed = false;
        showStages();
      } else if (mode === "paused") start(false);
      else {
        if (mode === "finish") {
          mode = "ready";
          menu();
        }
        padChoice = $("#start");
        padChoice.focus();
      }
    } else if (a === 0 && padChoice) {
      if (document.activeElement === padChoice && !padChoice.hidden)
        padChoice.click();
      else padChoice = undefined;
    } else if (a === 0 || a === 9) $("#start").click();
    else if (a === 8 && mode === "paused") $("#restart").click();
    else if (a === 3) stage.click();
    else if (a === 2) $("#gear").click();
  } else if (a === 9) pause();
  else if (a === 3) $("#view").click();
  else if (a === 2) $("#recover").click();
  else if (manual && (a === 4 || a === 5))
    r.gear = Math.max(1, Math.min(5, r.gear + (a === 4 ? -1 : 1)));
}
function menu() {
  refreshUpdate();
  armed = false;
  showStages();
  clear();
  sound();
  $("#info").innerHTML =
    (mode === "finish"
      ? name +
        " · FINISH　" +
        time(r.time + r.penalty) +
        "　+" +
        r.penalty +
        "s included<br>" +
        r.times.map((v) => time(v)).join("　")
      : name +
        "　 /　" +
        (finish / 1000).toFixed(2) +
        " KM<br>" +
        surface +
        "<br>HP = hairpin · 2 tight → 5 fast") +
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
}
function start(fresh) {
  if ($("#start").disabled) return;
  try {
    ignition();
  } catch {}
  // Menu navigation can still be held on the first physics tick.
  clear();
  pad = {};
  if (fresh) {
    r = new Run();
    call = null;
    count = 3;
    ttl = 0;
  }
  mode = "play";
  refreshUpdate();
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
  inside = (inside + 1) % 3;
  $("#view").textContent = ["CAM", "Driver", "Hood"][inside];
  $("#view").setAttribute(
    "aria-label",
    "Switch camera · " + (inside ? $("#view").textContent : "Chase"),
  );
};
$("#recover").onclick = () => {
  if (mode === "play" && count <= 0) {
    clear();
    pad = {};
    r.reset();
    call = null;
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
  else controller();
};
window.onkeydown = (e) => {
  if (
    e.code === "KeyF" &&
    !full.hidden &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  )
    full.click();
  if (
    e.code === "KeyU" &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    !e.repeat &&
    !$("#update").hidden
  )
    $("#update").click();
  if (mode !== "play" && e.code === "KeyT" && !e.repeat)
    choices[+e.shiftKey].click();
  if (mode !== "play") return;
  if (e.code === "Tab" || e.code === "Enter") return;
  e.preventDefault();
  if (!e.repeat) buttons.put(e.code, e.code, e.timeStamp);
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
window.onkeyup = (e) => buttons.put(e.code, null, e.timeStamp);
for (const b of document.querySelectorAll("[data-key]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, b);
    buttons.put(e.pointerId, b.dataset.key, e.timeStamp);
    b.classList.add("down");
  };
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      (e) => {
        if (touches.get(e.pointerId) !== b) return;
        touches.delete(e.pointerId);
        buttons.put(e.pointerId, null, e.timeStamp);
        if (![...touches.values()].includes(b)) b.classList.remove("down");
      };
}
const clock = $("#clock span"),
  metres = $("#clock small"),
  gear = $("#speed b"),
  speed = $("#speed span"),
  rev = $("#speed i"),
  note = $("#note"),
  msg = $("#msg");
let lastNote, call;
const arrow = (n) => (n.dir === "R" ? "↱" : "↰") + n.grade;
function label(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
function render(dt) {
  const brake =
    +!!(buttons.keys("ArrowDown") || buttons.keys("KeyS")) || pad.brake || 0;
  const p = point(r.s),
    {
      current: n,
      linked,
      action,
      hazard,
    } = (call = pace(r.s, Math.max(0, r.u), call, {
      brake,
      ax: r.ax,
      held: r.brakeTime,
      time: r.time,
    }));
  draw(r, inside, dt, brake);
  note.classList.toggle("ease", action === "EASE" && !linked);
  $("#dot").setAttribute("cx", p.x);
  $("#dot").setAttribute("cy", -p.y);
  label(clock, time(r.time + r.penalty));
  label(metres, Math.floor(r.s) + " m");
  label(gear, r.u < 0 ? "R" : String(r.gear));
  label(speed, String(Math.round(Math.abs(r.u) * 3.6)));
  rev.style.width = Math.min(100, (Math.abs(r.u) / limits[r.gear]) * 100) + "%";
  note.classList.toggle("slow", action === "BRAKE" && !linked);
  const extra = action && !linked ? action : hazard || "";
  const detail = linked
    ? '<span class="' +
      action +
      '">› ' +
      arrow(linked) +
      " " +
      action +
      "</span>"
    : n && n.start > r.s
      ? Math.ceil(n.start - r.s) + " m"
      : "TURN";
  const cue = n
    ? arrow(n) +
      (extra ? " " + extra : "") +
      "<br><small>" +
      detail +
      "</small>"
    : "FINISH<br>" + Math.ceil(finish - r.s) + " m";
  if (cue !== lastNote) note.innerHTML = lastNote = cue;
  label(
    msg,
    String(
      count > 0
        ? Math.ceil(count)
        : r.hit
          ? "Impact +2 s"
          : ttl > 0
            ? message
            : Math.abs(r.d) > p.width
              ? r.stuck > 1
                ? "Hold brake to reverse · ↺ +5 s"
                : "Loose shoulder"
              : (r.s < 24 ? p.gravel : p.gravel !== point(r.s - 24).gravel)
                ? p.gravel
                  ? "Gravel"
                  : "Tarmac"
                : "",
    ),
  );
}
function loop(now) {
  requestAnimationFrame(loop);
  controller();
  if (mode !== "play") return;
  const dt = Math.max(0, Math.min(0.5, (now - last) / 1000));
  last = now;
  acc += dt;
  while (acc >= 1 / 120) {
    acc -= 1 / 120;
    const down = buttons.at(now - acc * 1000);
    const input = {
      gas: +!!(down("ArrowUp") || down("KeyW")) || pad.gas || 0,
      brake: +!!(down("ArrowDown") || down("KeyS")) || pad.brake || 0,
      turn:
        !!(down("ArrowRight") || down("KeyD")) -
          !!(down("ArrowLeft") || down("KeyA")) ||
        pad.turn ||
        0,
      slide: +!!(down("Space") || pad.slide),
      manual,
    };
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
        localStorage[record] = best;
      } catch {}
      menu();
      break;
    }
  }
  if (mode === "play")
    sound(
      0.01 + Math.abs(r.u) / limits[r.gear],
      +!!(buttons.keys("ArrowUp") || buttons.keys("KeyW")) || pad.gas || 0,
      Math.abs(r.v) + (point(r.s).gravel ? Math.abs(r.u) * 0.1 : 0),
    );
  render(dt);
}
menu();
render(0);
requestAnimationFrame(loop);
