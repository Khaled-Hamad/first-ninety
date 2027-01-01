// The preview page refuses the "replacement character" that a file library uses in its text, so write it as an escape. Runs after "npm run demo" builds.
import fs from "node:fs"; const f = "dist-demo/index.html"; fs.writeFileSync(f, fs.readFileSync(f, "utf8").replaceAll("\uFFFD", "\\uFFFD"));
