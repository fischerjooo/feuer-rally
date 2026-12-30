export const { sin, cos, abs, min, max, atan2, PI } = Math,
  clamp = (v, l, h) => max(l, min(v, h));
const route = new URLSearchParams(globalThis.location?.search).get("stage");
export const lake = route === "saarijarvi",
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
for (const [n, d, r] of sierra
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

  return -0.058 * p.loose * max(0, 1 - abs(abs(d) - 0.92) / 0.5);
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
// Tyres follow the same even-metre height samples as the rendered road.
// Local coordinates are lateral and forward, in metres.
function contact(p, d) {
  return p.h + d * p.bank + rut(p, d);
}
function ride(r, dt) {
  const yaw = r.a - point(r.s).a,
    c = cos(yaw),
    b = sin(yaw);
  let load = 0;
  for (const w of r.wheels) {
    const s = clamp(r.s + w.forward * c - w.side * b, 0, finish + 3),
      i = Math.floor(s / 2) * 2,
      d = r.d + w.side * c + w.forward * b,
      h = contact(road[i], d),
      ground = h + ((contact(road[i + 2], d) - h) * (s - i)) / 2;
    if (!dt) {
      w.body = ground;
      w.speed = 0;
    }
    // Spring and relative damper. Limit high frequency tyre impacts and
    // retain contact in this planar model, even over steep crest transitions.
    const travel = ground - w.body,
      relative = dt ? (ground - w.ground) / dt - w.speed : 0;
    const acceleration = clamp(145 * travel + 16 * relative, -14, 14);
    w.speed += dt * acceleration;
    w.body = ground + clamp(w.body + w.speed * dt - ground, -0.13, 0.13);
    w.ground = ground;
    w.load +=
      min(1, dt * 15) * (clamp(1 + acceleration / 26, 0.55, 1.35) - w.load);
    load += w.load;
  }
  r.load = load / 4;
}
// Body-space impulse per unit mass. Effective yaw inertia per mass
// is 1.45 m². Glancing contacts retain most along-rail momentum.
export function impact(r, angle, rock) {
  const nx = cos(angle),
    ny = sin(angle);
  const closing = -(r.u * nx + r.v * ny);
  if (closing <= 0) return 0;
  const lever = clamp(
    1.45 * Math.sign(r.u) * ny - 0.76 * Math.sign(r.v) * nx,
    -0.85,
    0.85,
  );
  const approach = closing - r.w * lever;
  if (approach <= 0) return 0;
  const j = ((rock ? 1.14 : 1.26) * approach) / (1 + (lever * lever) / 1.45);
  const drag = clamp(
    r.v * nx - r.u * ny,
    -j * (rock ? 0.6 : 0.24),
    j * (rock ? 0.6 : 0.24),
  );
  r.u += j * nx + drag * ny;
  r.v += j * ny - drag * nx;
  r.w = clamp(r.w + (j * lever) / 1.45, -3, 3);
  for (const wheel of r.wheels)
    wheel.speed += clamp(
      j * 0.055 * (nx * wheel.forward + ny * wheel.side),
      -1.3,
      1.3,
    );
  return closing;
}

export class Run {
  constructor() {
    this.time = this.penalty = this.impacts = 0;
    this.times = [];
    this.reset(0);
  }
  reset(s = this.s) {
    if (arguments.length === 0) this.penalty += 5;
    const p = point(s);
    Object.assign(this, {
      s,
      x: p.x,
      y: p.y,
      a: p.a,
      u: 0,
      v: 0,
      w: 0,
      d: 0,
      steer: 0,
      rearLock: 0,
      brakeTime: 0,
      wheels: [-1, 1].flatMap((side) =>
        [1.16, -1.39].map((forward) => ({
          side: side * 0.8,
          forward,
          load: 1,
        })),
      ),
      ax: 0,
      ay: 0,
      gear: 1,
      hit: 0,
      stuck: 0,
      reverseTime: 0,
    });
    ride(this, 0);
  }
  step(dt, { turn = 0, gas = 0, brake = 0, slide = 0, manual = false } = {}) {
    if (this.times.length === 3) return;
    this.time += dt;
    this.brakeTime = brake > 0.08 ? this.brakeTime + dt : 0;
    const p = point(this.s),
      rough = abs(this.d) > p.width,
      mu = rough ? 0.36 : p.gravel ? 0.76 - 0.14 * p.loose : 1.08;
    let { u, v, w, gear } = this;
    if (!manual) {
      if (u > limits[gear] * 0.94 && gear < 5) gear++;
      else if (gear > 1 && u < limits[gear - 1] * 0.75) gear--;
    }
    this.gear = gear;
    this.steer += ((turn * 0.55) / (1 + 0.004 * u * u) - this.steer) * dt * 9;
    // Blend out drive torque as the service pedal closes. Handbrake stays independent.
    // Rear tyres spin back up progressively after the lever is released.
    if (slide || this.rearLock > 0.0001)
      this.rearLock +=
        (slide - this.rearLock) * (1 - Math.exp(-dt / (slide ? 0.035 : 0.095)));
    else this.rearLock = 0;
    gas *= (1 - brake) * (1 - this.rearLock);
    // Project the road plane into the car frame, including sideslip.
    const slope = (point(this.s + 1).h - point(this.s - 1).h) / 2,
      cross = p.bank + (rut(p, this.d + 0.8) - rut(p, this.d - 0.8)) / 1.6,
      yaw = this.a - p.a,
      gravity = 9.81 / Math.hypot(1, slope, cross);

    const traction = (mu * gravity * this.load) / 9.81,
      drive = gas * (u < limits[gear] ? 7.6 / gear ** 0.52 : 0),
      stop = brake * min(10, traction * 9) + this.rearLock * 3;
    const long = clamp(drive - stop, -traction * 9, traction * 8);
    this.ax +=
      (long -
        0.003 * u * u -
        p.loose * 0.06 * u -
        (rough ? 0.45 + 0.2 * max(u, 0) + 2.05 * clamp(u / 6, 0, 1) : 0.36) -
        gravity * (slope * cos(yaw) + cross * sin(yaw)) -
        this.ax) *
      dt *
      18;
    // Effective cornering stiffness shifts less than static load. Full transfer
    // starves the rear axle and can yaw a straight stop uphill on crossfall.
    const front = clamp(0.55 - 0.009 * long, 0.32, 0.78);
    const grip =
      mu *
      gravity *
      this.load *
      Math.sqrt(max(0.15, 1 - (long / (traction * 11)) ** 2));
    const f =
      front *
      grip *
      Math.tanh(10 * (this.steer - atan2(v + 1.16 * w, max(u, 3))));
    const b =
      (1 - front) *
      grip *
      (1 - this.rearLock * 0.81) *
      Math.tanh(-12 * atan2(v - 1.39 * w, max(u, 3)));
    this.ay = f + b;
    const blend = clamp((u - 3) / 5, 0, 1);
    this.w =
      blend * (w + (f * 1.16 - b * 1.39 - w * 0.48) * dt) +
      ((1 - blend) * u * Math.tan(this.steer)) / 2.55;
    this.v =
      blend *
        (v +
          (this.ay -
            w * u -
            gravity * (cross * cos(yaw) - slope * sin(yaw)) -
            0.48 * v) *
            dt) +
      (1 - blend) * this.w * 1.39;
    // Tyres need time to scrub off the sideways velocity of an impact,
    // even below the normal low-speed kinematic blend.
    if (this.hit > 0.5 && blend < 1) {
      const hold = Math.exp(-dt * 5) * (1 - blend);
      this.v += hold * (v - this.v);
      this.w += hold * (w - this.w);
    }
    this.u = max(0, u + (this.ax + (this.hit ? blend : 1) * w * v) * dt);
    // A stopped shoulder hold on brake selects a slow reverse. A normal
    // service stop on the racing line can never select reverse.
    this.reverseTime =
      brake > 0.5 && !slide && u < 0.1 && (rough || this.reverseTime > 0.45)
        ? this.reverseTime + dt
        : 0;
    if (this.reverseTime > 0.45) {
      this.u = max(-3, u - 2.6 * brake * dt);
      this.ax = 0;
    } else if (u < 0) this.u = min(0, u + (gas ? 7 : 3) * dt);
    else if (!gas && u < 0.15) this.u = 0;
    this.stuck = rough && abs(this.u) < 0.5 ? this.stuck + dt : 0;
    this.a += this.w * dt;
    this.x += (this.u * sin(this.a) + this.v * cos(this.a)) * dt;
    this.y += (this.u * cos(this.a) - this.v * sin(this.a)) * dt;
    // Local arc projection prevents jumping to a neighbouring switchback
    let t = this.s;
    for (let i = 0; i < 3; i++) {
      const q = point(t);
      t = clamp(
        t + (this.x - q.x) * sin(q.a) + (this.y - q.y) * cos(q.a),
        0,
        finish,
      );
    }
    const q = point(t);
    this.s = t;
    this.d = (this.x - q.x) * cos(q.a) - (this.y - q.y) * sin(q.a);
    this.hit = max(0, this.hit - dt);
    // Rounded rock envelope and continuous guardrail share a single
    // limit. Resolve position separately so only closing velocity rebounds.
    const side = Math.sign(this.d),
      rock =
        q.gravel && rocks.find((b) => abs(t - b.s) < 2.2 && b.d * side > 0);
    const z = rock ? (t - rock.s) / 2.2 : 0;
    const edge = rock
      ? min(q.width + 2, abs(rock.d) - 1.56 + 2.2 * z * z)
      : q.width + 2;
    const start = !t && this.y < 0;
    if (start || abs(this.d) > edge) {
      this.d = side * min(abs(this.d), edge - 0.002);
      this.x = q.x + this.d * cos(q.a);
      this.y = q.y - this.d * sin(q.a);
      const normal = start ? q.a : q.a + atan2(-side, rock ? 2 * z : 0);
      if (impact(this, normal - this.a, !!rock) > 0.05) {
        if (!this.hit) {
          this.penalty += 2;
          this.impacts++;
        }
        this.hit = 1;
      }
    }
    ride(this, dt);
    if (t >= splits[this.times.length])
      this.times.push(this.time + this.penalty);
  }
}

// Surveyed crests and the start of loose running, in stage metres.
const hazards = (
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
  const hazard = hazards.find((h) => h.s > s && h.s - s <= 60);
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
