// The team records of the current app's backup: skills, leave, growth, reviews and leadership. Field names are kept, ids of people are changed to this site's.
import M from "../more.json";
import { preset, type More, type Rec } from "./more";
import { meeting, uid, type State } from "./model";
const list = (x: unknown): any[] => Array.isArray(x) ? x.filter(i => i && typeof i === "object") : [], str = (x: unknown) => typeof x === "string" ? x.trim() : "", day = (x: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(str(x));
const empty = (x: any): boolean => x == null || x === "" || x === false || (Array.isArray(x) ? x.every(empty) : typeof x === "object" && Object.values(x).every(empty));
// Lists need an id on every row, and empty details are left out.
const tidy = (x: any): any => Array.isArray(x) ? x.every(i => i && typeof i === "object" && !Array.isArray(i)) ? x.map(i => ({ id: str(i.id) || uid(), ...tidy({ ...i, id: undefined }) })) : x : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== "" && v != null).map(([k, v]) => [k, tidy(v)])) : x;
const lacks = (o: any, ks: string[]) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => !ks.includes(k) && !empty(v)));
// A meeting with the manager whose wins, risks or asks were logged one by one.
const rich = (u: any) => !str(u.id).startsWith("fn-") && !empty([u.wins, u.risks, u.asks, u.kpis, u.signals, u.priority, u.skip]);
const WORDS: Record<string, string> = { engAgenda: "Their agenda", mgrAgenda: "Your agenda", topWin: "Top win", fatigueNote: "Workload", kb: "Written down", shadowing: "Backup shadowing", idpNotes: "Development plan", certNotes: "Certificates", stretchNotes: "Stretch work", commitNotes: "Commitments", friction: "What slows them down", protect: "What must not change", gaps: "Gaps to close", topic: "Topic", kpis: "Numbers", signals: "Signals from around the business", support: "How your manager can help", notes: "" };
const TPL: Record<string, string> = { weekly: "person-w", monthly: "person-4", quarterly: "person-5", discovery: "person-1", adhoc: "person-w" };
const text = (s: any) => [...list(s.qa).filter(q => str(q.a)).map(q => `${str(q.q)}\n${str(q.a)}`), ...Object.entries(WORDS).filter(([k]) => str(s[k])).map(([k, l]) => l ? `${l}\n${str(s[k])}` : str(s[k]))];

export function bring(S: State, notebook: any, W: any) {
  if (!Array.isArray(W?.engineers)) return; const set = W.settings ?? {}, mgr = W.manager ?? {}, ids = new Map<string, string>();
  for (const e of list(W.engineers)) { const p = list(notebook.people).find(p => p.eid === e.id) ?? S.people.find(p => p.name === e.name); if (p && S.people.some(q => q.id === p.id)) ids.set(e.id, String(p.id)); else if (str(e.name)) { const id = str(e.id) || uid(); S.people.push({ id, name: e.name, role: str(e.title), start: day(e.startDate) ? e.startDate : "", kind: "none", added: S.start, ...(e.status === "Moved on" ? { left: true } : {}) }); ids.set(e.id, id); } }
  const more: More = { people: {} }, pid = (x: unknown) => ids.get(String(x ?? "")) ?? "", base = preset(M.PRESETS[set.framework as "support"] ? set.framework : "general") as any;
  if (Array.isArray(set.skills)) more.frame = tidy({ ...base, ...Object.fromEntries(Object.keys(base).filter(k => set[k] != null && set[k] !== "").map(k => [k, set[k]])), perspectives: { ...base.perspectives, ...set.perspectives }, qbank: { ...base.qbank, ...set.qbank } });
  for (const e of list(W.engineers)) { const id = pid(e.id); if (!id) continue; const { id: _, name, title, status, startDate, sessions, ...rest } = e, checks: Rec[] = [], blockers: Rec[] = [], feedback: Rec[] = [], rubrics: Rec[] = [], p = S.people.find(p => p.id === id)!; if (!p.start && day(startDate)) p.start = startDate;
    for (const s of list(sessions)) { const sid = str(s.id), date = day(s.date) ? s.date : S.start;
      if (!empty([s.energy, s.fatigue, s.pulse])) checks.push({ id: "c-" + sid, date, energy: s.energy ?? "", fatigue: s.fatigue ?? "", pulse: s.pulse ?? {}, note: str(s.fatigueNote) });
      if (s.topWin && !list(rest.impact).some(i => i.title === s.topWin)) (rest.impact ??= []).push({ id: "w-" + sid, date, title: s.topWin, source: "Self-reported" });
      for (const b of list(s.blockers)) if (str(b.text)) blockers.push({ ...b, id: str(b.id) || uid(), date, status: ["Cleared", "Closed", "Resolved", "Done"].includes(b.status) ? "Cleared" : b.status || "Open" });
      for (const f of list(s.feedback)) if (!empty([f.situation, f.behavior, f.impact])) feedback.push({ ...f, id: str(f.id) || uid(), date });
      if (list(s.rubric).some(r => r.status)) rubrics.push({ id: "q-" + sid, date, period: s.period ?? "", tier: s.targetTier ?? "", rows: s.rubric, readiness: s.readiness ?? "", gaps: str(s.gaps) });
      for (const a of list(s.actions)) if (str(a.text) && !a.fnDropped && !String(a.id).startsWith("p-") && (!a.status || a.status === "Open") && !S.promises.some(q => q.id === "a-" + a.id)) S.promises.push({ id: "a-" + a.id, text: a.text, by: ["Engineer", "Other"].includes(a.owner) ? "them" : "me", who: id, due: day(a.due) ? a.due : "", done: "" });
      // 1:1s written only in the team records. The others are already among the meetings.
      if (!sid.startsWith("fn-")) talk(S, "wb-" + sid, TPL[s.type] ?? "person-w", id, date, text(s)); }
    const all = tidy({ ...rest, checks, blockers, feedback, rubrics, priv: W.private?.[e.id] }); for (const k of Object.keys(all)) if (empty(all[k])) delete all[k]; more.people![id] = all; }
  for (const u of list(mgr.upward)) { const sid = str(u.id), date = day(u.date) ? u.date : S.start; if (sid.startsWith("fn-")) continue; const rows = [...list(u.wins).filter(w => str(w.win)).map(w => `Win: ${w.win}${str(w.metric) ? `, ${w.metric}` : ""}`), ...list(u.risks).filter(r => str(r.risk)).map(r => `Risk: ${r.risk}${str(r.mitigation) ? `. Plan: ${r.mitigation}` : ""}`), ...list(u.asks).filter(a => str(a.ask)).map(a => `Asked for: ${a.ask}${str(a.status) ? ` (${a.status.toLowerCase()})` : ""}`)]; talk(S, "wb-" + sid, "manager-w", "", date, [...rows, ...text(u)]); }
  if (list(mgr.upward).some(rich)) more.upward = tidy(list(mgr.upward).filter(rich)); if (str(set.orgName)) more.org = str(set.orgName);
  const spof = Object.entries(mgr.spof ?? {}) as [string, any][]; if (spof.length) more.spof = Object.fromEntries(spof.map(([k, v]) => [k, tidy({ ...v, primary: pid(v?.primary), backup: pid(v?.backup) })]));
  const w = mgr.wfm ?? {}, r = set.wfm, entries = list(w.entries).filter(e => pid(e.eid) && day(e.from)).map(e => ({ half: "", hours: "", night: "", status: "Approved", note: "", comp: "", ...e, id: str(e.id) || uid(), eid: pid(e.eid), to: day(e.to) ? e.to : e.from }));
  if (entries.length || list(w.holidays).length || !empty(w.minStaff) || r) more.time = { entries, holidays: list(w.holidays).map(h => ({ name: "", loc: "", ...h, id: str(h.id) || uid() })), minStaff: w.minStaff ?? {}, ...(list(w.plans).length ? { plans: list(w.plans) } : {}), ...(r ? { rules: { ...r, cover: { day: "", group: "", from: "", ...r.cover, perDay: Number(r.cover?.perDay) || 1, weeks: Number(r.cover?.weeks) || 8 } } } : {}) };
  for (const k of ["exec", "self360", "wrapups", "roadmap"] as const) if (list(mgr[k]).length) more[k] = tidy(list(mgr[k])); for (const w of more.wrapups ?? []) if (w.hygiene) w.hygiene = list(w.hygiene).map(h => ({ ...h, eng: pid(h.eng) }));
  const readme = Object.fromEntries(Object.entries(mgr.readme ?? {}).filter(([k, v]) => str(v) && v !== (M.README as any)[k])) as Record<string, string>; if (Object.keys(readme).length) more.readme = readme;
  if (!empty(mgr.lifecycle)) more.year = Object.fromEntries(Object.entries(mgr.lifecycle).filter(([, v]) => !empty(v)).map(([k, v]: any) => [k, { done: !!v.done, date: v.date ?? "", note: v.notes ?? v.note ?? "" }]));
  if (!empty(mgr.team)) more.team = tidy(mgr.team); const f = mgr.first; if (f && !empty([f.mgr?.agreements?.map((a: any) => a.what), f.team?.themes, f.mgr?.wwm, f.joiners, f.mgr?.date, f.mgr?.prep, f.mgr?.after, f.mgr?.leave, f.mgr?.intro, list(f.mgr?.qa).map(q => q.a), f.team?.prep, f.team?.meetingDate, f.team?.wwmShared])) more.first = tidy({ mgr: lacks(f.mgr, ["agreements", "wwm"]), team: lacks(f.team, ["themes"]), agreements: f.mgr?.agreements, wwm: f.mgr?.wwm, themes: f.team?.themes, joiners: list(f.joiners).filter(j => pid(j.eid)).map(j => ({ ...j, eid: pid(j.eid), buddy: pid(j.buddy) })) });
  const L = mgr.leader; if (L && !empty([L.strategy, L.pillars, L.priorities, L.wins, L.risks, L.asks, L.deliverables, L.summary])) more.lead = tidy({ strategy: L.strategy, pillars: L.pillars, priorities: L.priorities, wins: L.wins, risks: L.risks, asks: L.asks, deliverables: L.deliverables, summary: L.summary, pack: L.pack });
  if (W.brand && !empty([W.brand.name, W.brand.primary, W.brand.logo])) more.brand = { name: str(W.brand.name), primary: str(W.brand.primary), accent: str(W.brand.accent1), head: str(W.brand.head), body: str(W.brand.body), footer: str(W.brand.footer), logo: str(W.brand.logo), ...lacks(tidy(W.brand), ["on", "name", "primary", "accent1", "head", "body", "footer", "logo"]) };
  S.more = more;
}
function talk(S: State, id: string, tpl: string, pid: string, date: string, t: string[]) { if (t.length && meeting(tpl)) S.sessions.push({ id, tpl, pid, date, done: true, answers: {}, notes: { "0": t.join("\n\n") }, asked: [] }); }

// Adds only what is missing here. Nothing already written is changed.
const gaps = (mine: any, theirs: any): any => { if (empty(mine)) return theirs; if (Array.isArray(mine)) return Array.isArray(theirs) && mine.every(x => x?.id) ? [...mine.map(x => { const t = theirs.find(y => y?.id === x.id); return t ? gaps(x, t) : x; }), ...theirs.filter(x => x?.id && !mine.some(y => y.id === x.id))] : mine; if (typeof mine === "object" && theirs && typeof theirs === "object") return Object.fromEntries([...new Set([...Object.keys(mine), ...Object.keys(theirs)])].map(k => [k, k in theirs ? k in mine ? gaps(mine[k], theirs[k]) : theirs[k] : mine[k]])); return mine; };
export const strangers = (S: State, got: State) => got.people.filter(p => !twin(S, p));
const twin = (S: State, p: { id: string; name: string }) => S.people.find(q => q.id === p.id) ?? S.people.find(q => q.name.trim().toLowerCase() === p.name.trim().toLowerCase());
export function addMissing(s: State, got: State, add: string[]) {
  const g = structuredClone(got), id = new Map<string, string>(), F = g.more?.frame, mine = s.more?.frame, same = new Map<string, string>();
  for (const p of g.people) { const t = twin(s, p); if (t) { id.set(p.id, t.id); if (!t.start) t.start = p.start; } else if (add.includes(p.id)) { s.people.push(p); id.set(p.id, p.id); } }
  // Skills, levels and measures with the same name are the same one.
  if (F && mine) for (const k of ["skills", "tiers", "metrics"] as const) for (const x of F[k]) { const t = (mine[k] as Rec[]).find(y => y.name.trim().toLowerCase() === x.name.trim().toLowerCase()); if (t && t.id !== x.id) { same.set(x.id, t.id); x.id = t.id; } }
  const ref = (x: any) => same.get(x) ?? x, keys = (o: any) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [ref(k), v])), who = (x: any) => id.get(x) ?? "", m = g.more; 
  if (m) { m.people = Object.fromEntries(Object.entries(m.people ?? {}).filter(([k]) => id.has(k)).map(([k, v]: any) => [id.get(k)!, { ...v, ...(v.skills ? { skills: keys(v.skills) } : {}), ...(v.scorecard ? { scorecard: v.scorecard.map((r: Rec) => ({ ...r, metric: ref(r.metric) })) } : {}), ...(v.tier ? { tier: ref(v.tier) } : {}), ...(v.targetTier ? { targetTier: ref(v.targetTier) } : {}) }]));
    if (m.spof) m.spof = Object.fromEntries(Object.entries(keys(m.spof)).map(([k, v]: any) => [k, { ...v, primary: who(v.primary), backup: who(v.backup) }])); if (m.time) m.time.entries = m.time.entries.filter(e => id.has(e.eid)).map(e => ({ ...e, eid: who(e.eid) })); if (F && mine) for (const t of F.metrics) t.tiers = keys(t.tiers) as any;
    for (const w of m.wrapups ?? []) if (w.hygiene) w.hygiene = w.hygiene.map((h: Rec) => ({ ...h, eng: who(h.eng) })); if (m.first?.joiners) m.first.joiners = m.first.joiners.filter((j: Rec) => id.has(j.eid)).map((j: Rec) => ({ ...j, eid: who(j.eid), buddy: who(j.buddy) }));
    // A week wrapped up here and there is one week.
    for (const w of m.wrapups ?? []) { const t = s.more?.wrapups?.find(x => x.weekOf === w.weekOf); if (t) w.id = t.id; }
    s.more = gaps(s.more ?? {}, m); }
  for (const x of g.sessions) if (x.id.startsWith("wb-") && (!x.pid || id.has(x.pid)) && !s.sessions.some(y => y.id === x.id)) s.sessions.push({ ...x, pid: x.pid && who(x.pid) });
}
