// Pictures of the sample site. node scripts/shots.mjs <out folder> [dark]
import { chromium } from "playwright"; import path from "node:path";
const out = process.argv[2], dark = process.argv[3] === "dark", b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), file = "file://" + path.resolve("dist-demo/index.html") + (process.env.YEARS ? "?years" : ""), bad = [];
for (const [n, w, h] of [["desk", 1360, 880], ["phone", 390, 844]].filter(x => !process.env.ONLY || x[0] === process.env.ONLY)) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? "dark" : "light", hasTouch: n === "phone" }), p = await c.newPage(); p.on("pageerror", e => bad.push(String(e))); p.on("console", m => m.type() === "error" && bad.push(m.text()));
  for (const r of process.env.ROUTES?.split(",") ?? ["", "today", "plan", "task-a0", "task-a4", "task-b8", "task-c6", "people", "person-p3", "meet-person-p3", "kpis", "promises", "keys", "learn", "role", "words", "settings", "signin", "skills", "leave", "leave/balances", "leave/cover", "leave/rules", "frame/skills", "person-p2/growth", "person-p2/reviews", "person-p2/lead", "person-p2/details", "person-p2/private"]) {
    await p.goto("about:blank"); await p.goto(file + "#" + r); await p.waitForTimeout(1300); const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) bad.push(`${n} ${r || "front"} is ${wide}px too wide`);
    await p.screenshot({ path: `${out}/${n}-${(r || "front").replace(/[/~]/g, "-")}.png`, fullPage: true });
  }
}
console.log(bad.length ? bad.join("\n") : "no errors"); await b.close();
