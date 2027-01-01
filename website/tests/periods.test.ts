import { expect, test } from "vitest"; import { gzipSync } from "node:zlib";
import { asOf, today } from "../src/lib/dates"; import { trace, was } from "../src/lib/hist"; import { merge3 } from "../src/lib/merge"; import { dueCounts, fmt, tasks, type State } from "../src/lib/model";
import { against, code, from, nameOf, read, ready, shift } from "../src/lib/period"; import { compared, results } from "../src/lib/results"; import { FIRST, chapters, current, duties } from "../src/lib/rounds"; import { slice } from "../src/lib/slice";
import { sample } from "../src/lib/sample"; import { sampleYears } from "../src/lib/sample-years"; import { book, document as doc, PARTS } from "../src/lib/files/period-results"; import { asText } from "../src/lib/files/doc";
const Y = sampleYears("2027-02-15"), Q4 = { a: "2026-10-01", z: "2026-12-31" }, at = <T,>(f: () => T) => asOf("2027-02-15", f), all = PARTS.map(p => p[0]);
test("periods have the right edges, names and neighbours", () => at(() => {
  expect(from(Y, "quarter")).toEqual({ a: "2027-01-01", z: "2027-03-31" }); expect(from(Y, "month", "2028-02-10").z).toBe("2028-02-29"); expect(shift(Y, from(Y, "quarter"), -1)).toEqual(Q4); expect(nameOf(Y, Q4)).toBe("Q4 2026"); expect(shift(Y, { a: "2027-01-10", z: "2027-01-19" }, -1)).toEqual({ a: "2026-12-31", z: "2027-01-09" });
  expect(read(code(Q4))).toEqual(Q4); for (const x of ["", "2027-01-01", "2027-02-01..2027-01-01", "x..y"]) expect(read(x)).toBeNull(); expect(ready(Y).length).toBe(9);
  // A running quarter is held against the same days of the one before.
  expect(against(Y, from(Y, "quarter"), "prev")!.r).toEqual({ a: "2026-10-01", z: "2026-11-15" });
  const fy = structuredClone(Y); fy.more!.frame = { ...fy.more!.frame!, periodMode: "fiscal", fyStart: 7 }; expect(from(fy, "year")).toEqual({ a: "2026-07-01", z: "2027-06-30" }); }));
test("only what belongs to the period is counted", () => at(() => {
  const x = results(Y, Q4), n = Y.sessions.filter(s => s.pid && s.done && s.date >= Q4.a && s.date <= Q4.z).length; expect(x.facts.find(f => f.id === "held")!.v).toBe(n); expect(n).toBeGreaterThan(20);
  const half = [["2026-10-01", "2026-11-10"], ["2026-11-11", "2026-12-31"]].map(([a, z]) => results(Y, { a, z }).facts.find(f => f.id === "held")!.v!); expect(half[0] + half[1]).toBe(n);
  expect(x.kpis.every(k => k.k.reads.every(r => r.id >= Q4.a && r.id <= Q4.z))).toBe(true); const p = results(Y, Q4, "p2"); expect(p.people.map(q => q.p.id)).toEqual(["p2"]); expect(compared(Y, Q4, "prev")!.name).toBe("Q3 2026"); }));
test("a target, a goal and a skill are shown as they were then", () => at(() => {
  const old = results(Y, { a: "2025-07-01", z: "2025-09-30" }).kpis.find(k => k.k.id === "r1")!, now = results(Y, Q4).kpis.find(k => k.k.id === "r1")!; expect(old.k.target).toBe(90); expect(now.k.target).toBe(92);
  const g = Y.goals.find(g => g.start > "2026-10-01" && g.due === "2026-12-31")!, mid = results(Y, { a: "2026-10-01", z: "2026-11-15" }).goals.find(q => q.g.id === g.id)!, end = results(Y, Q4).goals.find(q => q.g.id === g.id)!; expect(mid.to!).toBeLessThan(end.to!); expect(mid.done).toBe(""); expect(end.done).not.toBe("");
  // Someone who left in 2026 is still in the results of 2025.
  expect(results(Y, { a: "2025-04-01", z: "2025-06-30" }).people.some(p => p.p.id === "p6")).toBe(true); expect(results(Y, Q4).people.some(p => p.p.id === "p6")).toBe(false); }));
test("looking back changes nothing", () => at(() => { const a = JSON.stringify(Y); for (const r of ready(Y)) { slice(Y, r); results(Y, r); doc(results(Y, r), all, ""); } expect(JSON.stringify(Y)).toBe(a); }));
test("records from before open as they are, and only gain a history", () => {
  const S = sample(), a = structuredClone(S); trace(S, a); const { hist, ...rest } = S.more!; expect({ ...S, more: rest }).toEqual(a); expect(hist).toBeTruthy();
  const b = structuredClone(S); S.goals[0].krs[0].now = 89; trace(S, b); expect(was(S, "kr:x1", today())).toBe(89);
  // What was never recorded is said, not guessed.
  const c = sample(); c.goals[0].krs[1].now = 5; asOf("2027-02-15", () => { const r = results(c, { a: c.start, z: "2027-01-20" }); if (c.start < "2027-01-10") expect(r.gaps.join()).toContain("not recorded"); }); });
test("two devices keep both histories", () => { const S = sample(); trace(S); const a = structuredClone(S), b = structuredClone(S); a.goals[0].krs[0].now = 88; trace(a, S); b.kpis[0].target = 95; trace(b, S); const m = merge3(S, a, b, () => {}) as State; expect(was(m, "kr:x1", today())).toBe(88); expect(was(m, "aim:r1", today())).toBe(95); });
test("private notes stay out of a period's files", () => at(() => {
  const S = structuredClone(Y); S.more!.people!.p3!.priv = { flightRisk: "High", log: [{ id: "z", date: "2026-11-02", cat: "Retention signal", note: "SECRETNOTE" }] } as any; S.more!.time!.entries!.push({ id: "sk", eid: "p3", type: "sick", from: "2026-11-03", to: "2026-11-04", half: "", hours: "", night: "", status: "Approved", note: "SECRETILL", comp: "" });
  for (const who of ["", "p3"]) { const x = results(S, Q4, who), t = asText(doc(x, all, "prev")) + JSON.stringify(book(x, all, "prev")); expect(t).toContain("Q4 2026"); expect(t).not.toMatch(/SECRET|sick|Retention/i); } }));
test("before day 91 nothing about quarters shows, and after it the plan goes on", () => {
  const S = sample(); expect(duties(S)).toEqual([]); expect(chapters(S)).toEqual([FIRST, ...chapters(S).slice(1)]); expect(current(S)).toBe(FIRST); expect(Object.keys(dueCounts(S)).length).toBeGreaterThan(0);
  const N = sample(); N.start = "2027-01-03"; asOf("2027-01-20", () => { expect(current(N)).toBe(FIRST); expect(duties(N)).toEqual([]); expect(tasks(N).length).toBeGreaterThan(10); }); asOf("2027-04-05", () => { expect(current(N)).toBe("2027-04-01"); expect(chapters(N)).toEqual([FIRST, "2027-04-01", "2027-07-01"]); expect(duties(N).some(d => d.k === "close-first")).toBe(true); });
  asOf("2031-06-10", () => { expect(current(N)).toBe("2031-04-01"); expect(chapters(N).length).toBe(19); }); });
test("five years of records stay far below the limit and quick", () => { const L = sampleYears("2030-01-01", 1826), size = gzipSync(JSON.stringify(L)).length; expect(size).toBeLessThan(400_000); const t = performance.now(); asOf("2030-01-01", () => results(L, { a: "2025-01-02", z: "2030-01-01" })); expect(performance.now() - t).toBeLessThan(500); expect(fmt(size)).toBeTruthy(); });
