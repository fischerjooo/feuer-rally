import test from "node:test";
import assert from "node:assert/strict";
import { poll, forgetPad, resetPad } from "./pad.js";
let slots = [];
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { getGamepads: () => slots },
});
function connect(id, axes, mapping) {
  forgetPad();
  const p = {
    index: 3,
    id,
    mapping,
    axes,
    connected: true,
    buttons: Array(17).fill(0),
  };
  slots = [null, undefined, null, p];
  return p;
}
test("sparse delayed exposure, dead zone, held controls, disconnect and resume", () => {
  const p = connect("Android Gamepad", [0.06, 0, 0, 0, -1, -1]);
  p.buttons[3] = 1;
  assert.equal(poll().action, undefined);
  assert.equal(poll().turn, 0);
  p.buttons[7] = 0.75;
  assert.equal(poll().gas, 0.75);
  resetPad();
  assert.equal(poll().gas, 0);
  p.buttons[7] = 0;
  poll();
  p.buttons[6] = 0.5;
  assert.equal(poll().brake, 0.5);
  p.connected = false;
  assert.equal(poll().connected, false);
  assert.equal(poll().brake, 0);
  p.connected = true;
  assert.equal(poll().brake, 0);
});
test("unmapped hardware and broken API leave touch available", () => {
  const p = connect("Flight stick", [0, 0], "");
  assert.equal(poll().connected, false);
  p.id = "Xbox";
  p.buttons[5] = null;
  assert.equal(poll().connected, false);
  slots = {
    [Symbol.iterator]() {
      throw Error("denied");
    },
  };
  assert.equal(poll().connected, false);
});
test("raw Sony has separate cross and square, no right stick false acceleration", () => {
  const p = connect("DualSense", [0, 0, 0, -1, -1, 0], "");
  poll();
  p.buttons[1] = 1;
  assert.equal(poll().action, 0);
  p.buttons[0] = 1;
  assert.equal(poll().action, 2);
  p.axes[5] = 1;
  assert.equal(poll().gas, 0);
  p.axes[4] = 0.4;
  assert.equal(poll().gas, 0.7);
});
test("raw Xbox released signed pedals and standard analog buttons", () => {
  const p = connect("Xbox Wireless Controller", [0, 0, -1, 0, 0, -1], "");
  p.buttons.length = 11;
  poll();
  p.axes[2] = 0;
  assert.equal(poll().brake, 0.5);
  p.axes[5] = 1;
  assert.equal(poll().gas, 1);
  p.mapping = "standard";
  p.axes[0] = 0.7;
  p.buttons[7] = 0.7;
  assert.equal(poll().gas, 0);
  p.buttons[7] = p.axes[0] = 0;
  poll();
  p.buttons[7] = 0.42;
  assert.equal(poll().gas, 0.42);
});
test("raw 11 button Xbox: held RT on connect, release, Start and Back", () => {
  const p = connect("Xbox Wireless Controller", [0, 0, -1, 0, 0, 1], "");
  p.buttons.length = 11;
  assert.equal(poll().gas, 0);
  p.buttons[7] = 1;
  assert.equal(poll().action, 9);
  assert.equal(poll().gas, 0);
  p.buttons[6] = 1;
  assert.equal(poll().action, 8);
  assert.equal(poll().brake, 0);
  p.axes[5] = -1;
  poll();
  p.axes[5] = 0;
  assert.equal(poll().gas, 0.5);
  p.buttons[9] = 1;
  assert.equal(poll().action, undefined);
  forgetPad();
  assert.equal(poll().gas, 0);
});
test("moving a centered stick to a corner cannot remap pedals", () => {
  const p = connect("Android Gamepad", [0, 0, 0, 0, 0, 0], "");
  poll();
  p.axes[4] = p.axes[5] = -1;
  poll();
  p.axes[4] = p.axes[5] = 0;
  assert.equal(poll().gas, 0);
  assert.equal(poll().brake, 0);
  p.id = "Generic Gamepad";
  assert.equal(poll().connected, false);
});
test("Android stick held in corner at connect never becomes two pedals", () => {
  const p = connect("Android Gamepad", [0, 0, 0, 0, -1, -1], "");
  p.buttons.length = 16;
  poll();
  p.axes[4] = p.axes[5] = 0;
  assert.equal(poll().gas, 0);
  assert.equal(poll().brake, 0);
  p.buttons[7] = 0.65;
  assert.equal(poll().gas, 0.65);
});
test("Sony signed R2 held on first exposure arms only on paired release", () => {
  const p = connect("DualSense", [0, 0, 0, -1, 1, 0], "");
  const trace = [1, -1, 0.5].map((v) => {
    p.axes[4] = v;
    const { gas, brake } = poll();
    return [gas, brake];
  });
  assert.deepEqual(trace, [
    [0, 0],
    [0, 0],
    [0.75, 0],
  ]);
});
test("centered Sony fallback stays on buttons even after a stick corner", () => {
  const p = connect("DualSense", [0, 0, 0, 0, 0, 0], "");
  poll();
  p.axes[3] = p.axes[4] = -1;
  poll();
  p.axes[3] = p.axes[4] = 0;
  assert.equal(poll().gas, 0);
  assert.equal(poll().brake, 0);
  p.buttons[7] = 0.62;
  assert.equal(poll().gas, 0.62);
});
test("short Sony layouts retain paired-rest support without guessing held axes", () => {
  const p = connect("DualSense", [0, 0, 0, -1, -1], "");
  poll();
  p.axes[4] = 0;
  assert.equal(poll().gas, 0.5);
});
test("one off-center Sony axis followed by a stick corner never arms pedals", () => {
  const p = connect("DualSense", [0, 0, 0, -1, 0, 0], "");
  for (const [x, y] of [
    [-1, 0],
    [-1, -1],
    [0, 0],
  ]) {
    p.axes[3] = x;
    p.axes[4] = y;
    const { gas, brake } = poll();
    assert.deepEqual([gas, brake], [0, 0]);
  }
});
