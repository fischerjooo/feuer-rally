import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8");
const code = buildSync({
  entryPoints: ["app.js"],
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
      "*/" +
      code +
      "</script>",
  ),
);
