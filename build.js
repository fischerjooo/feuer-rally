import {mkdirSync as ensure} from "node:fs";ensure("reports",{recursive:true});
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8");
const code = buildSync({
  entryPoints: ["boot.js"],
  bundle: true,
  minify: true,
  write: false,
}).outputFiles[0].text;
writeFileSync(
  "Feuer-Rally.html",
  read("index.html").replace(
    /<script type=module.*?<\/script>/,
    () =>
      "<script>/*" +
      read("node_modules/three/LICENSE") +
      read("node_modules/@dimforge/rapier3d-compat/LICENSE") +
      "*/" +
      code +
      "</script>",
  ),
);

import { mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { Resvg } from "@resvg/resvg-js";
mkdirSync("site", { recursive: true });
const hash = (data) => createHash("sha256").update(data);
const files = {};
function emit(name, data) {
  writeFileSync("site/" + name, data);
  files[name] = "sha256-" + hash(data).digest("base64");
}
const { version } = JSON.parse(read("package.json"));
emit(
  "version.json",
  JSON.stringify({ version, sha: process.env.BUILD_SHA || "local" }),
);
emit("manifest.webmanifest", read("manifest.webmanifest"));
for (const size of [192, 512])
  emit(
    size + ".png",
    new Resvg(read("icon.svg"), { fitTo: { mode: "width", value: size } })
      .render()
      .asPng(),
  );
emit(
  "mask.png",
  new Resvg(
    read("icon.svg")
      .replace("<circle", '<g transform="translate(38 38) scale(.85)"><circle')
      .replace("</svg>", "</g></svg>"),
  )
    .render()
    .asPng(),
);
emit(
  "index.html",
  read("Feuer-Rally.html").replace(
    "<style>",
    `
<meta name="version" content="${version}">
<meta name="theme-color" content="#10252c">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./192.png">
<style>
#tools { margin-right:env(safe-area-inset-right) }
#turn,#clock { margin-left:env(safe-area-inset-left) }
#pedals { margin-right:env(safe-area-inset-right) }
`,
  ),
);
const worker = read("sw.js"),
  list = JSON.stringify(files);
writeFileSync(
  "site/sw.js",
  'const version="feuer-kesselpass-' +
    hash(list + worker).digest("hex") +
    '",files=' +
    list +
    ";\n" +
    "const release=" +
    JSON.stringify(version) +
    ";\n" +
    worker,
);
