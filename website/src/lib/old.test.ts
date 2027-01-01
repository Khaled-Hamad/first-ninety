import { describe, expect, it } from "vitest";
import { sample } from "./sample"; import { fromOld, toOld } from "./old"; import { frame } from "./more";
describe("the current app's shape", () => {
  it("changes nothing when nothing was changed", () => { const S = sample(), o = toOld(S); expect(fromOld(S, o, structuredClone(o))).toEqual(S); });
  it("takes over an import and keeps everything else", () => {
    const S = sample(), a = toOld(S), b = structuredClone(a), f = frame(S); b.engineers.push({ id: "e-new", name: "Nadia", title: "Analyst", startDate: "2026-05-04", sessions: [], skills: { [f.skills[0].id]: 2 } });
    b.engineers[0].title = "Lead"; b.engineers[0].sessions.push({ id: "s-1", type: "monthly", date: "2026-06-01", qa: [{ q: "How are you?", a: "Well" }] }); b.settings.skills.push({ id: "sk-new", name: "Negotiation", cat: "Soft" });
    const r = fromOld(S, a, b), p = r.people.find(p => p.name === "Nadia")!; expect(p.role).toBe("Analyst"); expect(r.more!.people![p.id].skills![f.skills[0].id]).toBe(2); expect(r.people[0].role).toBe("Lead"); expect(frame(r).skills.at(-1)!.name).toBe("Negotiation");
    expect(r.sessions.find(s => s.id === "wb-s-1")?.notes["0"]).toContain("Well"); expect(r.sessions.length).toBe(S.sessions.length + 1); expect(r.kpis).toEqual(S.kpis); expect(r.promises).toEqual(S.promises); expect(r.more!.lead).toEqual(S.more!.lead);
  });
});
