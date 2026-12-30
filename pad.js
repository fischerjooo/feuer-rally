// Suppress held edges across connection, focus and stage boundaries.
let current,
  previous = [],
  neutral = false;
export function resetPad() {
  neutral = false;
}
export function poll() {
  let pads = [];
  try {
    pads = navigator.getGamepads?.() || [];
  } catch {}
  const p = Array.from(pads).find(
    (g) =>
      g?.connected &&
      g.mapping === "standard" &&
      g.buttons.length >= 10 &&
      g.axes.length,
  );
  const id = p && p.index + ":" + p.id;
  const changed = id !== current;
  current = id;
  const buttons = p ? p.buttons.map((b) => b.pressed) : [];
  const axis = p?.axes[0] || 0;
  const turn = (Math.sign(axis) * Math.max(0, Math.abs(axis) - 0.14)) / 0.86;
  const gas = p?.buttons[7].value || 0,
    brake = p?.buttons[6].value || 0;
  const edge = (i) => !changed && buttons[i] && !previous[i];
  const action = [9, 0, 8, 3, 2, 4, 5, 12].find(edge);
  previous = buttons;
  if (changed) neutral = false;
  if (!turn && !buttons[1] && gas < 0.04 && brake < 0.04) neutral = true;
  return {
    connected: !!p,
    changed,
    action,
    turn: neutral ? turn : 0,
    gas: neutral ? gas : 0,
    brake: neutral ? brake : 0,
    slide: neutral && buttons[1],
  };
}
