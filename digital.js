// Consume physical transitions at fixed tick boundaries, even when a complete
// tap fits inside one long render. The stage clock is owned by the caller.
export function digital(clock = () => performance.now()) {
  const queue = [],
    held = new Map();
  const allowed = new Set([
    "ArrowUp",
    "KeyW",
    "ArrowDown",
    "KeyS",
    "ArrowLeft",
    "KeyA",
    "ArrowRight",
    "KeyD",
    "Space",
  ]);
  function put(source, key, time) {
    if (key && !allowed.has(key)) return;
    const now = clock();
    const t =
      Number.isFinite(time) && time >= 0 && time <= now + 1
        ? Math.min(now, time)
        : now;
    if (queue.length >= 256) {
      clear();
      return;
    }
    queue.push({ source, key, t: Math.max(t, queue.at(-1)?.t ?? 0) });
  }
  function clear() {
    queue.length = 0;
    held.clear();
  }
  function at(t) {
    while (queue.length && queue[0].t <= t + 1e-6) {
      const { source, key } = queue.shift();
      if (key) held.set(source, key);
      else held.delete(source);
    }
    return keys;
  }
  function keys(code) {
    for (const key of held.values()) if (key === code) return true;
    return false;
  }
  return { put, at, clear, keys };
}
