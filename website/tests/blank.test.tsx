// Every page opens for someone who has written nothing yet, before and after the first day.
import { expect, test } from "vitest"; import { renderToString } from "react-dom/server";
import { blank } from "../src/lib/model"; import { add, today } from "../src/lib/dates"; import { sample } from "../src/lib/sample";
import { Health } from "../src/pages/health"; import { Lead } from "../src/pages/lead"; import { Wrap } from "../src/pages/wrap"; import { Me, Year } from "../src/pages/year"; import { Reports } from "../src/pages/reports"; import { Learn, Role } from "../src/pages/more"; import { People } from "../src/pages/people";
import { bringIn, workbook } from "../src/lib/files/team-book"; import { insights, mine, pack, readme, talks, weeks } from "../src/lib/files/books";
test("new pages open with nothing in them", () => {
  for (const n of [-5, 40]) { const S = blank("", add(today(), -n), "fri"), was = JSON.stringify(S); const one = structuredClone(S); one.people.push({ id: "p", name: "A B", role: "", start: "", kind: "none", added: S.start });
    for (const s of [S, one]) for (const x of [<Health S={s} />, <Wrap S={s} />, <Me S={s} />, <Year S={s} />, <Learn S={s} />, <Role S={s} />, <People S={s} />, ...["", "wins", "risks", "due", "reviews", "reviews~gone"].map(t => <Lead S={s} tab={t} />), ...["", "pack", "import", "look"].map(t => <Reports S={s} tab={t} />)]) expect(renderToString(x).length).toBeGreaterThan(50);
    for (const d of [insights(S), mine(S), readme(S), talks(S), weeks(S), pack(S, "ceo", ["kpis", "team", "summary"])]) expect(JSON.stringify(d)).not.toContain("NaN"); expect(workbook(S)).toHaveLength(8); expect(JSON.stringify(S)).toBe(was); expect(bringIn(S, []).rows).toEqual([]); }
  expect(renderToString(<Lead S={sample()} tab="reviews~ex1" />)).toContain("Quarterly");
});
