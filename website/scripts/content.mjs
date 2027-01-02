// Writes src/content.json from the wording the current app already uses. Run from website/: node scripts/content.mjs
import fs from "node:fs";
const js = "../js/", work = fs.readFileSync(js + "work.js", "utf8");
const cut = (from, to) => work.slice(work.indexOf(from), work.indexOf(to, work.indexOf(from)));
const { LINES, STAGES, TASKS, QUESTIONS, ROLES } = new Function(
  cut("export const LINES", "// id, stage").replaceAll("export const", "const") + cut("const TASKS", "// Starting tasks") + cut("const QUESTIONS", "const STATUS") + "return { LINES, STAGES, TASKS, QUESTIONS, ROLES }")();
const plan = await import(new URL("../../js/plan.js", import.meta.url));
const MEETINGS = Object.values(plan.MEETINGS).map(({ id, track, day, name, goal, segs, total }) => ({ id, track, day: day ?? null, name, goal, total, segs: segs.map(s => ({ m: s.m, t: s.t, p: s.p, ...(s.tip ? { tip: s.tip } : {}) })) }));
// The website says what the rest is for; the id stays, so old records still match.
const rest = TASKS.find(t => t.text === "Rest for a few days"); if (rest) rest.text = "Rest before your first day";
fs.writeFileSync("src/content.json", JSON.stringify({ LINES, STAGES, TASKS, QUESTIONS, ROLES, PHASES: plan.PHASES, MEETINGS, SITUATIONS: plan.SITUATIONS, WORDING: plan.WORDING }, null, 1));
