import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { vehicle } from "./vehicle.js";

test("all four car mounts share chassis motion and a clear forward sightline", () => {
  const { chassis, mounts, tyres, wheel } = vehicle();
  chassis.remove(tyres); // Culled in every cabin view, raycasting ignores visibility.
  assert.deepEqual(
    mounts.slice(1).map((node) => node.name),
    ["Driver", "Dash", "Hood", "Wheel"],
  );
  assert.equal(wheel.parent.parent, chassis);
  const camera = new T.PerspectiveCamera(60, 844 / 390, 0.05, 800);
  const ray = new T.Raycaster();
  for (const mount of mounts.slice(1)) {
    assert.equal(mount.parent, chassis);
    mount.add(camera);
    for (const sign of [-1, 0, 1]) {
      chassis.position.set(sign * 20, sign * 4, sign * 112);
      chassis.rotation.set(0.13 * sign, 1.45 * sign, 0.1 * sign, "YXZ");
      wheel.rotation.z = sign * 1.2;
      chassis.updateMatrixWorld(true);
      const eye = chassis.worldToLocal(
        camera.getWorldPosition(new T.Vector3()),
      );
      assert.ok(eye.distanceTo(mount.position) < 1e-9);
      ray.setFromCamera({ x: 0, y: -0.91 }, camera);
      const interior = ray.intersectObject(chassis);
      assert.ok(
        interior.length && interior[0].distance > camera.near,
        mount.name,
      );
      for (const x of [-0.12, 0, 0.12]) {
        ray.setFromCamera({ x, y: 0 }, camera);
        assert.equal(
          ray.intersectObject(chassis).length,
          0,
          JSON.stringify([mount.position, x, sign]),
        );
      }
    }
  }
});
