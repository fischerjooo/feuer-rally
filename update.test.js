import test from "node:test";
import assert from "node:assert/strict";
import { updates } from "./update.js";

test("queue only applies after finish, and cannot reload a new race", async (t) => {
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
    reloads = 0,
    mode = "play";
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
      if (msg === "apply") applies++;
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
  const refresh = updates(() => mode, () => lost);
  await shown;
  assert.match(button.textContent, /after finish/);
  assert.equal(start.disabled,true);
  button.onclick();
  assert.equal(start.disabled,true);
  mode = "paused";
  refresh();
  assert.equal(applies, 0);
  lost=false;
  refresh();
  assert.equal(start.disabled,false);
  mode = "finish";
  refresh();
  refresh();
  assert.equal(applies, 1);
  assert.equal(start.disabled, true);
  mode = "play";
  sw.dispatchEvent(new Event("controllerchange"));
  assert.equal(reloads, 0);
  assert.equal(start.disabled, false);
});
