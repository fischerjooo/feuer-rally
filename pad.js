// Poll even before a connection event: Chrome can expose the first pad only
// after a button press. Never keep an event's stale Gamepad object as input.
let current,
  previous = [],
  neutral = false,
  sonyCandidate = false,
  axes;
export function resetPad() {
  neutral = false;
}
export function forgetPad() {
  current = undefined;
  previous = [];
  neutral = false;
  sonyCandidate = false;
  axes = undefined;
}
const valid = (x) => Number.isFinite(x) && Math.abs(x) <= 1;
const value = (b) => (typeof b === "number" ? b : (b?.value ?? +!!b?.pressed));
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
    /054c|dualshock|dualsense|playstation|sony.*wireless controller/i.test(
      id,
    ) &&
    g.buttons.length >= 14
  )
    return "sony";
  if (/xbox|045e|xinput/i.test(id)) {
    if (g.buttons.length <= 12)
      return valid(g.axes[2]) && valid(g.axes[5]) ? "xboxRaw" : undefined;
    return "xbox";
  }
  if (/android.*(pad|controller)|8bitdo/i.test(id) && g.buttons.length >= 12)
    return "android";
}
export function poll() {
  let devices = [];
  try {
    devices = Array.from(navigator.getGamepads?.() || []);
  } catch {}
  const p =
    devices.find((g) => profile(g) === "standard") || devices.find(profile);
  const type = profile(p),
    id = p && [p.index, p.id, type].join(":");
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
  const action = [9, 0, 8, 3, 2, 4, 5, 12].find(
    (i) =>
      !changed && buttons[i] && !previous[i] && !(type === "sony" && i === 12),
  );
  previous = buttons;
  if (!turn && !buttons[1] && !gas && !brake) neutral = true;
  return {
    connected: !!p,
    changed,
    action,
    turn: neutral ? turn : 0,
    gas: neutral ? gas : 0,
    brake: neutral ? brake : 0,
    slide: neutral && !!buttons[1],
  };
}
