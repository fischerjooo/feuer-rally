import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
for (const path of [
  process.argv[2],
  process.cwd() + "/Feuer-Rally.html",
].filter(Boolean)) {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  await p.goto("file://" + path);
  await p.locator("#start").tap();
  await p.keyboard.down("w");
  console.log(
    path,
    await p.evaluate(async () => {
      const t = [];
      for (let i = 0; i < 48; i++)
        t.push(await new Promise(requestAnimationFrame));
      const gaps = t
        .slice(6)
        .map((v, i) => v - t[i + 5])
        .sort((a, b) => a - b);
      return [
        performance.getEntriesByType("navigation")[0].loadEventEnd,
        gaps[21],
        gaps[39],
        performance.memory?.usedJSHeapSize,
      ];
    }),
  );
  await p.close();
}
await b.close();
