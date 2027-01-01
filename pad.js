// Poll even before a connection event: Chrome can expose the first pad only
// after a button press. Never keep an event's stale Gamepad object as input.
let lookReady = false;
let current,
  previous = [],
  stick = 0,
  neutral = false,
  hat = false,
  sonyCandidate = false,
  axes;
export function resetPad() {
  lookReady = false;
  neutral = false;
}
export function forgetPad() {
  current = undefined;
  previous = [];
  stick = 0;
  lookReady = false;
  neutral = false;
  hat = false;
  sonyCandidate = false;
  axes = undefined;
}
const valid = (x) => Number.isFinite(x) && Math.abs(x) <= 1;
const value = (b) => (typeof b === "number" ? b : (b?.value ?? +!!b?.pressed));
// Android Chromium's UnknownGamepadMappings can export canonical inputs
// with mapping="". Reserve guided testing for ambiguous layouts.
let verified,
  candidate,
  step = 0;
function identity(g) {
  return [g.index, g.id, g.axes.length, g.buttons.length].join(":");
}
function probe(g, inspect) {
  if (!g || !inspect) {
    candidate = undefined;
    step = 0;
    return "";
  }
  if (identity(g) !== candidate) {
    candidate = identity(g);
    step = 0;
  }
  const gas = value(g.buttons[7]),
    brake = value(g.buttons[6]),
    turn = g.axes[0];
  const rest = gas < 0.04 && brake < 0.04 && Math.abs(turn) < 0.14;
  const stages = [
    ["Release both triggers and centre the stick", rest],
    ["Squeeze right trigger · Gas", gas > 0.55 && brake < 0.04],
    ["Release both triggers", rest],
    ["Squeeze left trigger · Brake", brake > 0.55 && gas < 0.04],
    ["Release both triggers", rest],
    ["Steer left", turn < -0.55 && gas < 0.04 && brake < 0.04],
    ["Centre the stick", rest],
  ];
  if (stages[step][1]) step++;
  if (step === stages.length) {
    verified = candidate;
    step = 0;
    return "";
  }
  return stages[step][0];
}
// Chromium Android may append two extra axes to the four stick axes.
// Require the complete canonical button bank. Never reinterpret stick axes
// as pedals on this path, regardless of the current trigger positions.
function canonicalRaw(g) {
  if (![4, 6].includes(g.axes.length) || ![16, 17].includes(g.buttons.length))
    return false;
  for (let i = 0; i < g.axes.length; i++) if (!valid(g.axes[i])) return false;
  for (let i = 0; i < g.buttons.length; i++) {
    const b = g.buttons[i];
    if (b == null || !valid(value(b)) || value(b) < 0) return false;
  }
  return true;
}
function profile(g) {
  if (
    !g ||
    g.connected === false ||
    !valid(g.axes?.[0]) ||
    !(g.buttons?.length >= 10)
  )
    return;
  for (let i = 0; i < 10; i++)
    if (g.buttons[i] == null || !valid(value(g.buttons[i]))) return;
  if (g.mapping === "standard") return "standard";
  if (g.mapping || g.axes.length < 2) return;
  const id = g.id || "";
  if (
    /flight stick|flightstick|steering wheel|joystick|throttle quadrant|hotas/i.test(
      id,
    )
  )
    return;
  const testable = g.axes.length >= 4 && g.buttons.length >= 16;
  if (
    !/razer|1532/i.test(id) &&
    /054c|dualshock|dualsense|playstation|sony.*wireless controller/i.test(
      id,
    ) &&
    g.buttons.length >= 14
  )
    return "sony";
  if (canonicalRaw(g)) return "XInput";
  if (/razer|1532/i.test(id))
    return testable
      ? identity(g) === verified
        ? "tested"
        : "check"
      : undefined;
  if (/xbox|045e|xinput/i.test(id)) {
    if (g.buttons.length <= 12)
      return valid(g.axes[2]) && valid(g.axes[5]) ? "xboxRaw" : undefined;
    return "xbox";
  }
  if (/android.*(pad|controller)|8bitdo/i.test(id) && g.buttons.length >= 12)
    return "android";
  if (testable) return identity(g) === verified ? "tested" : "check";
}
// Only format raw inputs on the local test screen. Never store the device ID.
function describe(devices, selected, error) {
  if (error) return error;
  const rows = devices
    .filter((g) => g && g.connected !== false)
    .map((g) => {
      const buttons = Array.from(g.buttons || [], (b, i) =>
        value(b) > 0.04 ? i + "=" + value(b).toFixed(2) : "",
      ).filter(Boolean);
      const axes = Array.from(g.axes || [], (x, i) =>
        valid(x) && Math.abs(x) > 0.05 ? i + "=" + x.toFixed(2) : "",
      ).filter(Boolean);
      return [
        g.id || "Unnamed controller",
        "Slot " +
          g.index +
          " · " +
          (g.mapping || "raw") +
          " · " +
          (g === selected
            ? profile(g) + " active"
            : profile(g) === "check"
              ? "unverified · touch on"
              : profile(g)
                ? "standby"
                : "unsupported — touch stays on"),
        "Axes (" + (g.axes?.length || 0) + ") " + (axes.join(" ") || "neutral"),
        "Buttons (" +
          (g.buttons?.length || 0) +
          ") " +
          (buttons.join(" ") || "released"),
      ].join("\n");
    });
  return (
    rows.join("\n\n") ||
    "No device exposed. Try the game directly in Chrome, then reconnect and press a button."
  );
}
export function poll(inspect = false, driving = false) {
  let devices = [],
    error;
  try {
    if (!navigator.getGamepads)
      error =
        globalThis.isSecureContext === false
          ? "Open the HTTPS game in Chrome."
          : "Gamepad API unavailable in this browser.";
    else devices = Array.from(navigator.getGamepads() || []);
  } catch {
    error = "Gamepad access blocked. Open the game directly in Chrome.";
  }
  if (
    verified &&
    !devices.some(
      (g) =>
        g &&
        g.connected !== false &&
        g.axes &&
        g.buttons &&
        identity(g) === verified,
    )
  )
    verified = undefined;
  const active = (g) => profile(g) && profile(g) !== "check";
  let p =
    devices.find((g) => profile(g) === "standard") || devices.find(active);
  const pending = !p && devices.find((g) => profile(g) === "check");
  const prompt = probe(pending, inspect);
  if (pending && profile(pending) === "tested") p = pending;
  const type = profile(p),
    id = p && identity(p)+":"+type;
  const changed = id !== current;
  if (changed) {
    forgetPad();
    current = id;
  }
  const raw = p?.buttons || [],
    a = p?.axes || [];
  // Linux/Android raw Xbox exposes LT/RT at 2/5, Sony at 3/4.
  // Arm signed axes only after seeing BOTH at their released stops.
  // A held trigger can expose the pad. Require a released mate at
  // discovery so later stick movement cannot qualify a centered layout.
  if (changed && type === "sony")
    sonyCandidate =
      valid(a[3]) &&
      valid(a[4]) &&
      (Math.max(a[3], a[4]) < -0.93 ||
        (a.length === 6 &&
          Math.min(a[3], a[4]) < -0.93 &&
          Math.max(a[3], a[4]) > 0.93));
  if (!axes && (type === "xboxRaw" || sonyCandidate)) {
    const pair = type === "xboxRaw" ? [2, 5] : [3, 4];
    if (pair.every((i) => valid(a[i]) && a[i] < -0.93)) axes = pair;
  }
  const xbox = [0, 1, 2, 3, 4, 5, -1, -1, 6, 7];
  const sony = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9];
  const buttons = Array.from(raw, (_, i) => {
    const b =
      raw[type === "xboxRaw" ? xbox[i] : type === "sony" ? (sony[i] ?? i) : i];
    return !!b?.pressed || value(b) > 0.5;
  });
  const trigger = (i) => {
    if (type === "xboxRaw" && !axes) return 0;
    if (axes && !valid(a[axes[i]])) return 0;
    const b = raw[i + 6];
    const v =
      axes && valid(a[axes[i]])
        ? (a[axes[i]] + 1) / 2
        : Math.max(0, value(b), b?.pressed && !b.value ? 1 : 0);
    return v < 0.04 ? 0 : v;
  };
  const gas = trigger(1),
    brake = trigger(0);
  const axis = a[0] || 0;
  const turn = (Math.sign(axis) * Math.max(0, Math.abs(axis) - 0.14)) / 0.86;
  // Linux-style raw XInput has two signed triggers and a separate hat.
  // Never borrow the stick or trigger axes. Require a neutral hat sample.
  if(type==="xboxRaw"&&axes&&a.length===8){
    if(a[6]===0&&a[7]===0)hat=true
    if(hat){
      buttons[12]=a[7]===-1;buttons[13]=a[7]===1
      buttons[14]=a[6]===-1;buttons[15]=a[6]===1
    }
  }
  const directions = hat ||
    type === "standard" ||
    type === "XInput" ||
    type === "android" ||
    type === "tested";
  // One move per stick excursion. D-pad and stick share the edge latch.
  const y = valid(a[1]) ? a[1] : 0;
  const movement = absAxis(axis, y);
  function absAxis(x, y) {
    return Math.abs(x) > Math.abs(y) ? (x < 0 ? 14 : 15) : y < 0 ? 12 : 13;
  }
  const strength = Math.max(Math.abs(axis), Math.abs(y));
  if (strength < 0.35) stick = 0;
  else if (!stick && strength > 0.68) stick = movement;
  if (stick) buttons[stick] = true;
  // In a driving sample, handbrake is continuous and must not consume a shift or camera edge.
  const order = driving ? [9, 3, 2, 4, 5, 12] : [9, 0, 1, 8, 3, 2, 4, 5, 12, 13, 14, 15];
  const action = order.find(
    (i) =>
      !changed &&
      buttons[i] &&
      !previous[i] &&
      (i < 12 || directions || stick === i),
  );
  previous = buttons;
  if (!turn && !buttons[1] && !gas && !brake) neutral = true;
  // Chromium canonical button triggers (including Android Junglecat)
  // leave axes 2/3 for the stick. Linux signed LT/RT occupy 2/5 instead.
  const right = type === "standard" || type === "XInput" ? 2 :
    type === "xboxRaw" && axes ? 3 : -1;
  const xLook = a[right], yLook = a[right + 1];
  const usable = driving && right >= 0 && valid(xLook) && valid(yLook);
  const radius = usable ? Math.hypot(xLook, yLook) : 0;
  if (!usable) lookReady = false;
  else if (radius <= 0.16) lookReady = true;
  const gain = lookReady && radius > 0.16 ?
    Math.min(1, (radius - 0.16) / 0.84) / radius : 0;
  return {
    diagnostic: inspect ? describe(devices, p, error) : undefined,
    prompt,
    lookX: gain ? xLook * gain : 0,
    lookY: gain ? yLook * gain : 0,
    detected: devices.some((g) => g && g.connected !== false),
    connected: !!p,
    changed,
    action,
    stick,
    turn: neutral ? turn : 0,
    gas: neutral ? gas : 0,
    brake: neutral ? brake : 0,
    slide: neutral && !!buttons[1],
  };
}
