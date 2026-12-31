import test from "node:test";
import assert from "node:assert/strict";
import { updates } from "./update.js";

test("Immediate update handles failed messages, timeout, repeat taps and duplicate activation", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const sw = new EventTarget(),
    reg = new EventTarget(),
    button = {},
    start = {};
  const doc = new EventTarget();
  doc.querySelector = (id) =>
    id === "#update" ? button : id === "#start" ? start : { content: "1" };
  globalThis.document = doc;
  globalThis.window = new EventTarget();
  let applies = 0,
    reloads = 0;
  globalThis.location = { reload: () => reloads++ };
  Object.defineProperty(navigator, "serviceWorker", {
    value: sw,
    configurable: true,
  });
  sw.controller = {};
  sw.register = async () => reg;
  reg.waiting = {
    postMessage(msg, ports) {
      if (msg === "version") ports[0].postMessage("2");
      if (msg === "apply" && ++applies === 1) throw new Error("Unavailable");
    },
  };
  const shown = new Promise((resolve) => {
    Object.defineProperty(button, "textContent", {
      set(value) {
        this.value = value;
        resolve();
      },
      get() {
        return this.value;
      },
    });
  });
  let lost=true;
  const refresh = updates(() => lost);
  await shown;
  assert.match(button.textContent, /Update now/);
  assert.equal(start.disabled,true);
  button.onclick();
  assert.match(button.textContent, /Retry update/);
  lost=false;
  refresh();
  assert.equal(start.disabled,false);
  button.onclick();
  button.onclick();
  assert.equal(applies,2);
  assert.equal(start.disabled,true);
  t.mock.timers.tick(15000);
  assert.equal(start.disabled,false);
  assert.equal(reloads,0);
  button.onclick();
  assert.equal(applies,3);
  sw.dispatchEvent(new Event("controllerchange"));
  sw.dispatchEvent(new Event("controllerchange"));
  button.onclick();
  assert.equal(reloads,1);
  assert.equal(applies,3);
});
