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
  assert.equal(poll().connected, true);
  p.axes[4] = p.axes[5] = -1;
  poll();
  p.axes[4] = p.axes[5] = 0;
  assert.equal(poll().gas, 0);
  assert.equal(poll().brake, 0);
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
test("Ambiguous raw needs live pedal and steering proof, standard wins and unplug resets", () => {
  const p = connect("Razer Bluetooth (Vendor: 1532)", [0, 0, 0, 0, 0], "");
  assert.equal(poll().connected, false);
  assert.match(poll(true).prompt, /right trigger/);
  p.axes[2] = p.axes[3] = -1;
  assert.equal(poll(true).connected, false);
  for (const i of [7, 6]) {
    p.buttons[i] = 0.8;
    assert.equal(poll(true).connected, false);
    p.buttons[i] = 0;
    poll(true);
  }
  p.axes[0] = -1;
  poll(true);
  p.axes[0] = 0;
  assert.equal(poll(true).connected, true);
  p.buttons[7] = 0.72;
  assert.equal(poll().gas, 0.72);
  slots[0] = {
    ...p,
    index: 0,
    mapping: "standard",
    buttons: Array(17).fill(0),
  };
  assert.equal(poll().gas, 0);
  slots = [];
  poll();
  slots = [p];
  assert.equal(poll().connected, false);
});
test("gamepad access errors are distinct from no exposed device", () => {
  const orig = navigator.getGamepads;
  try {
    navigator.getGamepads = undefined;
    assert.match(poll(true).diagnostic, /unavailable/);
    navigator.getGamepads = () => {
      throw new Error();
    };
    assert.match(poll(true).diagnostic, /blocked/);
    navigator.getGamepads = () => [null];
    assert.match(poll(true).diagnostic, /No device/);
  } finally {
    navigator.getGamepads = orig;
  }
});
test("mixed-brand Razer names do not opt in to console mappings", () => {
  for (const id of [
    "Razer Kishi for Xbox (Vendor: 1532)",
    "Android Gamepad 1532",
    "Razer PlayStation",
  ]) {
    const p = connect(id, [0, 0, 0, 0, 0], "");
    assert.equal(poll(true).connected, false);
    p.buttons.length = 12;
    assert.equal(poll(true).connected, false);
    p.mapping = "standard";
    assert.equal(poll().connected, true);
  }
});
test("raw Android Junglecat and unnamed canonical banks work without the tester", () => {
  for (const [id, n, m] of [
    ["Razer Junglecat R (Vendor: 1532 Product: 070a)", 6, 17],
    ["", 4, 16],
  ]) {
    const p = connect(id, Array(n).fill(0), "");
    p.buttons.length = m;
    p.buttons[0] = 1;
    const first = poll();
    assert.equal(first.connected, true);
    assert.equal(first.action, undefined);
    p.buttons[0] = 0;
    poll();
    for (const i of [15, 14, 0, 9]) {
      p.buttons[i] = 1;
      assert.equal(poll().action, i);
      assert.equal(poll().action, undefined);
      p.buttons[i] = 0;
      poll();
    }
    p.axes[0] = -0.75;
    p.axes[2] = p.axes[3] = -1;
    assert.ok(poll().turn < -0.5);
    assert.equal(poll().gas, 0);
    assert.equal(poll().brake, 0);
    p.buttons[7] = 0.75;
    assert.equal(poll().gas, 0.75);
    p.buttons[7] = 0;
    p.buttons[6] = 0.8;
    assert.equal(poll().brake, 0.8);
    p.connected = false;
    assert.equal(poll().connected, false);
    p.connected = true;
    assert.equal(poll().brake, 0);
  }
});
test("unsupported devices and partial banks keep touch", () => {
  const p = connect("Flight stick", [0, 0, 0, 0], "");
  assert.equal(poll().connected, false);
  p.id = "Generic";
  p.buttons[15] = null;
  assert.equal(poll().connected, false);
  p.mapping = "xr-standard";
  assert.equal(poll().connected, false);
});

test("resume requires released handbrake and centred steering", () => {
  const p = connect("Generic USB", [0, 0, 0, 0], "");
  poll();
  p.buttons[1] = 1;
  p.axes[0] = 0.9;
  assert.equal(poll().action, 1);
  resetPad();
  let state = poll();
  assert.equal(state.slide, false);
  assert.equal(state.turn, 0);
  p.buttons[1] = 0;
  p.axes[0] = 0;
  poll();
  p.buttons[1] = 1;
  assert.equal(poll().slide, true);
});
test('raw XInput hat requires neutral, never borrows triggers',()=>{
 const p=connect('XInput',[0,0,-1,0,0,-1,0,-1],'')
 p.buttons.length=11
 assert.equal(poll().action,undefined)
 p.axes[7]=1
 assert.equal(poll().action,undefined)
 p.axes[7]=0;poll()
 for(const [i,v,action] of [[7,1,13],[7,-1,12],[6,-1,14],[6,1,15]]){
   p.axes[i]=v
   const state=poll()
   assert.equal(state.action,action)
   assert.equal(state.gas+state.brake,0)
   assert.equal(poll().action,undefined)
   p.axes[i]=0;poll()
 }
 p.axes[5]=.5;assert.equal(poll().gas,.75)
})
test('same slot layout replacement cannot inherit a live throttle',()=>{
 const p=connect('Generic',[0,0,0,0],'')
 poll();p.buttons[7]=.8;assert.equal(poll().gas,.8)
 p.axes.push(0,0)
 assert.equal(poll().gas,0)
 p.buttons[7]=0;poll()
 p.buttons[7]={pressed:true,value:0}
 assert.equal(poll().gas,1)
})

for (const [id, mapping] of [
  ["Razer Junglecat R (Vendor: 1532 Product: 070a)", ""],
  ["XInput", "standard"],
]) {
  test(id + " combines driving edges with handbrake and steering", () => {
    for (const action of [3, 4, 5, 9]) {
      const p = connect(id, [0, 0, 0, 0, 0, 0], mapping);
      const drive = () => poll(false, true);
      assert.ok(drive().connected);
      p.axes[0] = -0.7;
      p.buttons[7] = 0.63;
      p.buttons[1] = p.buttons[action] = 1;
      const sample = drive();
      assert.equal(sample.action, action);
      assert.equal(sample.slide, true);
      assert.equal(sample.gas, 0.63);
      assert.ok(sample.turn < 0);
      assert.equal(drive().action, undefined);
      assert.equal(poll().action, undefined); // No Back edge on pause.
      p.buttons.fill(0);
      p.axes[0] = 0;
      poll();
      p.buttons[1] = p.buttons[3] = 1;
      assert.equal(poll().action, 1); // Menus retain Back priority.
    }
  });
}

for (const [id, mapping, axes] of [
  ["Razer Junglecat R (Vendor: 1532 Product: 070a)", "", [0,0,0,0,0,0]],
  ["Xbox", "standard", [0,0,0,0]]
]) test(id + " cockpit stick is independent of driving and menu edges", () => {
  const p = connect(id, axes, mapping);
  const read = () => poll(false,true);
  p.axes[2]=1;
  assert.equal(read().lookX,0);
  p.axes[2]=.12;
  assert.equal(read().lookX,0);
  p.axes[0]=.75;p.axes[2]=-.8;p.axes[3]=.8;p.buttons[7]=.81;p.buttons[5]=1;
  const r=read();
  assert.ok(r.turn>.65 && r.gas===.81 && r.action===5 && !r.brake);
  assert.ok(r.lookX<-.7 && r.lookY>.7 && Math.hypot(r.lookX,r.lookY)<=1.000001);
  assert.equal(read().action,undefined);
  assert.equal(poll().lookY,0);
  assert.equal(read().lookX,0);
  p.axes.fill(0);read();p.axes[2]=1;
  assert.equal(read().lookX,1);
  resetPad();
  assert.equal(read().lookX,0);
  slots=[];
  assert.equal(read().lookX,0);
});

test("raw Xbox LT/RT and Sony signed triggers cannot pan the camera",()=>{
  for(const [id,axes,lt,rt] of [
    ["Xbox Wireless Controller",[0,0,-1,0,0,-1,0,0],2,5],
    ["Sony Wireless Controller",[0,0,0,-1,-1,0],3,4]
  ]){
    const p=connect(id,axes,"");
    if(lt===2)p.buttons.length=10;
    poll(false,true);
    p.axes[lt]=1;p.axes[rt]=.6;
    const r=poll(false,true);
    assert.deepEqual([r.lookX,r.lookY,r.brake,r.gas],[0,0,1,.8]);
  }
});
