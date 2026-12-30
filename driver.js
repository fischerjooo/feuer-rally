import { point, notes, clamp } from "./stage.js";
export function drive(r) {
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
        Math.sqrt(n.r * 4.2 + Math.max(0, n.start - r.s - 7) * 9),
      );
  r.step(1 / 120, {
    turn,
    gas: +(r.u < target),
    brake: +(r.u > target + 0.6),
  });
}
