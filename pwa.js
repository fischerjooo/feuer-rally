import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const read = (f) => readFileSync("site/" + f);
const prefix = "/feuer-rally/";
let update = false;
const next =
  read("index.html")
    .toString()
    .replace(
      /<meta name="version" content="[^"]+">/,
      '<meta name="version" content="9.9.9">',
    ) + "<!--next-->";
const server = createServer((req, res) => {
  const path = req.url.split("?")[0];
  if (
    !path.startsWith(prefix) ||
    !/^([a-z0-9]+\.[a-z]+)?$/.test(path.slice(prefix.length))
  )
    return res.writeHead(404).end();
  const f = path.slice(prefix.length) || "index.html";
  try {
    let data = read(f);
    if (update && f === "sw.js")
      data = data
        .toString()
        .replace(/const release="[^"]+"/, 'const release="9.9.9"')
        .replace(/feuer-kesselpass-[a-f0-9]+/, "feuer-kesselpass-next")
        .replace(
          createHash("sha256").update(read("index.html")).digest("base64"),
          createHash("sha256").update(next).digest("base64"),
        );
    if (update && f === "index.html") data = Buffer.from(next);
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        js: "application/javascript",
        webmanifest: "application/manifest+json",
        png: "image/png",
        json: "application/json",
      }[f.split(".").pop()],
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = "http://127.0.0.1:" + server.address().port + prefix;
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  let p = await ctx.newPage();
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.goto(url);
  await p.waitForFunction(()=>document.querySelector("#info").innerText.includes("FALKENGRAT"));
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  assert.equal(
    await p.evaluate(async () => (await navigator.serviceWorker.ready).scope),
    url,
  );
  const session = await ctx.newCDPSession(p);
  await session.send("Page.enable");
  const manifest = await session.send("Page.getAppManifest");
  assert.equal(manifest.url, url + "manifest.webmanifest");
  assert.deepEqual(manifest.errors, []);
  const errors = await session.send("Page.getInstallabilityErrors");
  console.log("installability", errors);
  assert.deepEqual(errors.installabilityErrors, []);
  assert.equal(await p.evaluate(()=>document.activeElement.id),"Play");
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('#menu').getAttribute('data-screen'),'rally')
  assert.equal(await p.evaluate(()=>document.activeElement.id),'start')
  await p.keyboard.press('Enter')
  await p.locator('#hud').waitFor();
  assert.ok(await p.locator("#update").isHidden());
  await p.evaluate(() => (localStorage.feuerBest = "145"));
  update = true;
  await p.evaluate(async () => (await navigator.serviceWorker.ready).update());
  await p.waitForFunction(
    async () => (await navigator.serviceWorker.ready).waiting,
  );
  assert.ok(await p.locator("#hud").isVisible());
  const button = p.locator("#update");
  await button.waitFor();
  assert.equal(
    await p.locator("#display .version").textContent(),
    "v" + JSON.parse(read("version.json")).version,
  );
  assert.match(await button.innerText(), /Update now.*9.9.9/i);
  await p.screenshot({ path: "/tmp/frUpdate.jpg" });
  const menu = await ctx.newPage();
  const cdp = await ctx.newCDPSession(menu);
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "display-mode", value: "standalone" }],
  });
  await menu.goto(url + "?stage=sierra");
  await menu.locator("#update").waitFor();
  await menu.screenshot({ path: "/tmp/frMenu.jpg" });
  const counts = new Map();
  for (const page of [menu,p]) {
    counts.set(page,0);
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) counts.set(page,counts.get(page)+1);
    });
  }
  await p.bringToFront();
  await p.evaluate(()=>{
    localStorage['fr-rigid-v1-falke14']='365';
    localStorage.feuerRigidSequential='1';
  });
  if (await p.locator('#hud').isHidden()) await p.locator('#start').tap();
  await p.keyboard.down('w');
  await p.waitForFunction(()=>document.querySelector('canvas').race.metres>3);
  await p.keyboard.up('w');
  await ctx.setOffline(true);
  // Delay delivery to verify that a second input cannot recover or navigate
  // during activation. Forward the original message to the real waiting worker.
  await p.evaluate(()=>{
    const post=ServiceWorker.prototype.postMessage;
    ServiceWorker.prototype.postMessage=function(msg,...args){
      if(msg!=="apply")return post.call(this,msg,...args);
      window.requests=(window.requests||0)+1;
      window.deliver=()=>post.call(this,msg,...args);
    };
  });
  await button.tap();
  assert.ok(await button.isDisabled());
  assert.ok(await p.locator('#menu').evaluate(el=>el.inert));
  await p.keyboard.press('u');
  await p.keyboard.press('t');
  await p.keyboard.press('t');
  assert.equal(await p.evaluate(()=>window.requests),1);
  assert.equal(p.url(),url);
  await p.evaluate(()=>window.deliver());
  await p.locator('meta[name="version"][content="9.9.9"]').waitFor({state:'attached'});
  await p.waitForFunction(()=>document.querySelector('#info')?.innerText.includes('FALKENGRAT'));
  assert.equal(counts.get(p),1);
  assert.equal(counts.get(menu),0);
  assert.deepEqual(await p.evaluate(()=>[localStorage['fr-rigid-v1-falke14'],localStorage.feuerRigidSequential]),['365','1']);
  assert.ok(await button.isHidden());
  await menu.bringToFront();
  await menu.locator("#update").tap();
  await menu
    .locator('meta[name="version"][content="9.9.9"]')
    .waitFor({ state: "attached" });
  await menu.locator("#start").waitFor();
  await menu.waitForFunction(()=>document.querySelector("#info")?.textContent.includes("SIERRA ROJA"));
  assert.match(await menu.locator("#info").innerText(), /SIERRA/);
  assert.equal(await menu.evaluate(() => localStorage.feuerBest), "145");
  assert.equal(counts.get(menu), 1);
  assert.ok(await menu.locator("#update").isHidden());
  assert.ok(await p.locator("#update").isHidden());
  assert.equal(counts.get(p),1);
  assert.equal(await menu.evaluate(()=>document.activeElement.id),"Play");
  await menu.keyboard.press('ArrowDown');
  await menu.keyboard.press('Enter');
  await menu.locator('#hud').waitFor();
  await menu.close();
  await p.close();
  await ctx.setOffline(true);
  p = await ctx.newPage();
  await p.goto(url);
  await p.waitForFunction(()=>document.querySelector("#info").innerText.includes("FALKENGRAT"));
  await p.waitForFunction(async () =>
    (await caches.keys()).includes("feuer-kesselpass-next"),
  );
  const response = await p.reload();
  assert.ok(response.fromServiceWorker());
  assert.ok(await p.locator("#update").isHidden());
  assert.ok((await response.text()).includes("<!--next-->"));
  await p.goto(url + "index.html?launch=1&stage=kesselpass");
  await p.waitForFunction(()=>document.querySelector("#info").innerText.includes("KESSELPASS"));
  assert.ok(await p.locator("#start").isVisible());
  await p.locator("#start").tap();
  assert.ok(await p.locator("#hud").isVisible());
  await p.locator("#pause").tap();
  await p.locator("#stage").tap();
  assert.match(await p.locator("#stage").innerText(), /Quit/);
  await p.locator("#start").tap();
  assert.ok(await p.locator("#hud").isVisible());
  await p.locator("#pause").tap();
  await p.locator("#stage").tap();
  await p.locator("#stage").tap();
  await p.waitForURL(/stage=saarijarvi/);
  await p.waitForFunction(()=>document.querySelector("#info").innerText.includes("SAARIJÄRVI"));
  assert.match(await p.locator("#info").innerText(), /SAARIJÄRVI/);
  await p.locator("#start").tap();
  assert.ok(await p.locator("#hud").isVisible());
  await p.locator("#pause").tap();
  await p.locator("#alternate").tap();
  await p.locator("#stage").tap();
  assert.match(await p.locator("#stage").innerText(), /Quit/);
  await p.locator("#stage").tap();
  await p.waitForURL(/stage=sierra/);
  await p.waitForFunction(()=>document.querySelector("#info").innerText.includes("SIERRA ROJA"));
  assert.match(await p.locator("#info").innerText(), /SIERRA ROJA/);
  assert.ok((await p.reload()).fromServiceWorker());
  await p.locator("#Play").tap()
  await p.locator("#stage").tap();
  await p.waitForURL(/stage=falke/);
  await p.waitForFunction(()=>document.querySelector("#info").innerText.includes("FALKENGRAT"));
  await p.getByRole("button",{name:"Kesselpass",exact:true}).tap();
  await p.waitForURL(/stage=kesselpass/);
  await p.waitForFunction(()=>document.querySelector("#info").innerText.includes("KESSELPASS"));
  assert.match(await p.locator("#info").innerText(), /KESSELPASS/);
  await p.goto(url)
  await p.locator('#Play').tap()
  assert.match(await p.locator('#currentStage').innerText(),/Kesselpass/i)
  await p.locator('#garageBack').tap()
  assert.equal(await p.locator('#menu').getAttribute('data-screen'),'home')
  console.log("offline restart, update and scoped routing passed");
} finally {
  await browser.close();
  server.close();
}
