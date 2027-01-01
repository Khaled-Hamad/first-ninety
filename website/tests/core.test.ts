import { expect, test } from "vitest";
import { create, seal, open, unlock, changePassphrase, newRecoveryKey } from "../src/lib/crypto";
import { merge3 } from "../src/lib/merge";
import { blank, next, tasks, toneOf, dueCounts, workday, onDay } from "../src/lib/model";
import { GUIDES, draftOf, firstMorning, writeBox } from "../src/lib/guides";

test("records open with the passphrase or the recovery key, and with nothing else", async () => {
  const { keys, recovery } = await create("correct horse battery"), b = await seal('{"n":"Zoë ✓"}', keys);
  expect(b).not.toMatch(/Zoë|"n"/); // two plain letters would turn up in sealed text by chance
   expect((await unlock(b, "correct horse battery")).text).toBe('{"n":"Zoë ✓"}');
  expect((await unlock(b, " " + recovery.toLowerCase().replaceAll("-", " "), "rec")).text).toContain("Zoë");
  await expect(unlock(b, "correct horse batterz")).rejects.toThrow(); await expect(unlock(b, newRecoveryKey(), "rec")).rejects.toThrow();
  const bad = JSON.parse(b); bad.data = bad.data.replace(/^./, (c: string) => c === "A" ? "B" : "A"); await expect(unlock(JSON.stringify(bad), "correct horse battery")).rejects.toThrow();
});
test("a new passphrase replaces the old one, keeps the recovery key and still opens earlier copies", async () => {
  const { keys, recovery } = await create("first passphrase"), old = await seal("old", keys), k2 = await changePassphrase(old, recovery, "rec", "second passphrase"), b = await seal("new", k2);
  expect((await unlock(b, "second passphrase")).text).toBe("new"); await expect(unlock(b, "first passphrase")).rejects.toThrow(); expect((await unlock(b, recovery, "rec")).text).toBe("new"); expect(await open(old, k2.key)).toBe("old");
});
test("two devices' changes are combined", () => {
  let n = 0; const c = () => { n++; }, base = { a: 1, l: [{ id: "1", t: "x", u: "k" }, { id: "2", t: "y" }, { id: "3", t: "z" }], m: { q: "1" } } as any;
  const mine = structuredClone(base), theirs = structuredClone(base); mine.l[0].t = "mine"; mine.l.push({ id: "4", t: "new" }); mine.l.splice(1, 1); theirs.l[0].u = "theirs"; theirs.l.splice(2, 1); theirs.a = 2; theirs.m.r = "2"; delete theirs.m.q;
  expect(merge3(base, mine, theirs, c)).toEqual({ a: 2, l: [{ id: "1", t: "mine", u: "theirs" }, { id: "4", t: "new" }], m: { r: "2" } }); expect(n).toBe(0);
  theirs.l[0].t = "theirs"; expect((merge3(base, mine, theirs, c) as any).l[0].t).toBe("mine"); expect(n).toBe(1);
});
test("something deleted on one device and changed on the other is kept", () => { const b = { l: [{ id: "1", t: "a" }] }; expect(merge3(b, { l: [] } as any, { l: [{ id: "1", t: "b" }] }, () => {})).toEqual({ l: [{ id: "1", t: "b" }] }); });
test("the plan follows day 1 and skips the weekend", () => {
  const S = blank("K", "2027-01-03", "fri"); expect(onDay(S, 1)).toBe("2027-01-03"); expect(onDay(S, 6)).toBe("2027-01-10"); expect(workday(S, "2027-01-08")).toBe("2027-01-10");
  const t = tasks(S); expect(t.length).toBe(42); expect(t.filter(x => x.stage === "pre").every(x => x.due === "2027-01-02")).toBe(true); expect(next(S, "manager")).toMatchObject({ date: "2027-01-03", tpl: { id: "manager-1" } });
  S.sessions.push({ id: "s", tpl: "manager-3", pid: "", date: "2027-01-13", done: true, answers: {}, notes: {}, asked: [] }, { id: "a", tpl: "manager-1", pid: "", date: "2027-01-03", done: true, answers: {}, notes: {}, asked: [] }, { id: "b", tpl: "manager-2", pid: "", date: "2027-01-06", done: true, answers: {}, notes: {}, asked: [] });
  expect(next(S, "manager")).toMatchObject({ date: "2027-01-20", tpl: { id: "manager-w" } });
});
test("targets read the right way round", () => { const k = (better: any, target: number, v: number) => toneOf({ id: "", name: "", unit: "", target, better, reads: [{ id: "2027-01-01", v }] }); expect([k("higher", 90, 90), k("higher", 90, 85), k("higher", 90, 50), k("lower", 5, 4), k("lower", 5, 5.4), k("lower", 0, 2)]).toEqual(["good", "watch", "bad", "good", "watch", "bad"]); });
test("reminders carry dates and counts only", () => { const S = blank("Secret Name", new Date().toLocaleDateString("en-CA"), "fri"); S.people.push({ id: "p", name: "Hidden", role: "", start: "", kind: "none", added: S.start }); const t = JSON.stringify(dueCounts(S)); expect(t).toMatch(/^\{("\d{4}-\d\d-\d\d":\d+,?)+\}$/); });
test("every task has help that works before anything is filled in", () => {
  const S = blank("Khaled H", "2027-01-03", "fri"), ids = tasks(S).map(t => t.id); expect(ids.filter(id => !GUIDES[id])).toEqual([]); expect(Object.keys(GUIDES).filter(id => !ids.includes(id))).toEqual([]);
  for (const id of ids) { const g = GUIDES[id]; expect(g.steps.length).toBeGreaterThan(1); g.drafts?.forEach((_, i) => expect(draftOf(S, id, i)).not.toMatch(/undefined|\[to fill\]|\[object/)); g.recall?.(S); for (const [, l] of g.links ?? []) expect(l).toMatch(/^(today|plan|people|kpis|promises|keys|learn|role|words|meet-(manager|team)|task-\w+)$/); }
});
test("nothing before day 1 asks about the role, the team or the reporting line", () => {
  for (const t of tasks(blank("K", "2027-01-03", "fri")).filter(t => t.stage === "pre")) { const g = GUIDES[t.id]; expect((g.boxes ?? []).some(b => b[0].includes("."))).toBe(false); expect(JSON.stringify([g.steps, g.boxes, g.links])).not.toMatch(/your (new )?manager|your team|report to|direct report/i); }
});
test("records from before keep their ticks and notes, and answers from two devices are combined", () => {
  const old = { ...blank("K", "2027-01-03", "fri"), work: { a0: { done: true, note: "Gate 2" }, a1: { note: "Read results" } } } as State, a = structuredClone(old), b = structuredClone(old); let clash = false;
  writeBox(a, "a0", "time", "08:30"); a.work.a1.steps = { 0: true }; writeBox(b, "a0", "place", "Tower B"); b.work.a1.steps = { 2: true }; b.work.a9 = { done: true };
  const m = merge3(old, a, b, () => { clash = true; }); expect(clash).toBe(false); expect(m.work.a0).toEqual({ done: true, note: "Gate 2", f: { time: "08:30", place: "Tower B" } }); expect(m.work.a1).toEqual({ note: "Read results", steps: { 0: true, 2: true } }); expect(tasks(m).filter(t => t.done).map(t => t.id)).toEqual(["a0", "a9"]); expect(firstMorning(m)!.place).toBe("Tower B");
});
