// This site's records in the shape the current app uses, so its files, templates and import can work on them. The reverse of legacy-more.ts.
import { blank, latest, meeting, type State } from "./model";
import { LEAD0, frame, lead, latest as newest, rules, type Rec } from "./more";
import { bring } from "./legacy-more";
import { merge3 } from "./merge";
import { today } from "./dates";

const TYPE: Record<string, string> = { "person-1": "discovery", "person-4": "monthly", "person-5": "quarterly", "person-check": "adhoc" };
const UNITS: Record<string, string> = { h: "hrs", "": "#" }, clone = <T,>(x: T): T => structuredClone(x), segs = (id: string) => meeting(id)?.segs ?? [];
// A meeting's answers and notes as questions with answers, in the order of the page.
function qa(x: State["sessions"][number]) {
  const s = segs(x.tpl), order = (k: string) => { const [a, b] = k.split(".").map(Number); return a * 1000 + b; };
  return [...Object.entries(x.answers).filter(([, a]) => a.trim()).sort((a, b) => order(a[0]) - order(b[0])).map(([id, a]) => ({ id, q: x.extra?.find(e => e.id === id)?.q ?? s[+id.split(".")[0]]?.p[+id.split(".")[1]] ?? "", a })), ...Object.entries(x.notes).filter(([, t]) => t.trim()).map(([i, a]) => ({ id: "n" + i, q: "Notes: " + (s[+i]?.t ?? ""), a }))];
}
export const oldId = (sid: string) => sid.startsWith("wb-") ? sid.slice(3) : "fn-" + sid;
export function toOld(S: State): any {
  const f = frame(S), m = S.more ?? {}, L = lead(S), F = m.first ?? {}, b = m.brand, done = S.sessions.filter(x => x.done), priv: Record<string, any> = {};
  const engineers = S.people.map(p => {
    const { checks = [], blockers = [], feedback = [], rubrics = [], priv: secret, id: _, ...rest } = clone(m.people?.[p.id] ?? {}) as Record<string, any>, sessions: any[] = done.filter(x => x.pid === p.id).map(x => ({ id: oldId(x.id), type: TYPE[x.tpl] ?? "weekly", date: x.date, qa: qa(x), actions: [] })); if (secret) priv[p.id] = secret;
    const at = (id: string, date: string, type = "weekly") => { let s = sessions.find(s => s.id === id) ?? sessions.find(s => s.date === date && (type === "weekly" || s.type === type)); if (!s) sessions.push(s = { id, type, date, qa: [], actions: [] }); return s; };
    for (const c of checks) { const s = at(c.id.replace(/^c-/, ""), c.date); Object.assign(s, { energy: c.energy ?? "", fatigue: c.fatigue ?? "", pulse: c.pulse ?? {}, fatigueNote: c.note ?? "" }); if (c.win) s.topWin = c.win; }
    for (const { date, ...x } of blockers) (at("fn-log-" + date, date).blockers ??= []).push(x);
    for (const { date, ...x } of feedback) (at("fn-log-" + date, date).feedback ??= []).push(x);
    for (const q of rubrics) Object.assign(at(q.id.replace(/^q-/, ""), q.date, "quarterly"), { period: q.period, targetTier: q.tier, rubric: q.rows, readiness: q.readiness, gaps: q.gaps });
    sessions.sort((a, b) => a.date.localeCompare(b.date)); const own = S.promises.filter(q => q.who === p.id);
    if (own.length) { const s = sessions.at(-1) ?? at("fn-open", p.added, "adhoc"); s.actions = own.map(q => ({ id: "p-" + q.id, text: q.text, owner: q.by === "me" ? "Manager" : "Engineer", due: q.due, status: q.done ? "Done" : "Open" })); }
    return { ...rest, id: p.id, name: p.name, title: p.role, startDate: p.start, status: p.left ? "Moved on" : rest.status || "Active", sessions, idp: { goals: [], certs: [], stretch: [], finalized: "", reviewed: "", notes: "", ...rest.idp }, priorities: rest.priorities ?? [] };
  });
  const kept = clone(m.upward ?? []), upward = [...kept, ...done.filter(x => x.tpl.startsWith("manager") && !kept.some(u => u.id === oldId(x.id))).map(x => ({ id: oldId(x.id), type: "Weekly sync", date: x.date, with: S.me.boss, wins: [], risks: [], asks: [], qa: qa(x) }))];
  const kpis = S.kpis.map(k => ({ id: k.id, name: k.name, unit: UNITS[k.unit] ?? k.unit, target: k.target, better: k.better, cur: latest(k), prev: k.reads.length > 1 ? [...k.reads].sort((a, b) => a.id.localeCompare(b.id)).at(-2)!.v : null, reads: k.reads.map(r => ({ id: r.id, d: r.id, v: r.v })), hist: clone(k.hist ?? []), cat: k.cat ?? "", owner: k.owner ?? "", def: k.def ?? "", pillar: k.pillar ?? "", src: k.src ?? "" }));
  const okrs = S.goals.map(g => ({ id: g.id, title: g.title, start: g.start, due: g.due, pillar: g.pillar ?? "", owner: g.owner ?? "", conf: g.conf ?? "", status: g.status ?? "", krs: g.krs.map(k => ({ id: k.id, kr: k.name, base: k.from, cur: k.now, target: k.target, unit: UNITS[k.unit] ?? k.unit, kpi: k.kpi ?? "", owner: k.owner ?? "", due: k.due ?? "" })) }));
  const { mgr = {}, team = {}, agreements, wwm, themes, joiners, ...rest } = clone(F);
  return { app: "manager360-workbench", version: 1, meta: { sample: false }, private: priv, engineers, fn: { seen: {} },
    settings: { ...clone(f), framework: f.framework || "general", orgName: m.org ?? "", managerName: S.me.name, managerTitle: m.title || S.me.role || "People Manager", teamName: S.me.team || "My team", myManager: S.me.boss, day1: S.start, weekStart: S.weekend === "fri" ? 0 : 1, wfm: clone(rules(S)) },
    manager: { ...(m.readme ? { readme: clone(m.readme) } : {}), upward, wrapups: clone(m.wrapups ?? []), self360: clone(m.self360 ?? []), exec: clone(m.exec ?? []), roadmap: clone(m.roadmap ?? []), spof: clone(m.spof ?? {}), lifecycle: Object.fromEntries(Object.entries(m.year ?? {}).map(([k, v]) => [k, { done: v.done, date: v.date, notes: v.note }])), ...(m.team ? { team: clone(m.team) } : {}),
      wfm: { entries: clone(m.time?.entries ?? []), holidays: clone(m.time?.holidays ?? []), minStaff: clone(m.time?.minStaff ?? {}), plans: clone((m.time as any)?.plans ?? []) }, first: { ...rest, mgr: { ...mgr, ...(agreements ? { agreements } : {}), ...(wwm ? { wwm } : {}) }, team: { ...team, themes: themes ?? [] }, joiners: joiners ?? [] },
      leader: { ...clone({ ...LEAD0, ...L }), kpis, okrs, snap: m.snap ?? "" } },
    ...(b ? { brand: { usePptx: true, useDocx: true, accent2: "", accents: [], logoW: 0, logoH: 0, src: {}, ...clone(b), accent: undefined, on: true, accent1: b.accent } } : {}) };
}
// What the current app's import changed, taken over here. Only differences count, so nothing it doesn't know about is touched.
export function fromOld(S: State, was: any, now: any): State {
  const read = (W: any) => {
    const s = { ...blank("", S.start, S.weekend), people: clone(S.people), promises: clone(S.promises) }; W = clone(W); bring(s, { people: S.people.map(p => ({ id: p.id, eid: p.id, name: p.name })) }, W);
    for (const e of W.engineers) { const p = s.people.find(p => p.id === e.id); if (p) Object.assign(p, { name: e.name, role: e.title || p.role, start: e.startDate || p.start }); }
    return { people: s.people, promises: s.promises, sessions: s.sessions, more: s.more };
  }, a = read(was), b = read(now), got = merge3(a, { people: S.people, promises: S.promises, sessions: S.sessions, more: S.more ?? {} }, b, () => {});
  // The way a file's own look is read is not part of an import, and a frame nobody chose stays unchosen unless the import set it.
  return { ...S, ...got } as State;
}
export const lastCheck = (l: Rec[]) => newest(l);
void today;
