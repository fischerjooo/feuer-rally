import {bends,survey,surveyNotes} from "./falke.js"
export const { sin, cos, abs, min, max, atan2, PI } = Math,
  clamp = (v, l, h) => max(l, min(v, h));
const route = new URLSearchParams(globalThis.location?.search).get("stage");
export const falke=(route==="falke" || (route===null && typeof document!=="undefined")),lake = route === "saarijarvi",
  sierra = route === "sierra";
const dirtStart = 430,
  dirtEnd = 1810;

export const road = [],
  notes = [];
let x = 0,
  y = 0,
  a = 0;
function section(n, angle = 0, r = 0) {
  const start = road.length;
  if (angle)
    notes.push({
      start,
      end: start + n,
      dir: angle > 0 ? "R" : "L",
      grade: r < 32 ? "HP" : r < 45 ? "2" : r < 65 ? "3" : r < 90 ? "4" : "5",
      r,
    });
  for (let i = 0; i < n; i++) {
    const s = road.length,
      k = ((angle * PI) / 180 / n) * (1 - 0.23 * cos((2 * PI * (i + 0.5)) / n));
    const inland = clamp(max(764 - s, s - 1042) / 130, 0, 1);
    const h = sierra
      ? 52 * (1 - cos(s / 430)) + 2.2 * sin(s / 57)
      : lake
        ? (3.3 * sin(s / 46) + 1.4 * sin(s / 21) + 5) *
          inland *
          inland *
          (3 - 2 * inland)
        : 0.026 * s + 5 * sin(s / 83) + 1.8 * sin(s / 39);
    // Fixed stage-space washboard pockets; sample the same two-metre grid as the road mesh.
    const gravel = sierra
      ? s >= dirtStart && s < dirtEnd
      : lake
        ? s < 820 || s >= 990
        : s >= 405 && s < 1160;
    const loose = gravel
      ? max(0, sin(s * 0.087 + 1) * 0.7 + 0.3 * cos(s * 0.141))
      : 0;
    road.push({
      loose,
      s,
      x,
      y,
      a,
      h: h + loose * 0.085 * sin(s * 0.71),
      bank: loose * 0.022 * sin(s * 0.39) - clamp(k * 2, -0.075, 0.075),
      width: sierra
        ? 3.62 + 0.42 * cos(s / 85) + min(0.55, abs(k) * 16)
        : lake
          ? gravel
            ? 3.45 + 0.31 * sin(s / 71)
            : 3.2
          : 3.75 + 0.45 * cos(s / 98),
      gravel,
    });
    a += k / 2;
    x += sin(a);
    y += cos(a);
    a += k / 2;
  }
}
// straight, turn degrees, nominal radius
for (const [n, d, r] of falke?bends:sierra
  ? [
      [95, 64, 78],
      [52, -91, 54],
      [88, 39, 86],
      [69, 136, 35],
      [94, -42, 95],
      [70, -152, 30],
      [110, 72, 60],
      [36, -94, 43],
      [92, 52, 76],
      [45, 51, 51],
      [104, -139, 33],
      [80, 83, 44],
      [42, -58, 72],
      [97, 43, 103],
      [40, -84, 55],
      [125, 105, 42],
      [58, -51, 68],
      [110, -28, 139],
    ]
  : lake
    ? [
        [88, -28, 135],
        [34, 52, 89],
        [48, -61, 67],
        [37, 46, 94],
        [105, -31, 80],
        [63, 25, 122],
        [278, 69, 54],
        [42, -113, 44],
        [73, 56, 83],
        [39, -65, 62],
        [60, 101, 40],
        [48, -73, 72],
        [88, 40, 117],
        [28, -41, 91],
        [144, 26, 153],
      ]
    : [
        [126, 42, 105],
        [41, -54, 75],
        [70, 101, 46],
        [88, -169, 26],
        [82, 34, 83],
        [65, -40, 70],
        [80, 166, 24],
        [94, -66, 54],
        [46, 58, 90],
        [120, -82, 48],
        [90, 48, 71],
        [45, 36, 100],
        [105, -42, 65],
      ]) {
  section(n);
  section(Math.round((abs(d) * PI * r) / 180), d, r);
}
section(140);
// Ease entry and exit of banked sections across the wheelbase.
const banks = road.map((p) => p.bank);
road.forEach((p, i) => {
  if (i > 5 && i < road.length - 6)
    p.bank = banks.slice(i - 5, i + 6).reduce((a, b) => a + b) / 11;
});
if(falke){survey(road);surveyNotes(road,notes)}
export const finish = road.length - 35,
  splits = [Math.floor(finish / 3), Math.floor((finish * 2) / 3), finish];
export const rocks = road
  .filter((p) => p.gravel && p.s >= (lake ? 100 : 430) && p.s % 46 === 0)
  .map((p) => ({ s: p.s, d: (p.width + 1.45) * (p.s % 92 ? 1 : -1) }));
// Shallow ripples at the edge, shared by tyre contact and shoulder vertices.
export function rut(p, d) {
  const out = abs(d) - p.width;
  if (out > 0)
    return (
      max(0, min(1, out, 3 - out)) *
      0.034 *
      sin(p.s * 0.79 + Math.sign(d)) *
      cos(p.s * 0.17)
    );

  return (p.crown||0)*max(0,1-abs(d)/p.width)-0.058 * p.loose * max(0, 1 - abs(abs(d) - 0.92) / 0.5);
}
export function point(s) {
  s = clamp(s, 0, road.length - 1.01);
  const p = road[Math.floor(s)],
    q = road[p.s + 1],
    t = s - p.s;
  return {
    ...p,
    loose: p.loose + (q.loose - p.loose) * t,
    bank: p.bank + (q.bank - p.bank) * t,
    x: p.x + (q.x - p.x) * t,
    y: p.y + (q.y - p.y) * t,
    h: p.h + (q.h - p.h) * t,
    a: p.a + (q.a - p.a) * t,
    s,
  };
}
// Predict a conservative turn-in point using upcoming surface and grade.
export function brakeAdvice(s, u, n) {
  if (!n || n.start <= s || n.start - s > 180) return false;
  const target2 = n.r * 4.2;
  if (u * u <= target2 + 12) return false;
  // Carry elevation through reaction time too, including a downhill approach.
  const react = min(n.start, s + u * 0.48);
  let energy = u * u + 19.62 * (point(s).h - road[n.start].h);
  for (let i = react; i < n.start; i += 4) {
    const end = min(n.start, i + 4);
    const surface = road[Math.floor(i)];
    const grip = surface.gravel ? 5.1 - 0.85 * surface.loose : 7.6;
    energy -= 2 * grip * (end - i);
    if (energy <= target2) return false;
  }
  return energy > target2;
}
export const limits = [0, 15, 24, 34, 45, 56];
// Surveyed crests and the start of loose running, in stage metres.
export const hazards = falke ? road.filter((p,i)=>i>0&&i<finish&&(p.gravel!==road[i-1].gravel||p.h>road[i-1].h&&p.h>=road[i+1].h)).map(p=>({s:p.s,label:p.gravel!==road[p.s-1].gravel?(p.gravel?"GRAVEL":"PAVED"):"CREST"})) : (
  sierra
    ? [dirtStart, 1232, 1462]
    : lake
      ? [46, 319, 406, 657, 990, 1224, 1495, 1768, 1855, 2128]
      : [107, 405, 765, 1262, 1762]
).map((s) => ({
  s,
  label: s === (sierra ? dirtStart : lake ? 990 : 405) ? "GRAVEL" : "CREST",
}));
export function pace(s, u, previous, pedal) {
  const i = notes.findIndex((n) => n.end > s);
  if (i < 0) return {};
  const current = notes[i];
  const turning = s >= current.start;
  const next = notes[i + 1];
  const linked = turning && next && next.start - s <= 105 ? next : null;
  const target = linked || current;
  const hazard = hazards.find((h) => h.s > s && h.s <= s + (
    h.label === "CREST" && target.start > h.s && target.start - h.s < 1.8*u
      ? clamp(4.1*u,60,180) : 60
  ));
  // Allow a short lift before braking on a link. Hold advice through small
  // speed fluctuations, but release immediately after slowing or passing entry.
  const held =
    previous?.target === target &&
    u * u > target.r * 4.2 + 12 &&
    s < target.start;
  const soon = (seconds) =>
    brakeAdvice(Math.min(target.start - 0.01, s + u * seconds), u, target);
  let action = "";
  if (s < target.start) {
    if (
      brakeAdvice(s, u, target) ||
      (held && previous.action === "BRAKE" && soon(0.25))
    )
      action = "BRAKE";
    else if (
      (linked || (held && previous.action)) &&
      soon(held && previous.action ? 1.15 : 0.9)
    )
      action = "LIFT";
  }
  // Predict the speed after a short pedal reaction. Keep the linked
  // arrow intact and never attach a release cue to the wrong bend.
  const limit = Math.sqrt(target.r * 4.2);
  const near =
    s < target.start
      ? target.start - s < u * 2.2
      : s < (target.start + target.end) / 2;
  // Carry a short release margin across pedal taps, never across bends.
  const time = pedal?.time ?? 0;
  let until = previous?.target === target ? previous.until : undefined;
  const settling = time < until && pedal?.ax < 1 && u < limit + 2.5;
  let easing =
    previous?.target === target &&
    previous.easing &&
    (u < limit + 1.5 || settling);
  if (!easing) until = undefined;
  if (easing) action = "";
  if (
    pedal?.brake > 0.08 &&
    (pedal.held ?? Infinity) >= 0.09 &&
    u > 3 &&
    near &&
    (!linked || u <= Math.sqrt(current.r * 4.2) + 0.5)
  ) {
    if (
      u + 0.2 * min(0, pedal.ax) <= limit + 0.35 &&
      (pedal.ax < -1 || easing)
    ) {
      action = "EASE";
      easing = true;
      if (pedal.time !== undefined) until = time + 0.35;
    } else if (action === "LIFT") action = "";
  }
  return {
    current,
    linked,
    target,
    action,
    hazard: hazard?.label,
    easing,
    until,
  };
}
