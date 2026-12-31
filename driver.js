import { point, notes, clamp } from "./stage.js";
export function policy(r, corner = 4.2, braking = 9) {
  const look = 6 + 0.37 * r.u,
    p = point(r.s + look);
  const error = Math.atan2(p.x - r.x, p.y - r.y) - r.a;
  const turn = clamp(
    (((Math.atan2(Math.sin(error), Math.cos(error)) * 5.1) / look) *
      (1 + 0.004 * r.u * r.u)) /
      0.55,
    -1,
    1,
  );
  let target = 28;
  for (const n of notes)
    if (n.end > r.s)
      target = Math.min(
        target,
        Math.sqrt(n.r * corner + Math.max(0, n.start - r.s - 7) * braking),
      );
  return {
    turn,
    gas: +(r.u < target),
    brake: +(r.u > target + 0.6),
  };
}
export function drive(r) {
  r.step(1 / 120, policy(r));
}
