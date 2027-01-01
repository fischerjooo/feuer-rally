import {stretch,overhang} from './catalogue.js'
import test from "node:test";
import assert from "node:assert/strict";
import { vehicle } from "./vehicle.js";
// Project each axis-aligned tail facet onto its plane and test both
// triangles' separating axes. Shared panel edges have zero overlap.
test("rear shell and light lenses have no overlapping flat faces", () => {
  const { chassis } = vehicle();
  const planes = new Map();
  for (const m of chassis.children) {
    if (!m.geometry || m.isInstancedMesh) continue;
    const {
      index,
      attributes: { position: p },
    } = m.geometry;
    for (let i = 0; i < (index?.count ?? p.count); i += 3) {
      const t = [0, 1, 2].map((j) =>
        Array.from(
          p.array.slice(
            3 * (index ? index.getX(i + j) : i + j),
            3 * (index ? index.getX(i + j) : i + j) + 3,
          ),
        ),
      );
      if (Math.min(...t.map((v) => v[2])) < 1.75+stretch+Math.min(0,overhang)) continue;
      for (const a of [0, 1, 2]) {
        if (!t.every((v) => Math.abs(v[a] - t[0][a]) < 1e-6)) continue;
        const key = a + ":" + t[0][a].toFixed(5);
        const tri = t.map((v) => v.filter((_, k) => k !== a));
        const list = planes.get(key) || [];
        for (const other of list) {
          const overlap = [tri, other].every((poly) =>
            poly.every(([x, y], j) => {
              const [X, Y] = poly[(j + 1) % 3];
              const proj = (q) =>
                q.map(([a, b]) => (a - x) * (Y - y) - (b - y) * (X - x));
              const u = proj(tri),
                v = proj(other);
              return (
                Math.min(Math.max(...u), Math.max(...v)) -
                  Math.max(Math.min(...u), Math.min(...v)) >
                1e-8
              );
            }),
          );
          assert.ok(!overlap, "overlapping faces on plane " + key);
        }
        list.push(tri);
        planes.set(key, list);
      }
    }
  }
  assert.ok(planes.size > 10);
});
