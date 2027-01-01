// Writes src/prep.json: the current app's preparation lists for the first 1:1s. Run from website/: node scripts/prep.mjs
import fs from "node:fs";
import * as D from "../../js/prep-data.js";
const s = fs.readFileSync("../workbench-src/src/05d-wfm.js", "utf8"), pick = k => new Function("return " + new RegExp(`const ${k} = (\\[.*\\]);`).exec(s)[1])();
const out = Object.fromEntries(["MGR_GOALS", "MGR_COVER", "MGR_QGROUPS", "TEAM_MEETING", "FIRST_1ON1", "TEAM_QGROUPS", "NOTES", "WWM", "PITFALLS", "E_INTRO", "E1", "E2_TEXT", "BUDDY_LOOK", "BUDDY_STEPS", "PHASES"].map(k => [k, D[k]]));
for (const k of ["FIRST_MGR_PREP", "FIRST_MGR_AFTER", "FIRST_LEAVE", "FIRST_TEAM_PREP", "FIRST_AGENDA_MGR", "FIRST_AGENDA_TEAM"]) out[k.slice(6)] = pick(k);
const json = JSON.stringify(out).replaceAll(" — ", ": ").replaceAll("’", "'").replaceAll(/[“”]/g, "'").replaceAll("1:1 cadence", "How often you meet 1:1");
fs.writeFileSync("src/prep.json", json); console.log(json.length);
