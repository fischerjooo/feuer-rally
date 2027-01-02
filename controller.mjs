import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--autoplay-policy=user-gesture-required","--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  await p.addInitScript(() => {
    window.AudioContext=class extends AudioContext{constructor(){super();window.testCtx=this}}
    window.sim = {
      mapping: "standard",
      connected: true,
      index: 0,
      id: "test",
      axes: [0],
      buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })),
    };
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [null, null, window.device],
    });
  });
  await p.goto(
    process.env.GAME_URL || "file://" + process.cwd() + "/Feuer-Rally.html?stage=kesselpass",
  );
  const frames = () =>
    p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  const press = async (i, v = 1) => {
    await p.evaluate(
      ([i, v]) => (sim.buttons[i] = { value: v, pressed: v > 0.5 }),
      [i, v],
    );
    await frames();
  };
  const tap = async (i) => {
    await press(i);
    await press(i, 0);
  };
  const visible = (s) => p.locator(s).isVisible();
  assert.equal(await p.locator("#tester,#padHint").count(), 0);
  await p.reload();
  await p.waitForFunction(() => document.querySelector("#info")?.innerText.includes("KESSELPASS"));
  await p.evaluate(() => {
    sim.id = "Razer Junglecat R (Vendor: 1532 Product: 070a)";
    sim.mapping = "";
    sim.axes = [0, 0, 0, 0, 0, 0];
    window.device = sim;
  });
  await frames();
  await p.evaluate(() => {
    const b = document.querySelector("#update");
    b.hidden = false;
    b.addEventListener("click", () => (window.applied = true));
  });
  await tap(12);
  assert.equal(await p.evaluate(() => document.activeElement.id), "update");
  assert.ok(!(await p.evaluate(() => window.applied)));
  await tap(0);
  assert.ok(await p.evaluate(() => window.applied));
  await p.evaluate(() => (document.querySelector("#update").hidden = true));
  assert.ok(await visible('#padDrive'))
  assert.ok(await visible("#padPause"))
  assert.ok(!await visible('#padBack'))
  await p.screenshot({path:'reports/start.jpg'})
  const focused = () => p.evaluate(() => document.activeElement.id);
  await frames();
  await tap(1)
  assert.equal(await focused(),"Play")
  await tap(0)
  assert.equal(await focused(),"start")
  await tap(14)
  assert.equal(await focused(),"car-awd")
  for(const id of ["compact","coupe","sedan","cross"]){
    await tap(13)
    assert.equal(await focused(),"car-"+id)
  }
  for(let i=0;i<4;i++)await tap(12)
  await p.evaluate(() => (sim.axes[0] = 0.86))
  await frames();await frames()
  assert.equal(await focused(),"currentStage")
  await p.evaluate(() => (sim.axes[0] = 0))
  await frames()
  for(const id of ["stage","alternate","fourth","setupCar"]){
    await tap(13)
    assert.equal(await focused(),id)
  }
  await tap(12)
  assert.equal(await focused(),"fourth")
  await tap(13)
  await tap(15)
  assert.equal(await focused(),"setupCar")
  await tap(14)
  assert.equal(await focused(),"garageBack")
  await tap(15)
  await tap(0)
  assert.equal(await focused(),"start")
  for (const id of ["gear","abs","balance"]) {
    await tap(15);
    assert.equal(await focused(), id);
  }
  for (const label of ["70% front", "78% front", "74.6% front"]){
    await tap(0)
    assert.ok((await p.locator("#balance").innerText()).includes(label))
    assert.equal(await focused(),"balance")
  }
  await tap(15)
  assert.equal(await focused(),"rearDiff")
  for(const setting of ["Loose","Tight","Stock"]){
    await tap(0)
    assert.equal(await p.locator("#rearDiff").innerText(),"Rear diff · "+setting)
    assert.equal(await focused(),"rearDiff")
  }
  await tap(1);
  assert.equal(await focused(),"start")
  await tap(15)
  assert.equal(await focused(),"currentStage")
  await tap(12)
  assert.equal(await focused(),"start")
  await tap(0)
  assert.ok(await visible("#hud"));
  assert.ok(!(await visible("#gas")));
  assert.ok(!await visible("#pause") && !await visible("#view"))
  await press(7, 0.74);
  console.log("Gamepad start",await p.evaluate(()=>window.testCtx?.state));if(await p.evaluate(()=>window.testCtx?.state==="suspended")){await p.keyboard.press("Shift");await p.waitForFunction(()=>window.testCtx.state==="running");console.log("Gesture unlock passed")}
  await p.waitForFunction(
    () =>
      document.querySelector('canvas').race.metres > 0,
    null,
    { timeout: 30000 },
  );
  await press(7, 0);
  // Exercise both layouts through the packaged game. Release the throttle
  // while sweeping so menu actions and camera cycling stay independent.
  await tap(3)
  assert.equal(await p.locator("#view").textContent().then(s=>s.toLowerCase()),"driver")
  for(const layout of ["raw","standard"]){
    await p.evaluate(layout=>{
      sim.mapping=layout==="raw"?"":"standard"
      sim.axes=layout==="raw"?[0,0,0,0,0,0]:[0,0,0,0]
    },layout)
    await frames()
    for(const x of [-1,1,0]){
      await p.evaluate(x=>{sim.axes[2]=x;sim.axes[3]=x*.2},x)
      await frames();await frames()
      assert.ok(await visible("#hud"))
      await p.screenshot({path:'reports/driver-'+layout+'-'+x+'.jpg'})
    }
  }
  await tap(3)
  assert.match(await p.locator("#view").textContent(),/hood/i)
  await tap(3)
  await p.evaluate(()=>{sim.mapping=""})
  await frames()
  await tap(2)
  assert.equal(await focused(),"recover")
  assert.ok(await visible('#padBack'))
  assert.ok(!await visible('#padDrive'))
  assert.ok(!await visible("#padPause"))
  await p.screenshot({path:'reports/recovery.jpg'})
  await tap(1)
  assert.ok(await visible("#hud"))
  await tap(2)
  assert.equal(await focused(),"recover")
  await tap(0)
  assert.ok(await visible("#hud"))
  console.log("Pad recovery cancel and confirm passed")
  await tap(9);
  assert.ok(await visible("#restart"));
  assert.ok(!await visible("#balance"));
  assert.ok(!await visible("#rearDiff"));
  await tap(13);
  await tap(0);
  assert.match(await p.locator("#stage").innerText(), /Quit/);
  await tap(1);
  assert.doesNotMatch(await p.locator("#stage").innerText(), /Quit/);
  await tap(1);
  assert.ok(await visible("#hud"));
  await tap(9);
  await p.evaluate(() => {
    window.device = null;
    sim.id = "test";
    sim.axes = [0];
  });
  await frames();
  await p.locator("#restart").tap();
  assert.ok(await visible("#gas"));
  await p.evaluate(() => {
    window.device = sim;
    sim.mapping = "";
  });
  await frames();
  assert.ok(await visible("#gas"));
  await p.evaluate(() => {
    const steering=document.querySelector("[data-key=ArrowLeft]")
    steering.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerId:82,pointerType:"touch",button:0}))
    if(!steering.classList.contains("down"))throw Error("Expected held steering before takeover")
    sim.id = "Generic USB";
    sim.index = 2;
    sim.axes = [0, 0, 0, 0];
    sim.buttons.length = 16;
    window.dispatchEvent(new Event("gamepadconnected"));
  });
  await frames();
  assert.ok(!(await visible("#gas")));
  assert.equal(await p.locator("[data-key].down").count(),0)
  await tap(3);
  assert.equal(await p.locator("#view").textContent(), "Driver");
  await tap(3);
  await tap(3);
  await press(7, 0.75);
  await p.waitForFunction(
    () =>
      document.querySelector('canvas').race.metres > 0,
    null,
    { timeout: 30000 },
  );
  await p.evaluate(() => {
    window.device = null;
    window.dispatchEvent(new Event("gamepaddisconnected"));
  });
  assert.ok(await visible("#gas"));
  await p.evaluate(() => {
    sim.buttons[7] = { pressed: false, value: 0 };
    sim.mapping = "standard";
    window.device = sim;
  });
  await frames();
  assert.ok(!(await visible("#gas")));
  for (const method of ["pad", "key", "touch"]) {
    if(method==="touch"){
      await p.evaluate(()=>window.device=null)
      await frames()
    }
    assert.equal(await visible("#view"),method==="touch")
    assert.equal(await visible("#pause"),method==="touch")
    for (const label of ["Driver", "Hood", "CAM"]) {
      if (method === "pad") await tap(3);
      else if (method === "key") await p.keyboard.press("c");
      else await p.locator("#view").tap();
      assert.equal(await p.locator("#view").textContent(), label);
    }
  }
  await p.evaluate(()=>window.device=sim)
  await frames()
  await tap(9);
  await tap(2);
  await tap(8);
  await tap(5);
  // The sequential clutch ignores a paddle during the start countdown.
  assert.equal(await p.evaluate(()=>document.querySelector('canvas').race.gear),'1');
  await press(7,.72);
  await p.waitForFunction(()=>document.querySelector('canvas').race.metres>4);
  // Both edges can arrive in one poll after a long frame.
  await p.evaluate(() => {
    for (const i of [1, 5]) sim.buttons[i] = { pressed: true, value: 1 };
  });
  await frames();
  await p.evaluate(() => {
    for (const i of [1, 5]) sim.buttons[i] = { pressed: false, value: 0 };
  });
  await p.waitForFunction(()=>document.querySelector('canvas').race.gear==='2');
  assert.equal(await p.evaluate(()=>document.querySelector('canvas').race.gear),'2');
  await press(3);
  await frames();
  assert.equal(await p.locator("#view").textContent(), "Driver");
  await press(3, 0);
  await press(7, 0.47);
  await p.waitForTimeout(5200);
  await frames();
  assert.ok(
    await p.evaluate(()=>document.querySelector('canvas').race.metres) > 0,
  );
  await p.evaluate(() => (sim.axes[0] = 0.6));
  await press(1);
  await press(6, 0.35);
  await tap(3);
  assert.equal(await p.locator("#view").textContent(), "Hood");
  await p.screenshot({ path: "/tmp/frpad.jpg" });
  await p.evaluate(() => (window.device = null));
  await frames();
  assert.ok(await visible("#gas"));
  await p.locator("#view").tap();
  assert.equal(await p.locator("#view").textContent(), "CAM");
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await frames();
  assert.ok(await visible("#start"));
  await p.evaluate(() => (window.device = sim));
  await frames();
  await tap(0);
  assert.ok(await visible("#hud"));
  await tap(9);
  await tap(3);
  assert.match(await p.locator("#stage").innerText(), /Quit/);
  await p.evaluate(() => (sim.buttons[3] = { pressed: true, value: 1 }));
  await p.waitForURL(/stage=saarijarvi/);
  await p.waitForFunction(() => document.querySelector("#info")?.innerText.includes("SAARIJÄRVI"));
  await p.evaluate(() => (window.device = sim));
  await frames();
  await p.evaluate(() => (sim.buttons[3] = { pressed: true, value: 1 }));
  await p.waitForURL(/stage=sierra/);
  await p.waitForFunction(() => document.querySelector("#info")?.innerText.includes("SIERRA ROJA"));
  await p.evaluate(() => (window.device = sim));
  await frames();
  await tap(9);
  assert.ok(await visible("#hud"));
  console.log("Controller replay passed");
} finally {
  await browser.close();
}
